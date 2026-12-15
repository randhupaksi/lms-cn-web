"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import axios from "axios";
import { Download, FileSpreadsheet, Upload, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { FormDialog } from "@/components/ui/form-dialog";
import { cn } from "@/lib/cn";
import type { ApiErrorPayload } from "@/types/api";

export const MAX_XLSX_BYTES = 5 * 1024 * 1024;
export const XLSX_ACCEPT = ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export type WorkbookIssue = {
  sheet?: string;
  row?: number | string;
  column?: string;
  message: string;
};

const apiFieldLabels: Record<string, string> = {
  class_group_id: "Kelas",
  code: "Kode",
  full_name: "Nama lengkap",
  identifier: "Username / NIP",
  major_id: "Jurusan",
  nis: "NIS",
  nisn: "NISN",
  role: "Peran",
  subject_id: "Mata pelajaran",
  temporary_password: "Password sementara",
  workbook: "Workbook",
};

export function validateXlsxFile(file?: File): string | null {
  if (!file) return "Pilih file workbook terlebih dahulu.";
  if (!file.name.toLocaleLowerCase().endsWith(".xlsx")) {
    return "File harus berformat .xlsx. Simpan ulang dari Excel sebagai Workbook Excel (.xlsx).";
  }
  if (file.size > MAX_XLSX_BYTES) return "Ukuran workbook maksimal 5 MiB.";
  if (file.size === 0) return "File workbook kosong. Pilih file .xlsx yang berisi data.";
  return null;
}

function issueFromApiField(key: string, message: string): WorkbookIssue {
  const sheetCell = key.match(/^([^!]+)!([A-Z]+)(\d+)$/i);
  if (sheetCell) {
    return {
      sheet: sheetCell[1],
      row: Number(sheetCell[3]),
      column: `Kolom ${sheetCell[2].toUpperCase()}`,
      message,
    };
  }

  const rowField = key.match(/^row_(\d+)_(.+)$/i);
  if (rowField) {
    const field = rowField[2];
    const isColumn = /^[A-Z]{1,3}$/i.test(field);
    return {
      row: Number(rowField[1]),
      column: isColumn ? `Kolom ${field.toUpperCase()}` : apiFieldLabels[field] ?? field.replaceAll("_", " "),
      message,
    };
  }

  return {
    sheet: key.toLocaleLowerCase() === "workbook" ? "Workbook" : undefined,
    column: apiFieldLabels[key] ?? key.replaceAll("_", " "),
    message,
  };
}

function parseWorkbookMessage(message: string): WorkbookIssue | null {
  const rowMatch = message.match(/^(Materi|Tugas|Kuis) baris (\d+):\s*(.+)$/i);
  if (rowMatch) {
    return { sheet: rowMatch[1], row: Number(rowMatch[2]), column: "Isi baris", message: rowMatch[3] };
  }
  const headerMatch = message.match(/^Header kolom (\d+) pada sheet (.+?) tidak sesuai template\.?$/i);
  if (headerMatch) {
    return { sheet: headerMatch[2], row: 3, column: `Kolom ${headerMatch[1]}`, message: "Nama header tidak sesuai template." };
  }
  return null;
}

export function workbookIssuesFromError(error: unknown, fallback: string): WorkbookIssue[] {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const fields = error.response?.data?.errors;
    if (fields && Object.keys(fields).length) {
      return Object.entries(fields).flatMap(([key, messages]) =>
        (messages ?? []).map((message) => issueFromApiField(key, message)),
      );
    }
    const message = error.response?.data?.message?.trim();
    if (message) return [parseWorkbookMessage(message) ?? { sheet: "Workbook", column: "Struktur / data", message }];
  }

  const message = error instanceof Error ? error.message.trim() : "";
  return [parseWorkbookMessage(message) ?? { sheet: "Workbook", column: "Struktur / data", message: message || fallback }];
}

export function workbookIssuesFromRows(
  rows: Array<{ row: number; field: string; message: string }>,
  sheet?: string,
): WorkbookIssue[] {
  return rows.map((issue) => ({ sheet, row: issue.row, column: issue.field, message: issue.message }));
}

export function WorkbookActionButtons({
  onTemplate,
  onImport,
  templatePending = false,
  importPending = false,
  templateDisabled = false,
  importDisabled = false,
  templateLabel = "Template XLSX",
  importLabel = "Impor XLSX",
  importPendingLabel = "Memeriksa workbook…",
  className,
  importButtonProps,
  children,
}: {
  onTemplate: () => void;
  onImport: () => void;
  templatePending?: boolean;
  importPending?: boolean;
  templateDisabled?: boolean;
  importDisabled?: boolean;
  templateLabel?: string;
  importLabel?: string;
  importPendingLabel?: string;
  className?: string;
  importButtonProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick" | "children" | "disabled">;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Button type="button" variant="secondary" onClick={onTemplate} disabled={templateDisabled || templatePending || importPending}>
        <Download size={16} aria-hidden="true" />
        {templatePending ? "Menyiapkan template…" : templateLabel}
      </Button>
      <Button {...importButtonProps} type="button" variant="secondary" onClick={onImport} disabled={importDisabled || templatePending || importPending}>
        <Upload size={16} aria-hidden="true" />
        {importPending ? importPendingLabel : importLabel}
      </Button>
      {children}
    </div>
  );
}

export function WorkbookImportDialog({
  id,
  eyebrow,
  title,
  description,
  onClose,
  pending = false,
  dismissible = !pending,
  icon: Icon = FileSpreadsheet,
  footer,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  onClose: () => void;
  pending?: boolean;
  dismissible?: boolean;
  icon?: LucideIcon;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <FormDialog
      id={id}
      icon={Icon}
      eyebrow={eyebrow}
      title={title}
      description={description}
      onClose={onClose}
      dismissible={dismissible}
      footer={footer}
    >
      <div className="space-y-4" aria-busy={pending}>
        {children}
      </div>
    </FormDialog>
  );
}

export function WorkbookFileField({
  id,
  label = "File workbook (.xlsx)",
  file,
  error,
  disabled = false,
  onFileChange,
}: {
  id: string;
  label?: string;
  file?: File;
  error?: string;
  disabled?: boolean;
  onFileChange: (file: File | undefined, error: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="field-label" htmlFor={id}>{label}</label>
      <input
        id={id}
        className="field-input"
        type="file"
        accept={XLSX_ACCEPT}
        disabled={disabled}
        onChange={(event) => {
          const nextFile = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          const validationError = nextFile ? validateXlsxFile(nextFile) : "";
          onFileChange(validationError ? undefined : nextFile, validationError ?? "");
        }}
      />
      {file ? <p className="text-sm text-muted" role="status">Dipilih: <span className="font-semibold text-foreground">{file.name}</span> · {(file.size / (1024 * 1024)).toFixed(2)} MiB</p> : null}
      {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
    </div>
  );
}

export function WorkbookErrorLog({
  issues,
  title = "Log kesalahan workbook",
}: {
  issues: WorkbookIssue[];
  title?: string;
}) {
  if (!issues.length) return null;
  return (
    <section className="space-y-2" role="alert" aria-label={title}>
      <h3 className="font-semibold text-danger">{title} ({issues.length})</h3>
      <div className="max-h-64 overflow-auto rounded-xl border border-danger/20">
        <DataTable caption={title}>
          <thead>
            <tr>
              <th scope="col">Sheet</th>
              <th scope="col">Baris</th>
              <th scope="col">Kolom</th>
              <th scope="col">Masalah</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((issue, index) => (
              <tr key={`${issue.sheet ?? ""}-${issue.row ?? ""}-${issue.column ?? ""}-${index}`}>
                <td>{issue.sheet || "—"}</td>
                <td>{issue.row ?? "—"}</td>
                <td>{issue.column || "—"}</td>
                <td>{issue.message}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </div>
    </section>
  );
}
