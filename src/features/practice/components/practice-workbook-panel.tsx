"use client";

import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import {
  WorkbookActionButtons,
  WorkbookErrorLog,
  WorkbookFileField,
  WorkbookImportDialog,
  workbookIssuesFromError,
  workbookIssuesFromRows,
  validateXlsxFile,
  type WorkbookIssue,
} from "@/components/ui/workbook-import";
import { useToast } from "@/providers/toast-provider";
import { getApiErrorMessage } from "@/lib/api-error";
import { usePreviewPracticeWorkbook } from "@/features/practice/use-practice";
import {
  downloadPracticeWorkbookTemplate,
  type PracticeQuestionInput,
  type PracticeWorkbookPreview,
} from "@/services/practice.service";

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
  const { success: notifySuccess, error: notifyError } = useToast();
  const [file, setFile] = useState<File>();
  const [candidate, setCandidate] = useState<{
    courseId: string;
    file: File;
    preview: PracticeWorkbookPreview;
  } | null>(null);
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<WorkbookIssue[]>([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const previewMutation = usePreviewPracticeWorkbook();
  const busy = disabled || previewMutation.isPending || templateLoading || saving;

  function clearImportState() {
    setFile(undefined);
    setCandidate(null);
    setError("");
    setIssues([]);
    setSuccessMessage("");
    previewMutation.reset();
  }

  function chooseFile(nextFile?: File, validationError = "") {
    setFile(validationError ? undefined : nextFile);
    setCandidate(null);
    setError(validationError);
    setIssues([]);
    setSuccessMessage("");
    previewMutation.reset();
    if (validationError) notifyError(validationError);
  }

  async function downloadTemplate() {
    if (!courseId || busy) return;
    setTemplateLoading(true);
    try {
      await downloadPracticeWorkbookTemplate(courseId);
      notifySuccess("Template soal Kuis Latihan berhasil diunduh.");
    } catch (downloadError) {
      const message = getApiErrorMessage(downloadError, "Template soal Kuis Latihan belum dapat diunduh.");
      setError(message);
      notifyError(message);
    } finally {
      setTemplateLoading(false);
    }
  }

  function checkWorkbook() {
    if (!courseId || !file || busy) {
      const message = !courseId
        ? "Pilih Course tujuan sebelum memeriksa workbook Kuis Latihan."
        : "Pilih file workbook Kuis Latihan terlebih dahulu.";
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
    setError("");
    setIssues([]);
    setSuccessMessage("");
    const requestedCourseId = courseId;
    previewMutation.mutate(
      { courseId: requestedCourseId, file },
      {
        onSuccess: (preview) => {
          setCandidate({ courseId: requestedCourseId, file, preview });
          if (preview.invalid > 0) {
            notifyError(`${preview.invalid} baris workbook bermasalah. Tinjau log sebelum menambahkan soal yang valid.`);
          } else {
            notifySuccess(`${preview.valid} soal lolos pemeriksaan workbook.`);
          }
        },
        onError: (previewError) => {
          const message = getApiErrorMessage(previewError, "Workbook Kuis Latihan belum dapat diperiksa.");
          setCandidate(null);
          setError(message);
          setIssues(workbookIssuesFromError(previewError, message));
          notifyError(message);
        },
      },
    );
  }

  async function confirmImport() {
    if (!candidate || !candidate.preview.importable || busy) return;
    if (candidate.courseId !== courseId || candidate.file !== file) {
      const message = "Course atau file berubah. Periksa workbook kembali sebelum menambahkan soal.";
      setCandidate(null);
      setError(message);
      notifyError(message);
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
      const message = !importedQuestions.length
        ? "Tidak ada soal valid yang dapat ditambahkan dari workbook ini."
        : "Kuis maksimal berisi 50 soal. Hapus atau kurangi soal sebelum menambahkan workbook ini.";
      setError(message);
      notifyError(message);
      return;
    }
    setError("");
    setIssues([]);
    setSaving(true);
    try {
      await onConfirmImport(importedQuestions);
      const skipped = candidate.preview.invalid;
      const message = importedQuestions.length + " soal valid ditambahkan ke draft" +
        (skipped ? `; ${skipped} baris bermasalah dilewati.` : ".");
      setSuccessMessage(message);
      notifySuccess(message);
      setCandidate(null);
      setFile(undefined);
      previewMutation.reset();
    } catch (importError) {
      const message = getApiErrorMessage(importError, "Draft belum dapat disimpan dengan soal dari workbook.");
      setError(message);
      setIssues(workbookIssuesFromError(importError, message));
      notifyError(message);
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
  const rowIssues: WorkbookIssue[] = currentCandidate
    ? workbookIssuesFromRows(
        currentCandidate.preview.rows.flatMap((row) =>
          row.issues.map((issue) => ({ row: row.excel_row, field: issue.field, message: issue.message })),
        ),
        "Soal Kuis Latihan",
      )
    : [];

  return (
    <section className="space-y-4 rounded-md border border-border bg-card-soft p-4" aria-labelledby="practice-workbook-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <FileSpreadsheet size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h3 id="practice-workbook-heading" className="font-semibold">Impor soal dari Excel</h3>
            <p className="mt-1 max-w-3xl text-sm text-muted">
              Workbook hanya memuat pertanyaan latihan. Baris valid ditambahkan ke draft setelah dikonfirmasi; kuis tetap berstatus draft.
            </p>
          </div>
        </div>
        <WorkbookActionButtons
          onTemplate={() => void downloadTemplate()}
          onImport={() => {
            clearImportState();
            setImportOpen(true);
          }}
          templatePending={templateLoading}
          importPending={previewMutation.isPending || saving}
          importPendingLabel="Memproses soal…"
          templateDisabled={!courseId || disabled}
          importDisabled={!courseId || disabled}
        />
      </div>
      {!courseId ? <p className="text-sm text-muted">Pilih Course sebelum mengunduh template atau memeriksa workbook.</p> : null}
      {successMessage ? <p className="text-sm text-success" role="status">{successMessage}</p> : null}

      {importOpen ? (
        <WorkbookImportDialog
          id="practice-workbook-import"
          eyebrow="Kuis latihan · workbook"
          title="Impor soal Kuis Latihan"
          description="Periksa semua baris sebelum menambahkan soal ke draft. Baris tidak valid dilewati; batas total kuis tetap 50 soal."
          onClose={() => {
            if (!busy) setImportOpen(false);
          }}
          pending={busy}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setImportOpen(false)} disabled={busy}>Batal</Button>
              {currentCandidate ? (
                <>
                  <Button type="button" variant="secondary" onClick={() => chooseFile(undefined)} disabled={busy}>Ganti file</Button>
                  <Button type="button" onClick={() => void confirmImport()} disabled={!canAdd || busy}>
                    {saving ? "Menyimpan draft…" : `Tambah ${currentCandidate.preview.valid} soal valid`}
                  </Button>
                </>
              ) : (
                <Button type="button" onClick={checkWorkbook} disabled={!courseId || !file || busy}>
                  {previewMutation.isPending ? "Memeriksa workbook…" : "Periksa workbook"}
                </Button>
              )}
            </>
          }
        >
          <p className="text-sm text-muted">Course tujuan: <span className="font-semibold text-foreground">{courseId}</span></p>
          <WorkbookFileField
            id="practice-workbook-file"
            label="File soal (.xlsx)"
            file={file}
            error={error}
            disabled={busy}
            onFileChange={chooseFile}
          />
          {currentCandidate ? (
            <section className="space-y-3" aria-labelledby="practice-workbook-preview-title">
              <div>
                <h4 id="practice-workbook-preview-title" className="font-semibold">Preview · {currentCandidate.file.name}</h4>
                <p className="mt-1 text-sm text-muted" aria-live="polite">
                  {currentCandidate.preview.total} baris · {currentCandidate.preview.valid} valid · {currentCandidate.preview.invalid} bermasalah
                </p>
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
                            {row.options.map((option, index) => option ? String.fromCharCode(65 + index) + ". " + option : "").filter(Boolean).join(" · ") || "Belum ada opsi"}
                          </p>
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
              {currentCandidate.preview.valid > 0 && questionCount + currentCandidate.preview.valid > 50 ? (
                <p className="text-sm text-danger" role="alert">Kuis maksimal 50 soal. Hapus atau kurangi soal sebelum menambahkan workbook ini.</p>
              ) : null}
            </section>
          ) : null}
          <WorkbookErrorLog issues={issues} />
          {successMessage ? <p className="rounded-md border border-success/30 bg-success-soft px-4 py-3 text-sm text-success" role="status">{successMessage}</p> : null}
        </WorkbookImportDialog>
      ) : null}
    </section>
  );
}
