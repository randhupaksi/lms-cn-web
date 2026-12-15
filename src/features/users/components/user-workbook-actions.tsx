"use client";

import axios from "axios";
import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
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
import { ProfileInitials } from "@/components/ui/profile-initials";
import { FormDialog } from "@/components/ui/form-dialog";
import { RadixSelectField } from "@/components/ui/radix-select";
import { getApiErrorMessage } from "@/lib/api-error";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import { useAcademicYears } from "@/features/academics/use-academics";
import {
  useImportUserWorkbook,
  usePreviewUserWorkbook,
} from "@/features/users/use-users";
import {
  downloadUserWorkbookTemplate,
  exportUsersWorkbook,
  type UserWorkbookRowError,
  type UserWorkbookScope,
} from "@/services/user-workbooks.service";
import type { ApiErrorPayload } from "@/types/api";

type Props = {
  scope: UserWorkbookScope;
  search?: string;
  role?: string;
};

type View = "file" | "preview" | "done";
type ExportRole = "" | "superadmin" | "principal" | "curriculum" | "admin" | "teacher" | "student";

const exportRoleLabels: Record<Exclude<ExportRole, "">, string> = {
  superadmin: "Superadmin",
  principal: "Kepala sekolah",
  curriculum: "Kurikulum",
  admin: "Admin",
  teacher: "Guru",
  student: "Siswa",
};

function commitRowErrors(error: unknown): UserWorkbookRowError[] {
  if (!axios.isAxiosError<ApiErrorPayload>(error)) return [];
  const fields = error.response?.data?.errors ?? {};
  return Object.entries(fields).flatMap(([key, messages]) => {
    const match = key.match(/^row_(\d+)_(.+)$/);
    if (!match) return [];
    const apiField = match[2];
    const labels: Record<string, string> = {
      full_name: "Nama lengkap",
      identifier: "Username",
      nis: "NIS",
      nisn: "NISN",
      role: "Peran",
      class_group_id: "Kelas",
      temporary_password: "Password sementara",
      workbook: "Workbook",
    };
    return messages.map((message) => ({
      row: Number(match[1]),
      field: labels[apiField] ?? apiField,
      message,
    }));
  });
}

export function UserWorkbookActions({ scope, search, role }: Props) {
  const actorRole = useAuth().user?.role;
  const canUse =
    scope === "managed"
      ? actorRole === "admin" || actorRole === "superadmin"
      : actorRole === "superadmin";
  const yearsQuery = useAcademicYears(canUse);
  const { success: notifySuccess, error: notifyError } = useToast();
  const [academicYearId, setAcademicYearId] = useState("");
  const [busyDownload, setBusyDownload] = useState<"template" | "export" | null>(null);
  const [downloadError, setDownloadError] = useState("");
  const [templateOpen, setTemplateOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportScope, setExportScope] = useState(scope);
  const [exportSearch, setExportSearch] = useState(search ?? "");
  const [exportRole, setExportRole] = useState<ExportRole>((role as ExportRole | undefined) ?? "");
  const [exportBusy, setExportBusy] = useState(false);
  const [exportError, setExportError] = useState("");
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("file");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [commitErrors, setCommitErrors] = useState<UserWorkbookRowError[]>([]);
  const [previewFailureIssues, setPreviewFailureIssues] = useState<WorkbookIssue[]>([]);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const requestLock = useRef(false);
  const exportLock = useRef(false);
  const previewMutation = usePreviewUserWorkbook();
  const importMutation = useImportUserWorkbook();
  const resolvedAcademicYearId = academicYearId ||
    yearsQuery.data?.find((year) => year.status === "active")?.id ||
    yearsQuery.data?.[0]?.id ||
    "";
  const selectedYear = yearsQuery.data?.find((year) => year.id === resolvedAcademicYearId);
  const pending = previewMutation.isPending || importMutation.isPending;
  const preview = previewMutation.data;
  const previewRows = preview?.rows ?? [];
  const previewErrors = preview?.errors ?? [];
  const exportableRoles: Exclude<ExportRole, "">[] = exportScope === "all"
    ? ["superadmin", "principal", "curriculum", "admin", "teacher", "student"]
    : actorRole === "admin"
      ? ["teacher", "student", "admin", "curriculum"]
      : ["teacher", "student"];
  const workbookIssues = [
    ...workbookIssuesFromRows(previewErrors.map((item) => ({ row: item.row, field: item.field, message: item.message })), "Pengguna"),
    ...workbookIssuesFromRows(commitErrors.map((item) => ({ row: item.row, field: item.field, message: item.message })), "Pengguna"),
    ...previewFailureIssues,
  ];

  if (!canUse) return null;

  async function downloadTemplate() {
    setDownloadError("");
    if (!resolvedAcademicYearId) {
      setDownloadError("Pilih tahun ajaran untuk mengunduh daftar kelas.");
      return;
    }
    setBusyDownload("template");
    try {
      await downloadUserWorkbookTemplate(scope, resolvedAcademicYearId);
      notifySuccess("Template pengguna berhasil diunduh.");
      setTemplateOpen(false);
    } catch (error) {
      setDownloadError(
        getApiErrorMessage(
          error,
          "Template impor belum dapat diunduh.",
        ),
      );
      notifyError(getApiErrorMessage(error, "Template pengguna belum dapat diunduh."));
    } finally {
      setBusyDownload(null);
    }
  }

  function openExportDialog() {
    setExportScope(scope);
    setExportSearch(search ?? "");
    setExportRole((role as ExportRole | undefined) ?? "");
    setExportError("");
    setExportOpen(true);
  }

  function resetExportFilters() {
    setExportSearch(search ?? "");
    setExportRole((role as ExportRole | undefined) ?? "");
    setExportScope(scope);
    setExportError("");
  }

  function changeExportScope(nextScope: UserWorkbookScope) {
    setExportScope(nextScope);
    const allowedRoles = nextScope === "all"
      ? ["superadmin", "principal", "curriculum", "admin", "teacher", "student"]
      : actorRole === "admin"
        ? ["teacher", "student", "admin", "curriculum"]
        : ["teacher", "student"];
    if (exportRole && !allowedRoles.includes(exportRole)) setExportRole("");
    setExportError("");
  }

  async function downloadExport() {
    if (exportLock.current || exportBusy) return;
    exportLock.current = true;
    setExportBusy(true);
    setExportError("");
    try {
      await exportUsersWorkbook(exportScope, {
        search: exportSearch.trim(),
        role: exportRole || undefined,
        academicYearId: resolvedAcademicYearId,
      });
      notifySuccess("Ekspor pengguna berhasil diunduh.");
      setExportOpen(false);
    } catch (error) {
      const message = getApiErrorMessage(error, "Data pengguna belum dapat diekspor. Pilihan tetap tersimpan; coba lagi.");
      setExportError(message);
      notifyError(message);
    } finally {
      exportLock.current = false;
      setExportBusy(false);
    }
  }

  function resetDialog() {
    setOpen(false);
    setView("file");
    setFile(null);
    setFileError("");
    setCommitErrors([]);
    setPreviewFailureIssues([]);
    setImportedCount(null);
    previewMutation.reset();
    importMutation.reset();
  }

  function openImportDialog() {
    setOpen(true);
    setView("file");
    setFile(null);
    setFileError("");
    setCommitErrors([]);
    setPreviewFailureIssues([]);
    setImportedCount(null);
    previewMutation.reset();
    importMutation.reset();
  }

  function selectAcademicYear(value: string) {
    setAcademicYearId(value);
    setDownloadError("");
    setExportError("");
    setFile(null);
    setFileError("");
    setCommitErrors([]);
    setPreviewFailureIssues([]);
    setView("file");
    previewMutation.reset();
    importMutation.reset();
  }

  function chooseFile(selected: File | undefined, validationError = "") {
    setFileError("");
    setCommitErrors([]);
    previewMutation.reset();
    importMutation.reset();
    setImportedCount(null);
    if (validationError) {
      setFile(null);
      setView("file");
      setFileError(validationError);
      notifyError(validationError);
      return;
    }
    if (!selected) {
      setFile(null);
      setView("file");
      return;
    }
    const fileValidationError = validateXlsxFile(selected);
    if (fileValidationError) {
      setFile(null);
      setView("file");
      setFileError(fileValidationError);
      notifyError(fileValidationError);
      return;
    }
    setFile(selected);
    setView("file");
  }

  function previewFile() {
    if (
      !file ||
      !resolvedAcademicYearId ||
      requestLock.current ||
      previewMutation.isPending ||
      importMutation.isPending
    ) return;
    requestLock.current = true;
    setFileError("");
    setCommitErrors([]);
    setPreviewFailureIssues([]);
    previewMutation.mutate(
      { scope, file, academicYearId: resolvedAcademicYearId },
      {
        onSuccess: (result) => {
          setView("preview");
          if (result.valid) {
            notifySuccess(`${result.valid_rows} akun lolos pemeriksaan workbook.`);
          } else {
            const errorCount = result.errors?.length ?? 0;
            notifyError(errorCount
              ? `${errorCount} kesalahan ditemukan pada workbook pengguna.`
              : "Workbook pengguna berisi data yang perlu diperbaiki sebelum impor.");
          }
        },
        onError: (error) => {
          const message = getApiErrorMessage(error, "Workbook pengguna belum dapat diperiksa. Pastikan file mengikuti template.");
          setFileError(message);
          setPreviewFailureIssues(workbookIssuesFromError(error, message));
          notifyError(message);
        },
        onSettled: () => {
          requestLock.current = false;
        },
      },
    );
  }

  function confirmImport() {
    if (
      !file ||
      !resolvedAcademicYearId ||
      !preview?.valid ||
      requestLock.current ||
      previewMutation.isPending ||
      importMutation.isPending
    ) {
      return;
    }
    requestLock.current = true;
    setCommitErrors([]);
    importMutation.mutate(
      { scope, file, academicYearId: resolvedAcademicYearId },
      {
        onSuccess: (summary) => {
          setImportedCount(summary.imported);
          setView("done");
          notifySuccess(`${summary.imported} akun berhasil diimpor.`);
        },
        onError: (error) => {
          const rowErrors = commitRowErrors(error);
          setCommitErrors(rowErrors);
          notifyError(getApiErrorMessage(error, rowErrors[0]?.message ?? "Workbook pengguna tidak tersimpan. Periksa rincian kesalahan."));
        },
        onSettled: () => {
          requestLock.current = false;
        },
      },
    );
  }

  const closeDialog = () => {
    if (!pending) resetDialog();
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {yearsQuery.isError ? <p className="w-full text-sm text-danger" role="alert">Tahun ajaran belum dapat dimuat. Muat ulang halaman sebelum mengunduh atau mengimpor workbook.</p> : null}
      <WorkbookActionButtons
        onTemplate={() => {
          setDownloadError("");
          setTemplateOpen(true);
        }}
        onImport={openImportDialog}
        templatePending={busyDownload === "template"}
        importPending={pending}
        importPendingLabel="Memproses akun…"
        templateDisabled={yearsQuery.isLoading || yearsQuery.isError || busyDownload !== null}
        importDisabled={!resolvedAcademicYearId || yearsQuery.isLoading || yearsQuery.isError}
      >
        <Button
          type="button"
          variant="secondary"
          disabled={!resolvedAcademicYearId || yearsQuery.isLoading || yearsQuery.isError || exportBusy || pending}
          onClick={openExportDialog}
        >
          <FileSpreadsheet size={16} aria-hidden="true" />
          Ekspor XLSX
        </Button>
      </WorkbookActionButtons>

      {templateOpen ? (
        <FormDialog
          id={`user-workbook-template-${scope}`}
          icon={FileSpreadsheet}
          eyebrow="Template pengguna"
          title="Unduh template XLSX"
          description="Pilih tahun ajaran untuk menentukan kelas yang tersedia pada template pengguna."
          onClose={() => {
            if (!busyDownload) setTemplateOpen(false);
          }}
          dismissible={!busyDownload}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setTemplateOpen(false)} disabled={busyDownload !== null}>
                Batal
              </Button>
              <Button
                type="button"
                onClick={() => void downloadTemplate()}
                disabled={!resolvedAcademicYearId || yearsQuery.isLoading || yearsQuery.isError || busyDownload !== null}
              >
                <Download size={16} aria-hidden="true" />
                {busyDownload === "template" ? "Menyiapkan template…" : "Unduh template"}
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <label className="field-label">
              Tahun ajaran untuk kolom Kelas
              <RadixSelectField
                ariaLabel="Tahun ajaran untuk template pengguna"
                value={resolvedAcademicYearId}
                onValueChange={selectAcademicYear}
                placeholder={yearsQuery.isLoading ? "Memuat tahun ajaran…" : "Pilih tahun ajaran"}
                disabled={yearsQuery.isLoading || yearsQuery.isError || busyDownload !== null}
                searchable
                options={(yearsQuery.data ?? []).map((year) => ({ value: year.id, label: `${year.name}${year.status === "active" ? " · Aktif" : ""}` }))}
              />
            </label>
            {downloadError ? <p className="text-sm text-danger" role="alert">{downloadError}</p> : null}
          </div>
        </FormDialog>
      ) : null}

      {open ? (
        <WorkbookImportDialog
          id={`user-workbook-import-${scope}`}
        eyebrow="Impor pengguna"
        title={view === "done" ? "Impor selesai" : "Impor pengguna dari XLSX"}
        description={`Impor membuat akun baru dalam cakupan yang diizinkan. Kolom Kelas dipetakan hanya ke tahun ajaran ${selectedYear?.name ?? "yang dipilih"}. Seluruh data diperiksa sebelum penyimpanan.`}
        onClose={closeDialog}
        dismissible={!pending}
        pending={pending}
        footer={
          view === "file" ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={closeDialog}
                disabled={pending}
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={previewFile}
                disabled={!file || pending}
              >
                {previewMutation.isPending ? "Memeriksa workbook." : "Periksa workbook"}
              </Button>
            </>
          ) : view === "preview" ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => chooseFile(undefined)}
                disabled={pending}
              >
                Ganti file
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={closeDialog}
                disabled={pending}
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={confirmImport}
                disabled={!preview?.valid || pending}
              >
                {importMutation.isPending
                  ? "Mengimpor akun."
                  : `Konfirmasi impor ${preview?.valid_rows ?? 0} akun`}
              </Button>
            </>
          ) : (
            <Button type="button" onClick={closeDialog}>
              Selesai
            </Button>
          )
        }
      >
        <div className="space-y-4" aria-busy={pending}>
          {view === "file" ? (
            <>
              <label className="field-label">
                Tahun ajaran untuk kolom Kelas
                <RadixSelectField
                  ariaLabel="Tahun ajaran untuk impor pengguna"
                  value={resolvedAcademicYearId}
                  onValueChange={selectAcademicYear}
                  placeholder={yearsQuery.isLoading ? "Memuat tahun ajaran…" : "Pilih tahun ajaran"}
                  disabled={yearsQuery.isLoading || yearsQuery.isError || pending}
                  searchable
                  options={(yearsQuery.data ?? []).map((year) => ({ value: year.id, label: `${year.name}${year.status === "active" ? " · Aktif" : ""}` }))}
                />
              </label>
              <WorkbookFileField
                id={`user-workbook-file-${scope}`}
                label="File pengguna"
                file={file ?? undefined}
                error={fileError}
                disabled={pending}
                onFileChange={chooseFile}
              />
              <WorkbookErrorLog issues={previewFailureIssues} title="Kesalahan pemeriksaan" />
              <p className="text-sm text-muted">
                Maksimal 5 MiB. Password sementara wajib ada untuk akun baru, tetapi
                nilainya tidak ditampilkan pada preview atau hasil impor. Pengguna
                wajib menggantinya setelah login pertama.
              </p>
              <p className="text-sm text-muted">
                Tahun ajaran untuk kolom Kelas: <strong>{selectedYear?.name ?? "belum dipilih"}</strong>. Gunakan satu kolom Kelas dengan label pada template; server akan mencocokkan label ke ID kelas dalam tahun ini.
              </p>
            </>
          ) : view === "preview" && preview ? (
            <>
              <div
                className={`rounded-xl border p-4 ${
                  preview.valid
                    ? "border-primary/20 bg-primary-soft"
                    : "border-danger/20 bg-danger-soft"
                }`}
                role={preview.valid ? "status" : "alert"}
              >
                <p className="font-semibold">
                  {preview.valid
                    ? `${preview.valid_rows} akun siap dibuat.`
                    : "Belum ada akun yang dibuat; workbook memiliki kesalahan."}
                </p>
                <p className="mt-1 text-sm">
                  {preview.total_rows} baris data diperiksa. Password sementara tidak
                  ditampilkan di tabel ini dan wajib diganti saat login pertama.
                </p>
                <p className="mt-1 text-sm">Kelas dicocokkan dalam tahun ajaran <strong>{preview.academic_year_name ?? selectedYear?.name ?? "yang dipilih"}</strong>.</p>
              </div>
              {previewRows.length > 0 ? (
                <div className="max-h-64 overflow-auto rounded-xl border border-border">
                  <DataTable caption="Preview akun dari workbook yang dipilih">
                    <thead>
                      <tr>
                        <th>Baris</th>
                        <th>Nama lengkap</th>
                        <th>NIS</th>
                        <th>NISN</th>
                        <th>Username / NIP</th>
                        <th>Peran</th>
                        <th>Kelas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row) => (
                        <tr key={`${row.row}-${row.identifier}`}>
                          <td>{row.row}</td>
                          <td>
                            <span className="inline-flex min-w-0 items-center gap-3">
                              <ProfileInitials name={row.full_name} />
                              <span>{row.full_name}</span>
                            </span>
                          </td>
                          <td>{row.nis}</td>
                          <td>{row.nisn}</td>
                          <td>{row.role === "student" ? "" : row.identifier}</td>
                          <td>{row.role}</td>
                          <td>{row.role === "student" ? row.class_name : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </DataTable>
                </div>
              ) : null}
              <WorkbookErrorLog issues={workbookIssues} title="Kesalahan per baris" />
              {preview.valid ? (
                <p className="flex items-start gap-2 text-sm text-muted">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Konfirmasi akan membuat akun baru. Jika validasi berubah sebelum
                  penyimpanan, seluruh impor ditolak tanpa menyimpan sebagian baris.
                </p>
              ) : null}
            </>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary-soft p-4">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="font-semibold">{importedCount ?? 0} akun berhasil dibuat.</p>
                <p className="mt-1 text-sm text-muted">
                  Tidak ada password atau hash password yang ditampilkan atau diekspor.
                  Bagikan password sementara melalui kanal sekolah yang aman.
                </p>
                {previewRows.some((row) => row.role === "student") ? (
                  <div className="mt-3 rounded-lg border border-border bg-card p-3">
                    <p className="text-sm font-semibold">Langkah berikutnya untuk akun siswa</p>
                    <p className="mt-1 text-sm text-muted">Workbook tidak menetapkan rombel. Akun siswa tetap belum mendapat akses Course sampai Admin atau Superadmin menempatkannya ke rombel tahun ajaran aktif. Status siswa yang belum ditempatkan terlihat di direktori pengguna.</p>
                    <Link href="/admin/users" className="button-secondary mt-3 inline-flex" onClick={closeDialog}>Buka direktori untuk menempatkan siswa</Link>
                  </div>
                ) : null}
              </div>
            </div>
          )}
          {previewMutation.isError && view === "preview" ? (
            <p className="text-sm text-danger" role="alert">
              {getApiErrorMessage(
                previewMutation.error,
                "Workbook belum dapat diperiksa. Pilih file lain atau periksa templatenya.",
              )}
            </p>
          ) : null}
          {importMutation.isError && commitErrors.length === 0 ? (
            <p className="text-sm text-danger" role="alert">
              {getApiErrorMessage(
                importMutation.error,
                "Workbook tidak disimpan. Periksa username dan ulangi preview.",
              )}
            </p>
          ) : null}
        </div>
        </WorkbookImportDialog>
      ) : null}
      {exportOpen ? (
        <FormDialog
          id={`user-workbook-export-${scope}`}
          icon={FileSpreadsheet}
          eyebrow="Ekspor pengguna"
          title="Ekspor direktori ke Excel"
          description="Workbook memuat seluruh akun yang cocok dengan pilihan ini. Filter di sini tidak mengubah tabel direktori."
          onClose={() => {
            if (!exportBusy) setExportOpen(false);
          }}
          dismissible={!exportBusy}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setExportOpen(false)} disabled={exportBusy}>
                Batal
              </Button>
              <Button type="button" onClick={() => void downloadExport()} disabled={exportBusy}>
                {exportBusy ? "Menyiapkan file…" : "Unduh .xlsx"}
              </Button>
            </>
          }
        >
          <div className="space-y-4" aria-busy={exportBusy}>
            <label className="field-label">
              Tahun ajaran untuk kolom Kelas
              <RadixSelectField
                ariaLabel="Tahun ajaran untuk ekspor pengguna"
                value={resolvedAcademicYearId}
                onValueChange={selectAcademicYear}
                placeholder={yearsQuery.isLoading ? "Memuat tahun ajaran…" : "Pilih tahun ajaran"}
                disabled={yearsQuery.isLoading || yearsQuery.isError || exportBusy}
                searchable
                options={(yearsQuery.data ?? []).map((year) => ({ value: year.id, label: `${year.name}${year.status === "active" ? " · Aktif" : ""}` }))}
              />
            </label>
            {actorRole === "superadmin" ? (
              <label className="field-label">
                Cakupan akun
                <RadixSelectField
                  value={exportScope}
                  onValueChange={(value) => changeExportScope(value as UserWorkbookScope)}
                  placeholder="Pilih cakupan"
                  options={[
                    { value: "managed", label: "Guru dan siswa" },
                    { value: "all", label: "Semua akun" },
                  ]}
                  disabled={exportBusy}
                />
              </label>
            ) : null}
            <label className="field-label">
              Cari nama atau identitas
              <input
                className="field-input"
                type="search"
                value={exportSearch}
                onChange={(event) => setExportSearch(event.target.value)}
                placeholder="Nama, NIS, NIP, atau username"
                disabled={exportBusy}
              />
            </label>
            <label className="field-label">
              Peran
              <RadixSelectField
                value={exportRole || "all"}
                onValueChange={(value) => setExportRole(value === "all" ? "" : value as ExportRole)}
                placeholder="Semua peran"
                options={[
                  { value: "all", label: "Semua peran dalam cakupan" },
                  ...exportableRoles.map((value) => ({ value, label: exportRoleLabels[value] })),
                ]}
                disabled={exportBusy}
              />
            </label>
            <section className="rounded-xl border border-border bg-surface-muted p-4" aria-live="polite">
              <p className="font-semibold">Ringkasan ekspor</p>
              <p className="mt-1 text-sm text-muted">
                Cakupan {exportScope === "all" ? "semua akun" : "akun yang dikelola"}; peran {exportRole ? exportRoleLabels[exportRole] : "semua"}; pencarian {exportSearch.trim() ? `“${exportSearch.trim()}”` : "tanpa kata kunci"}.
              </p>
              <p className="mt-2 text-xs text-muted">Jumlah akun tidak ditaksir dari halaman tabel. Kelas siswa mengikuti penempatan administratif saat file dibuat; selain siswa atau siswa tanpa kelas, kolom Kelas kosong.</p>
              <Button type="button" variant="secondary" className="mt-3" onClick={resetExportFilters} disabled={exportBusy}>
                Gunakan filter direktori
              </Button>
            </section>
            {exportError ? <p className="text-sm text-danger" role="alert">{exportError}</p> : null}
          </div>
        </FormDialog>
      ) : null}
    </div>
  );
}
