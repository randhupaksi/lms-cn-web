"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";
import { Upload } from "lucide-react";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import {
  WorkbookErrorLog,
  WorkbookFileField,
  WorkbookImportDialog,
  workbookIssuesFromError,
  workbookIssuesFromRows,
  validateXlsxFile,
  type WorkbookIssue,
} from "@/components/ui/workbook-import";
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
import { useToast } from "@/providers/toast-provider";

type CourseOption = { value: string; label: string };
type Candidate = {
  courseId: string;
  file: File;
  idempotencyKey: string;
  preview: QuestionWorkbookPreview;
};

function errorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  const data = error.response?.data as
    | { message?: unknown; error?: { message?: unknown } }
    | undefined;
  if (typeof data?.message === "string") return data.message;
  if (typeof data?.error?.message === "string") return data.error.message;
  return fallback;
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
  const { success: notifySuccess, error: notifyError } = useToast();
  const [courseId, setCourseId] = useState(fixedCourse?.value ?? "");
  const [file, setFile] = useState<File>();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [saved, setSaved] = useState<{
    fileName: string;
    summary: QuestionWorkbookImportSummary;
  } | null>(null);
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<WorkbookIssue[]>([]);
  const previewMutation = usePreviewQuestionWorkbook();
  const importMutation = useImportQuestionWorkbook();
  const busy = previewMutation.isPending || importMutation.isPending;

  function clearCandidate() {
    setCandidate(null);
    setSaved(null);
    setError("");
    setIssues([]);
    previewMutation.reset();
    importMutation.reset();
  }

  function chooseCourse(value: string) {
    setCourseId(value);
    clearCandidate();
  }

  function chooseFile(nextFile?: File, fieldError = "") {
    setFile(fieldError ? undefined : nextFile);
    clearCandidate();
    const validationError = fieldError || (nextFile ? validateXlsxFile(nextFile) : "");
    if (validationError) {
      setFile(undefined);
      setError(validationError);
      notifyError(validationError);
    }
  }

  function checkWorkbook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!courseId || !file) {
      const message = "Pilih course dan file workbook terlebih dahulu.";
      setError(message);
      notifyError(message);
      return;
    }
    const validationError = validateXlsxFile(file);
    if (validationError) {
      setError(validationError);
      notifyError(validationError);
      return;
    }
    setIssues([]);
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
          if (preview.invalid > 0) {
            notifyError(`${preview.invalid} baris workbook soal perlu diperbaiki sebelum impor.`);
          } else {
            notifySuccess(`${preview.valid} soal lolos pemeriksaan workbook.`);
          }
        },
        onError: (previewError) => {
          const message = errorMessage(previewError, "Workbook soal belum dapat diperiksa. Coba lagi.");
          setError(message);
          setIssues(workbookIssuesFromError(previewError, message));
          notifyError(message);
        },
      },
    );
  }

  function confirmImport() {
    if (!candidate || !candidate.preview.importable || busy) return;
    if (candidate.courseId !== courseId || candidate.file !== file) {
      clearCandidate();
      const message = "Course atau file berubah. Periksa workbook kembali sebelum mengimpor.";
      setError(message);
      notifyError(message);
      return;
    }
    setError("");
    setIssues([]);
    importMutation.mutate(
      {
        courseId: candidate.courseId,
        file: candidate.file,
        idempotencyKey: candidate.idempotencyKey,
      },
      {
        onSuccess: (summary) => {
          setSaved({ fileName: candidate.file.name, summary });
          notifySuccess(`${summary.questions} soal berhasil diimpor ke bank soal.`);
          onImported(candidate.courseId);
          setCandidate(null);
          setFile(undefined);
        },
        onError: (importError) => {
          const message = errorMessage(importError, "Soal belum dapat diimpor. Periksa ulang workbook lalu coba lagi.");
          setError(message);
          setIssues(workbookIssuesFromError(importError, message));
          notifyError(message);
        },
      },
    );
  }

  const rowIssues: WorkbookIssue[] = candidate
    ? workbookIssuesFromRows(
        candidate.preview.rows.flatMap((row) =>
          row.issues.map((issue) => ({ row: row.excel_row, field: issue.field, message: issue.message })),
        ),
        "Soal",
      )
    : [];

  return (
    <WorkbookImportDialog
      id="question-workbook-import"
      eyebrow="Ujian · Excel"
      title="Impor soal Excel"
      description="Periksa seluruh baris sebelum membuat soal untuk course ujian ini. Setelah impor, pilih soal pada susunan draft ujian. Unduh template dari section Susunan soal."
      onClose={onClose}
      dismissible={!busy}
      pending={busy}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose} disabled={busy}>
            Batal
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
              disabled={!courseId || !file || busy}
            >
              {previewMutation.isPending ? "Memeriksa workbook…" : "Periksa workbook"}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <ol className="grid gap-3 rounded-md border border-border bg-card-soft p-4 text-sm sm:grid-cols-3">
          <li><span className="font-semibold text-primary">1.</span> Gunakan template XLSX pada section Susunan soal.</li>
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
        </form>

        <WorkbookFileField
          id="question-workbook-file"
          label="Workbook (.xlsx)"
          file={file}
          error={error}
          disabled={busy}
          onFileChange={chooseFile}
        />

        {!fixedCourse && courseError ? <ErrorState label="Daftar course belum dapat dimuat." onRetry={onRetryCourses} /> : null}
        <WorkbookErrorLog issues={issues} />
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
                      <td>{row.valid ? <span className="font-semibold text-success">Valid</span> : <span className="font-semibold text-danger">Perlu diperbaiki</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </DataTableShell>
            <WorkbookErrorLog issues={rowIssues} title="Kesalahan per baris" />
            {!candidate.preview.importable ? <p className="text-sm text-muted">Tidak ada soal yang disimpan. Ganti file setelah semua baris diperbaiki, lalu periksa kembali.</p> : null}
          </section>
        ) : null}
      </div>
    </WorkbookImportDialog>
  );
}
