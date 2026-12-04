"use client";

import { useRef, useState, type FormEvent } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadixSelectField } from "@/components/ui/radix-select";
import {
  courseSelectEmptyState,
  useAllCourses,
} from "@/features/academics";
import { useImportLearningWorkbook } from "@/features/learning/use-learning";
import { useAuth } from "@/providers/auth-provider";
import {
  downloadLearningExport,
  downloadLearningTemplate,
} from "@/services/learning.service";

type DownloadKind = "template" | "export" | null;
const maxWorkbookBytes = 5 * 1024 * 1024;

export function LearningWorkbookPanel() {
  const courses = useAllCourses();
  const { user } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [courseId, setCourseId] = useState("");
  const [file, setFile] = useState<File>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState<DownloadKind>(null);
  const importWorkbook = useImportLearningWorkbook();
  const options =
    courses.data?.map((course) => ({ value: course.id, label: course.name })) ??
    [];

  async function download(kind: Exclude<DownloadKind, null>) {
    setError("");
    setMessage("");
    setDownloading(kind);
    try {
      if (kind === "template") await downloadLearningTemplate();
      else await downloadLearningExport(courseId);
      setMessage(
        kind === "template"
          ? "Template workbook berhasil diunduh."
          : "Workbook course berhasil diunduh.",
      );
    } catch {
      setError(
        kind === "template"
          ? "Template belum dapat diunduh. Coba beberapa saat lagi."
          : "Data course belum dapat diekspor. Periksa akses course Anda lalu coba lagi.",
      );
    } finally {
      setDownloading(null);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!courseId || !file) {
      setError("Pilih course dan file workbook terlebih dahulu.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setError("Pilih file Excel berformat .xlsx.");
      return;
    }
    if (file.size > maxWorkbookBytes) {
      setError("Ukuran workbook maksimal 5 MiB.");
      return;
    }

    importWorkbook.mutate(
      { courseId, file },
      {
        onSuccess: (result) => {
          setFile(undefined);
          if (fileInput.current) fileInput.current.value = "";
          setMessage(
            `${result.materials} materi, ${result.assignments} tugas, dan ${result.quizzes} kuis berhasil disimpan sebagai draft. Periksa setiap draft sebelum dipublikasikan.`,
          );
        },
        onError: () =>
          setError(
            "Workbook belum dapat diimpor. Pastikan formatnya mengikuti template, lalu periksa judul dan isian yang berulang.",
          ),
      },
    );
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
      <form className="learning-workbook-actions" onSubmit={submit}>
        <label className="field-label">
          Course workbook
          <RadixSelectField
            value={courseId}
            onValueChange={(value) => {
              setCourseId(value);
              setError("");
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
        <label className="field-label learning-workbook-file">
          File untuk diimpor
          <input
            ref={fileInput}
            className="field-input"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => {
              setFile(event.currentTarget.files?.[0]);
              setError("");
              setMessage("");
            }}
            disabled={importWorkbook.isPending}
          />
        </label>
        <div className="learning-workbook-buttons">
          <Button
            type="button"
            variant="secondary"
            onClick={() => void download("template")}
            disabled={downloading !== null}
          >
            <Download size={16} aria-hidden="true" />
            {downloading === "template" ? "Menyiapkan…" : "Template"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => void download("export")}
            disabled={
              !courseId || downloading !== null || importWorkbook.isPending
            }
          >
            <Download size={16} aria-hidden="true" />
            {downloading === "export" ? "Mengekspor…" : "Ekspor course"}
          </Button>
          <Button
            type="submit"
            disabled={
              !courseId ||
              !file ||
              downloading !== null ||
              importWorkbook.isPending
            }
          >
            <Upload size={16} aria-hidden="true" />
            {importWorkbook.isPending
              ? "Memeriksa workbook…"
              : "Impor sebagai draft"}
          </Button>
        </div>
      </form>
      {courses.isError ? (
        <p role="alert" className="text-sm text-danger">
          Daftar course belum dapat dimuat. Muat ulang halaman lalu coba lagi.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      ) : null}
    </section>
  );
}
