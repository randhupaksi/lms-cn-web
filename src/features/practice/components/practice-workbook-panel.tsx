"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  usePreviewPracticeWorkbook,
} from "@/features/practice/use-practice";
import {
  downloadPracticeWorkbookTemplate,
  type PracticeQuestionInput,
  type PracticeWorkbookPreview,
} from "@/services/practice.service";

const maxWorkbookBytes = 5 * 1024 * 1024;

function formatSize(bytes: number) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(bytes / 1024) + " KB";
}

export function PracticeWorkbookPanel({
  courseId,
  questionCount,
  disabled = false,
  onConfirmImport,
}: {
  courseId: string;
  questionCount: number;
  disabled?: boolean;
  onConfirmImport: (questions: PracticeQuestionInput[]) => Promise<void>;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [candidate, setCandidate] = useState<{
    courseId: string;
    file: File;
    preview: PracticeWorkbookPreview;
  } | null>(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [templateLoading, setTemplateLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const previewMutation = usePreviewPracticeWorkbook();
  const busy = disabled || previewMutation.isPending || templateLoading || saving;

  function chooseFile(nextFile?: File) {
    setFile(nextFile);
    setCandidate(null);
    setError("");
    setSuccessMessage("");
    previewMutation.reset();
    if (nextFile && !nextFile.name.toLowerCase().endsWith(".xlsx")) {
      setError("Pilih file Excel berformat .xlsx.");
    } else if (nextFile && nextFile.size > maxWorkbookBytes) {
      setError("Ukuran workbook maksimal 5 MiB.");
    }
  }

  async function downloadTemplate() {
    if (!courseId || busy) return;
    setError("");
    setSuccessMessage("");
    setTemplateLoading(true);
    try {
      await downloadPracticeWorkbookTemplate(courseId);
    } catch (downloadError) {
      setError(getApiErrorMessage(downloadError, "Template soal Kuis Latihan belum dapat diunduh."));
    } finally {
      setTemplateLoading(false);
    }
  }

  function checkWorkbook() {
    if (!courseId || !file || busy) return;
    setError("");
    setSuccessMessage("");
    if (!file.name.toLowerCase().endsWith(".xlsx") || file.size > maxWorkbookBytes) {
      setError("Pilih file .xlsx yang berukuran maksimal 5 MiB.");
      return;
    }
    const requestedCourseId = courseId;
    previewMutation.mutate(
      { courseId: requestedCourseId, file },
      {
        onSuccess: (preview) => {
          setCandidate({ courseId: requestedCourseId, file, preview });
        },
        onError: (previewError) => {
          setCandidate(null);
          setError(getApiErrorMessage(previewError, "Workbook belum dapat diperiksa."));
        },
      },
    );
  }

  async function confirmImport() {
    if (!candidate || !candidate.preview.importable || busy) return;
    if (candidate.courseId !== courseId || candidate.file !== file) {
      setCandidate(null);
      setError("Course atau file berubah. Periksa workbook kembali sebelum menambahkan soal.");
      return;
    }
    const importedQuestions: PracticeQuestionInput[] = candidate.preview.rows
      .filter((row) => row.valid)
      .map((row) => ({
        prompt: row.prompt,
        explanation: row.explanation,
        points: row.points,
        options: row.options
          .map((content, index) => ({
            content,
            is_correct: row.answer_key === String.fromCharCode(65 + index),
          }))
          .filter((option) => option.content.trim()),
      }));
    if (!importedQuestions.length || questionCount + importedQuestions.length > 50) {
      setError("Kuis maksimal berisi 50 soal. Hapus atau kurangi soal sebelum menambahkan workbook ini.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onConfirmImport(importedQuestions);
      const skipped = candidate.preview.invalid;
      setSuccessMessage(
        importedQuestions.length + " soal valid ditambahkan ke draft" +
          (skipped ? "; " + skipped + " baris bermasalah dilewati." : "."),
      );
      setCandidate(null);
      setFile(undefined);
      if (fileInput.current) fileInput.current.value = "";
      previewMutation.reset();
    } catch (importError) {
      setError(getApiErrorMessage(importError, "Draft belum dapat disimpan dengan soal dari workbook."));
    } finally {
      setSaving(false);
    }
  }

  const currentCandidate = candidate?.courseId === courseId ? candidate : null;
  const canAdd = Boolean(
    currentCandidate?.preview.importable &&
      currentCandidate.preview.valid > 0 &&
      questionCount + currentCandidate.preview.valid <= 50,
  );

  return (
    <section className="space-y-4 rounded-md border border-border bg-card-soft p-4" aria-labelledby="practice-workbook-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <FileSpreadsheet size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h3 id="practice-workbook-heading" className="font-semibold">Impor soal dari Excel</h3>
            <p className="mt-1 max-w-3xl text-sm text-muted">
              Workbook hanya memuat pertanyaan latihan. Setelah dikonfirmasi, baris valid ditambahkan ke draft ini; kuis tetap berstatus draft.
            </p>
          </div>
        </div>
        <Button type="button" variant="secondary" size="compact" onClick={() => void downloadTemplate()} disabled={!courseId || busy}>
          <Download size={16} aria-hidden="true" />
          {templateLoading ? "Menyiapkan…" : "Unduh template"}
        </Button>
      </div>

      {!courseId ? <p className="text-sm text-muted">Pilih Course sebelum mengunduh template atau memeriksa workbook.</p> : null}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="field-label">
          File soal (.xlsx)
          <input
            ref={fileInput}
            className="field-input"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={!courseId || busy}
            onChange={(event) => chooseFile(event.currentTarget.files?.[0])}
          />
        </label>
        <Button type="button" variant="secondary" onClick={checkWorkbook} disabled={!courseId || !file || busy}>
          {previewMutation.isPending ? "Memeriksa…" : "Periksa workbook"}
        </Button>
      </div>

      {file ? (
        <p className="text-sm text-muted" role="status">
          File dipilih: <span className="font-semibold text-foreground">{file.name}</span> · {formatSize(file.size)}
        </p>
      ) : null}
      {error ? <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p> : null}
      {successMessage ? <p className="rounded-md border border-success/30 bg-success-soft px-3 py-2 text-sm text-success" role="status">{successMessage}</p> : null}

      {currentCandidate ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="font-semibold">Preview · {currentCandidate.file.name}</h4>
              <p className="mt-1 text-sm text-muted" aria-live="polite">
                {currentCandidate.preview.total} baris · {currentCandidate.preview.valid} valid · {currentCandidate.preview.invalid} bermasalah
              </p>
            </div>
            <Button type="button" onClick={() => void confirmImport()} disabled={!canAdd || busy}>
              <Upload size={16} aria-hidden="true" />
              {saving ? "Menyimpan draft…" : "Tambah " + currentCandidate.preview.valid + " soal valid"}
            </Button>
          </div>
          <DataTableShell>
            <DataTable caption="Preview baris soal Kuis Latihan dari workbook">
              <thead>
                <tr>
                  <th scope="col">Baris</th>
                  <th scope="col">Pertanyaan dan opsi</th>
                  <th scope="col">Kunci / poin</th>
                  <th scope="col">Pemeriksaan</th>
                </tr>
              </thead>
              <tbody>
                {currentCandidate.preview.rows.map((row) => (
                  <tr key={row.excel_row}>
                    <th scope="row">{row.excel_row}</th>
                    <td className="min-w-64">
                      <p className="font-semibold">{row.prompt || "(kosong)"}</p>
                      <p className="mt-1 text-xs text-muted">
                        {row.options
                          .map((option, index) => option ? String.fromCharCode(65 + index) + ". " + option : "")
                          .filter(Boolean)
                          .join(" · ") || "Belum ada opsi"}
                      </p>
                      {row.explanation ? <p className="mt-1 text-xs text-muted">Pembahasan: {row.explanation}</p> : null}
                    </td>
                    <td>{row.answer_key || "—"} / {row.points || "—"}</td>
                    <td>
                      {row.valid ? <span className="font-semibold text-success">Valid</span> : (
                        <ul className="space-y-1 text-sm text-danger">
                          {row.issues.map((issue, index) => (
                            <li key={issue.field + "-" + index}><strong>{issue.field}:</strong> {issue.message}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </DataTableShell>
          {currentCandidate.preview.invalid > 0 ? (
            <p className="text-sm text-muted">Baris yang bermasalah akan dilewati; soal valid dapat ditambahkan setelah dikonfirmasi.</p>
          ) : null}
          {currentCandidate.preview.valid > 0 && questionCount + currentCandidate.preview.valid > 50 ? (
            <p className="text-sm text-danger" role="alert">Kuis maksimal 50 soal. Hapus atau kurangi soal sebelum menambahkan workbook ini.</p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}