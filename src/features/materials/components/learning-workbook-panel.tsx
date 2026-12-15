"use client";

import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadixSelectField } from "@/components/ui/radix-select";
import {
  WorkbookActionButtons,
  WorkbookErrorLog,
  WorkbookFileField,
  WorkbookImportDialog,
  workbookIssuesFromError,
  type WorkbookIssue,
} from "@/components/ui/workbook-import";
import {
  courseSelectEmptyState,
  useAllCourses,
} from "@/features/academics";
import { useImportLearningWorkbook } from "@/features/learning/use-learning";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  downloadLearningExport,
  downloadLearningTemplate,
} from "@/services/learning.service";

type DownloadKind = "template" | "export" | null;

export function LearningWorkbookPanel() {
  const courses = useAllCourses();
  const { user } = useAuth();
  const { success: notifySuccess, error: notifyError } = useToast();
  const [courseId, setCourseId] = useState("");
  const [file, setFile] = useState<File>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<WorkbookIssue[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [downloading, setDownloading] = useState<DownloadKind>(null);
  const importWorkbook = useImportLearningWorkbook();
  const options =
    courses.data?.map((course) => ({ value: course.id, label: course.name })) ??
    [];

  async function download(kind: Exclude<DownloadKind, null>) {
    setDownloading(kind);
    try {
      if (kind === "template") await downloadLearningTemplate();
      else await downloadLearningExport(courseId);
      const successMessage = kind === "template"
        ? "Template workbook berhasil diunduh."
        : "Workbook course berhasil diunduh.";
      setMessage(successMessage);
      notifySuccess(successMessage);
    } catch (downloadError) {
      const errorMessage = getApiErrorMessage(
        downloadError,
        kind === "template"
          ? "Template belum dapat diunduh. Coba beberapa saat lagi."
          : "Data course belum dapat diekspor. Periksa akses course Anda lalu coba lagi.",
      );
      notifyError(errorMessage);
    } finally {
      setDownloading(null);
    }
  }

  async function submitImport() {
    if (!courseId || !file || importWorkbook.isPending) {
      const validationMessage = !courseId
        ? "Pilih Course tujuan sebelum mengimpor workbook pembelajaran."
        : "Pilih file workbook pembelajaran terlebih dahulu.";
      setError(validationMessage);
      notifyError(validationMessage);
      return;
    }
    setMessage("");
    setError("");
    setIssues([]);
    try {
      const result = await importWorkbook.mutateAsync({ courseId, file });
      const successMessage = `${result.materials} materi, ${result.assignments} tugas, dan ${result.quizzes} kuis berhasil disimpan sebagai draft. Periksa setiap draft sebelum dipublikasikan.`;
      setMessage(successMessage);
      notifySuccess(successMessage);
      setFile(undefined);
      setImportOpen(false);
    } catch (importError) {
      const errorMessage = getApiErrorMessage(
        importError,
        "Workbook belum dapat diimpor. Pastikan formatnya mengikuti template, lalu periksa judul dan isian yang berulang.",
      );
      setError(errorMessage);
      setIssues(workbookIssuesFromError(importError, errorMessage));
      notifyError(errorMessage);
    }
  }

  return (
    <section
      className="panel learning-workbook-panel"
      aria-labelledby="learning-workbook-title"
    >
      <div className="learning-workbook-heading">
        <span className="metric-icon">
          <FileSpreadsheet size={20} aria-hidden="true" />
        </span>
        <div>
          <p className="eyebrow">Impor · ekspor · workbook</p>
          <h2 id="learning-workbook-title" className="section-title">
            Kelola konten lewat Excel
          </h2>
          <p className="section-description">
            Susun materi, tugas, rubrik, dan kuis latihan dalam workbook Citra
            Negara. Impor divalidasi seluruhnya dan masuk sebagai draft.
          </p>
        </div>
      </div>
      <div className="learning-workbook-actions">
        <label className="field-label">
          Course workbook
          <RadixSelectField
            value={courseId}
            onValueChange={(value) => {
              setCourseId(value);
              setError("");
              setIssues([]);
              setMessage("");
            }}
            placeholder="Pilih course"
            options={options}
            disabled={
              (options.length === 0 &&
                (courses.isLoading || courses.isError)) ||
              importWorkbook.isPending
            }
            emptyState={
              options.length === 0 &&
              (courses.isLoading || courses.isError)
                ? null
                : courseSelectEmptyState(user?.role, "workbook pembelajaran")
            }
          />
        </label>
        <WorkbookActionButtons
          className="learning-workbook-buttons"
          onTemplate={() => void download("template")}
          onImport={() => {
            setFile(undefined);
            setError("");
            setIssues([]);
            setImportOpen(true);
          }}
          templatePending={downloading === "template"}
          importPending={importWorkbook.isPending}
          importPendingLabel="Mengimpor sebagai draft…"
          importDisabled={!courseId || downloading !== null}
          templateDisabled={downloading !== null}
        >
          <Button
            type="button"
            variant="secondary"
            onClick={() => void download("export")}
            disabled={!courseId || downloading !== null || importWorkbook.isPending}
          >
            <Download size={16} aria-hidden="true" />
            {downloading === "export" ? "Mengekspor…" : "Ekspor course"}
          </Button>
        </WorkbookActionButtons>
      </div>
      {!courseId ? <p className="text-sm text-muted">Pilih Course sebelum mengekspor data atau mengimpor konten.</p> : null}
      {courses.isError ? (
        <p role="alert" className="text-sm text-danger">
          Daftar course belum dapat dimuat. Muat ulang halaman lalu coba lagi.
        </p>
      ) : null}
      {message ? (
        <p role="status" className="text-sm text-success">{message}</p>
      ) : null}
      {importOpen ? (
        <WorkbookImportDialog
          id="learning-workbook-import"
          eyebrow="Pembelajaran · workbook"
          title="Impor konten pembelajaran"
          description="Materi, tugas, dan kuis akan disimpan sebagai draft untuk Course yang dipilih. Server memeriksa workbook sebelum menyimpan; tidak ada draft yang dibuat jika struktur atau isinya ditolak."
          onClose={() => {
            if (!importWorkbook.isPending) setImportOpen(false);
          }}
          pending={importWorkbook.isPending}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setImportOpen(false)} disabled={importWorkbook.isPending}>Batal</Button>
              <Button type="button" onClick={() => void submitImport()} disabled={!courseId || !file || importWorkbook.isPending}>
                {importWorkbook.isPending ? "Mengimpor sebagai draft…" : "Impor sebagai draft"}
              </Button>
            </>
          }
        >
          <p className="text-sm text-muted">Course tujuan: <span className="font-semibold text-foreground">{options.find((option) => option.value === courseId)?.label ?? "Course yang dipilih"}</span></p>
          <WorkbookFileField
            id="learning-workbook-file"
            label="File untuk diimpor"
            file={file}
            error={error}
            disabled={importWorkbook.isPending}
            onFileChange={(nextFile, validationError) => {
              setFile(nextFile);
              setError(validationError);
              setIssues([]);
              if (validationError) notifyError(validationError);
            }}
          />
          <p className="text-sm text-muted">Maksimal 5 MiB. Gunakan template XLSX agar nama sheet, header, dan format isian cocok dengan pemeriksaan server.</p>
          <WorkbookErrorLog issues={issues} />
        </WorkbookImportDialog>
      ) : null}
    </section>
  );
}
