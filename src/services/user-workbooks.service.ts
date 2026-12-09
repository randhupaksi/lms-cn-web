import { apiClient } from "@/services/api/client";
import type { ApiEnvelope } from "@/types/api";
import { downloadBlob } from "@/lib/download-blob";

export type UserWorkbookScope = "managed" | "all";

export type UserWorkbookRowError = {
  row: number;
  field: string;
  message: string;
};

export type UserWorkbookPreview = {
  valid: boolean;
  total_rows: number;
  valid_rows: number;
  rows: Array<{
    row: number;
    full_name: string;
    identifier: string;
    role: string;
  }>;
  errors: UserWorkbookRowError[];
};

export type UserWorkbookImportSummary = {
  imported: number;
  skipped: number;
  errors: UserWorkbookRowError[];
};

export async function downloadUserWorkbookTemplate(scope: UserWorkbookScope) {
  const { data } = await apiClient.get<Blob>("/users/import/template", {
    params: { scope },
    responseType: "blob",
  });
  downloadBlob(data, "citra-negara-users-template.xlsx");
}

export async function exportUsersWorkbook(
  scope: UserWorkbookScope,
  filters: { search?: string; role?: string } = {},
) {
  const { data } = await apiClient.get<Blob>("/users/export", {
    params: { scope, search: filters.search || undefined, role: filters.role || undefined },
    responseType: "blob",
  });
  downloadBlob(data, "citra-negara-users-export.xlsx");
}

// The shared client defaults to JSON, which would serialize the form and drop
// the file, so each upload states that it is multipart.
const uploadOptions = {
  headers: { "Content-Type": "multipart/form-data" },
  timeout: 5 * 60 * 1_000,
};

export async function previewUsersWorkbook(
  scope: UserWorkbookScope,
  file: File,
) {
  const body = new FormData();
  body.append("file", file);
  const { data } = await apiClient.post<ApiEnvelope<UserWorkbookPreview>>(
    "/users/import/preview",
    body,
    { ...uploadOptions, params: { scope } },
  );
  return data.data;
}

export async function importUsersWorkbook(
  scope: UserWorkbookScope,
  file: File,
) {
  const body = new FormData();
  body.append("file", file);
  const { data } = await apiClient.post<ApiEnvelope<UserWorkbookImportSummary>>(
    "/users/import",
    body,
    { ...uploadOptions, params: { scope } },
  );
  return data.data;
}
