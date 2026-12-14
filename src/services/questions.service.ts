import { apiClient } from "@/services/api/client";
import type { ApiEnvelope, PaginatedEnvelope } from "@/types/api";
import type { Question } from "@/types/lms";
import { downloadBlob } from "@/lib/download-blob";

export type QuestionInput = {
  course_id: string;
  type: "single_choice";
  stem: string;
  explanation: string;
  default_points: number;
  category: string;
  tags: string[];
  options: { content: string; is_correct: boolean }[];
};
export type QuestionFilter = {
  search?: string;
  category?: string;
  tag?: string;
  status?: string;
  page?: number;
  per_page?: number;
};
export type QuestionWorkbookPreviewRow = {
  excel_row: number;
  question: string;
  options: string[];
  answer_key: string;
  points: number;
  explanation?: string;
  valid: boolean;
  issues: { field: string; message: string }[];
};
export type QuestionWorkbookPreview = {
  total: number;
  valid: number;
  invalid: number;
  importable: boolean;
  rows: QuestionWorkbookPreviewRow[];
};
export type QuestionWorkbookImportSummary = {
  questions: number;
  replayed: boolean;
};
export async function listQuestions(
  courseId: string | undefined,
  filter: QuestionFilter = {},
) {
  const { data } = await apiClient.get<PaginatedEnvelope<Question>>(
    "/questions",
    { params: { course_id: courseId || undefined, ...filter } },
  );
  return data;
}
export async function createQuestion(input: QuestionInput) {
  const { data } = await apiClient.post<ApiEnvelope<Question>>(
    "/questions",
    input,
  );
  return data.data;
}
export async function updateQuestion(id: string, input: QuestionInput) {
  const { data } = await apiClient.put<ApiEnvelope<Question>>(
    `/questions/${id}`,
    input,
  );
  return data.data;
}
export async function archiveQuestion(id: string) {
  await apiClient.delete(`/questions/${id}`);
}

export async function downloadQuestionWorkbookTemplate() {
  const { data } = await apiClient.get<Blob>("/questions/workbook/template", {
    responseType: "blob",
  });
  downloadBlob(data, "citra-negara-question-template.xlsx");
}

function questionWorkbookForm(courseId: string, file: File) {
  const body = new FormData();
  body.append("course_id", courseId);
  body.append("file", file);
  return body;
}

export async function previewQuestionWorkbook(courseId: string, file: File) {
  const { data } = await apiClient.post<ApiEnvelope<QuestionWorkbookPreview>>(
    "/questions/workbook/preview",
    questionWorkbookForm(courseId, file),
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data.data;
}

export async function importQuestionWorkbook(
  courseId: string,
  file: File,
  idempotencyKey: string,
) {
  const { data } = await apiClient.post<ApiEnvelope<QuestionWorkbookImportSummary>>(
    "/questions/workbook/import",
    questionWorkbookForm(courseId, file),
    {
      headers: {
        "Content-Type": "multipart/form-data",
        "Idempotency-Key": idempotencyKey,
      },
    },
  );
  return data.data;
}
