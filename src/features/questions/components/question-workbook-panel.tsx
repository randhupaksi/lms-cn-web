"use client";

import { useRef, useState, type FormEvent } from "react";
import axios from "axios";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { FormDialog } from "@/components/ui/form-dialog";
import { RadixSelectField } from "@/components/ui/radix-select";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/data-state";
import {
  useImportQuestionWorkbook,
  usePreviewQuestionWorkbook,
} from "@/features/questions/use-questions";
import type {
  QuestionWorkbookImportSummary,
  QuestionWorkbookPreview,
} from "@/services/questions.service";
import { downloadQuestionWorkbookTemplate } from "@/services/questions.service";

type CourseOption = { value: string; label: string };
type Candidate = {
  courseId: string;
  file: File;
  idempotencyKey: string;
  preview: QuestionWorkbookPreview;
};

const maxWorkbookBytes = 5 * 1024 * 1024;

function errorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  const data = error.response?.data as
    | { message?: unknown; error?: { message?: unknown } }
    | undefined;
  if (typeof data?.message === "string") return data.message;
  if (typeof data?.error?.message === "string") return data.error.message;
  return fallback;
}

function formatSize(bytes: number) {
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(bytes / 1024)} KB`;
}

export function QuestionWorkbookPanel({
  courses,
  fixedCourse,
  loadingCourses,
  courseError,
  onRetryCourses,
  onImported,
  onClose,
}: {
  courses: CourseOption[];
  fixedCourse?: CourseOption;
  loadingCourses: boolean;
  courseError: boolean;
  onRetryCourses: () => void;
  onImported: (courseId: string) => void;
  onClose: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [courseId, setCourseId] = useState(fixedCourse?.value ?? "");
  const [file, setFile] = useState<File>();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [saved, setSaved] = useState<{
    fileName: string;
    summary: QuestionWorkbookImportSummary;
  } | null>(null);
  const [error, setError] = useState("");
  const [templateLoading, setTemplateLoading] = useState(false);
  const previewMutation = usePreviewQuestionWorkbook();
  const importMutation = useImportQuestionWorkbook();
  const busy = previewMutation.isPending || importMutation.isPending;

  function clearCandidate() {
    setCandidate(null);
    setSaved(null);
    setError("");
    previewMutation.reset();
    importMutation.reset();
  }

  function chooseCourse(value: string) {
    setCourseId(value);
    clearCandidate();
  }

  function chooseFile(nextFile?: File) {
    setFile(nextFile);
    clearCandidate();
    if (nextFile && !nextFile.name.toLowerCase().endsWith(".xlsx")) {
      setError("Pilih file Excel berformat .xlsx.");
    } else if (nextFile && nextFile.size > maxWorkbookBytes) {
      setError("Ukuran workbook maksimal 5 MiB.");
    }
  }

  async function downloadTemplate() {
    setError("");
    setTemplateLoading(true);
    try {
      await downloadQuestionWorkbookTemplate();
    } catch (downloadError) {
      setError(errorMessage(downloadError, "Template belum dapat diunduh. Coba lagi."));
    } finally {
      setTemplateLoading(false);
    }
  }

  function checkWorkbook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!courseId || !file) {
      setError("Pilih course dan file workbook terlebih dahulu.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".xlsx") || file.size > maxWorkbookBytes) {
      setError("Pilih file .xlsx yang berukuran maksimal 5 MiB.");
      return;
    }
    previewMutation.mutate(
      { courseId, file },
      {
        onSuccess: (preview) => {
          setCandidate({
            courseId,
            file,
            idempotencyKey: crypto.randomUUID(),
            preview,
          });
        },
        onError: (previewError) =>
          setError(errorMessage(previewError, "Workbook belum dapat diperiksa. Coba lagi.")),
      },
    );
  }

  function confirmImport() {
    if (!candidate || !candidate.preview.importable || busy) return;
    if (candidate.courseId !== courseId || candidate.file !== file) {
      clearCandidate();
      setError("Course atau file berubah. Periksa workbook kembali sebelum mengimpor.");
      return;
    }
    setError("");
    importMutation.mutate(
      {
        courseId: candidate.courseId,
        file: candidate.file,
        idempotencyKey: candidate.idempotencyKey,
      },
      {
        onSuccess: (summary) => {
          setSaved({ fileName: candidate.file.name, summary });
          onImported(candidate.courseId);
          setCandidate(null);
          setFile(undefined);
          if (fileInput.current) fileInput.current.value = "";
        },
        onError: (importError) =>
          setError(errorMessage(importError, "Soal belum dapat diimpor. Periksa ulang workbook lalu coba lagi.")),
      },
    );
  }

  return (
    <FormDialog
      id="question-workbook-import"
      icon={FileSpreadsheet}
      eyebrow="Ujian · Excel"
      title="Impor soal Excel"
      description="Periksa seluruh baris sebelum membuat soal untuk course ujian ini. Setelah impor, pilih soal pada susunan draft ujian."
      onClose={onClose}
      dismissible={!busy}
      footer={
        <>
          <Button
            variant="secondary"
            type="button"
            onClick={() => void downloadTemplate()}
            disabled={busy || templateLoading}
          >
            <Download size={16} aria-hidden="true" />
            {templateLoading ? "Menyiapkan." : "Unduh template"}
          </Button>
          <Button variant="secondary" type="button" onClick={onClose} disabled={busy}>
            Tutup
          </Button>
          {candidate ? (
            <Button
              type="button"
              onClick={confirmImport}
              disabled={!candidate.preview.importable || busy}
            >
              <Upload size={16} aria-hidden="true" />
              {importMutation.isPending
                ? "Menyimpan."
                : `Impor ${candidate.preview.valid} soal`}
            </Button>
          ) : (
            <Button
              type="submit"
              form="question-workbook-import-fields"
              disabled={!courseId || !file || busy || templateLoading}
            >
              {previewMutation.isPending ? "Memeriksa." : "Periksa workbook"}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <ol className="grid gap-3 rounded-md border border-border bg-card-soft p-4 text-sm sm:grid-cols-3">
          <li><span className="font-semibold text-primary">1.</span> Unduh template dan petunjuk.</li>
          <li><span className="font-semibold text-primary">2.</span> {fixedCourse ? "Pilih file .xlsx." : "Pilih course dan cek file .xlsx."}</li>
          <li><span className="font-semibold text-primary">3.</span> Tinjau hasil lalu konfirmasi impor.</li>
        </ol>

        <form
          id="question-workbook-import-fields"
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={checkWorkbook}
        >
          {fixedCourse ? (
            <p className="text-sm text-muted sm:col-span-2">
              Course tujuan: <span className="font-semibold text-foreground">{fixedCourse.label}</span>
            </p>
          ) : (
            <label className="field-label">
              Course tujuan
              <RadixSelectField
                value={courseId}
                onValueChange={chooseCourse}
                placeholder={loadingCourses ? "Memuat course" : "Pilih course"}
                options={courses}
                disabled={loadingCourses || busy || courses.length === 0}
                emptyState={
                  courses.length === 0 && !loadingCourses
                    ? {
                        title: "Belum ada course yang dapat dikelola",
                        description: "Course yang menjadi tanggung jawab Anda akan tampil di sini.",
                      }
                    : null
                }
              />
            </label>
          )}
          <label className="field-label">
            Workbook (.xlsx)
            <input
              ref={fileInput}
              className="field-input"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={busy}
              onChange={(event) => chooseFile(event.currentTarget.files?.[0])}
            />
          </label>
        </form>

        {!fixedCourse && courseError ? <ErrorState label="Daftar course belum dapat dimuat." onRetry={onRetryCourses} /> : null}
        {file ? (
          <p className="text-sm text-muted" role="status">
            File dipilih: <span className="font-semibold text-foreground">{file.name}</span> · {formatSize(file.size)}
          </p>
        ) : null}
        {error ? <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p> : null}
        {saved ? (
          <div className="rounded-md border border-success/30 bg-success-soft px-4 py-3 text-sm" role="status">
            <p className="font-semibold text-success">Impor selesai: {saved.summary.questions} soal siap dipilih.</p>
            <p className="mt-1 text-muted">{saved.fileName} · soal belum masuk ke draft. Pilih soal pada susunan ujian.</p>
            {saved.summary.replayed ? <p className="mt-1 text-muted">Permintaan yang sama sudah tersimpan; tidak ada duplikasi.</p> : null}
          </div>
        ) : null}

        {candidate ? (
          <section className="space-y-3" aria-labelledby="question-workbook-preview-title">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 id="question-workbook-preview-title" className="font-semibold">Preview · {candidate.file.name}</h3>
                <p className="mt-1 text-sm text-muted" aria-live="polite">
                  {candidate.preview.total} soal · {candidate.preview.valid} valid · {candidate.preview.invalid} bermasalah
                </p>
              </div>
              {candidate.preview.importable ? (
                <span className="rounded-md bg-success-soft px-2.5 py-1 text-sm font-semibold text-success">Siap diimpor</span>
              ) : (
                <span className="rounded-md bg-warning-soft px-2.5 py-1 text-sm font-semibold text-warning">Perbaiki semua baris</span>
              )}
            </div>
            <DataTableShell>
              <DataTable caption="Preview baris soal pada workbook">
                <thead>
                  <tr>
                    <th scope="col">Baris Excel</th>
                    <th scope="col">Pertanyaan dan opsi</th>
                    <th scope="col">Kunci / bobot</th>
                    <th scope="col">Pemeriksaan</th>
                  </tr>
                </thead>
                <tbody>
                  {candidate.preview.rows.map((row) => (
                    <tr key={row.excel_row}>
                      <th scope="row">{row.excel_row}</th>
                      <td className="min-w-64">
                        <p className="font-semibold">{row.question || "(kosong)"}</p>
                        <p className="mt-1 text-xs text-muted">{row.options.map((option, index) => option ? `${String.fromCharCode(65 + index)}. ${option}` : "").filter(Boolean).join(" · ") || "Belum ada opsi"}</p>
                        {row.explanation ? <p className="mt-1 text-xs text-muted">Pembahasan: {row.explanation}</p> : null}
                      </td>
                      <td>{row.answer_key || "—"} / {row.points || "—"}</td>
                      <td>
                        {row.valid ? <span className="font-semibold text-success">Valid</span> : (
                          <ul className="space-y-1 text-sm text-danger">
                            {row.issues.map((issue, index) => <li key={`${issue.field}-${index}`}><strong>{issue.field}:</strong> {issue.message}</li>)}
                          </ul>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </DataTableShell>
            {!candidate.preview.importable ? <p className="text-sm text-muted">Tidak ada soal yang disimpan. Ganti file setelah semua baris diperbaiki, lalu periksa kembali.</p> : null}
          </section>
        ) : null}
      </div>
    </FormDialog>
  );
}
