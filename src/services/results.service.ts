import { apiClient } from "@/services/api/client";
import { downloadBlob } from "@/lib/download-blob";
import type { ApiEnvelope, PaginatedEnvelope } from "@/types/api";
import type { ExamResult } from "@/types/lms";
export async function listExamResults(examId: string) {
  const { data } = await apiClient.get<PaginatedEnvelope<ExamResult>>(
    "/results",
    { params: { exam_id: examId } },
  );
  return data;
}
export type ResultFilter = { exam_id?: string; course_id?: string; search?: string; page?: number; per_page?: number };
export async function listResults(filter: ResultFilter = {}) {
  const { data } = await apiClient.get<PaginatedEnvelope<ExamResult>>("/results", {
    params: filter,
  });
  return data;
}
export async function publishResults(examId: string) {
  const { data } = await apiClient.post<
    ApiEnvelope<{ published_count: number }>
  >(`/results/exams/${examId}/publish`);
  return data.data;
}
export async function exportResultsReport(filter: Pick<ResultFilter, "exam_id" | "course_id" | "search">) {
  const { data } = await apiClient.get<Blob>("/results/export", {
    params: filter,
    responseType: "blob",
  });
  downloadBlob(data, "citra-negara-laporan-hasil-ujian.xlsx");
}
export async function listStudentResults(filter: { search?: string; page?: number; per_page?: number } = {}) {
  const { data } = await apiClient.get<PaginatedEnvelope<ExamResult>>("/student/results", {
    params: filter,
  });
  return data;
}
