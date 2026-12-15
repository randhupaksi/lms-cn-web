import { apiClient } from "@/services/api/client";
import { downloadBlob } from "@/lib/download-blob";
import type { ApiEnvelope } from "@/types/api";

export type AcademicStructureWorkbookImportResult = {
  majors_created: number;
  majors_skipped: number;
  classes_created: number;
  classes_skipped: number;
  subjects_created: number;
  subjects_skipped: number;
};

export type CourseWorkbookImportResult = {
  created: number;
  skipped: number;
};

export async function downloadAcademicStructureTemplate() {
  const { data } = await apiClient.get<Blob>("/academic-structure/workbook/template", {
    responseType: "blob",
  });
  downloadBlob(data, "citra-negara-template-struktur-akademik.xlsx");
}

export async function importAcademicStructureWorkbook(file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await apiClient.post<ApiEnvelope<AcademicStructureWorkbookImportResult>>(
    "/academic-structure/workbook/import",
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data.data;
}

export async function downloadCourseTemplate(filters: {
  academicYearId?: string;
  classGroupId?: string;
} = {}) {
  const params = new URLSearchParams();
  if (filters.academicYearId) params.set("academic_year_id", filters.academicYearId);
  if (filters.classGroupId) params.set("class_group_id", filters.classGroupId);
  const query = params.size ? `?${params.toString()}` : "";
  const { data } = await apiClient.get<Blob>(`/courses/workbook/template${query}`, {
    responseType: "blob",
  });
  downloadBlob(data, "citra-negara-template-course.xlsx");
}

export async function importCourseWorkbook(file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await apiClient.post<ApiEnvelope<CourseWorkbookImportResult>>(
    "/courses/workbook/import",
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data.data;
}
