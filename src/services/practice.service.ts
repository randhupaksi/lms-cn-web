import { apiClient } from "@/services/api/client";
import type { ApiEnvelope, PaginatedEnvelope } from "@/types/api";
import { downloadBlob } from "@/lib/download-blob";

export type PracticeOption = {
  id: string;
  content: string;
  position: number;
  is_correct?: boolean;
};
export type PracticeQuestion = {
  id: string;
  prompt: string;
  points: number;
  position: number;
  explanation?: string;
  options: PracticeOption[];
};
export type PracticeQuiz = {
  id: string;
  course_id: string;
  course_name?: string;
  material_id?: string;
  title: string;
  instructions: string;
  position: number;
  max_attempts: number;
  has_open_attempt?: boolean;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  question_count: number;
  max_score: number;
  attempt_count?: number;
  best_score?: number;
  questions?: PracticeQuestion[];
};
export type PracticeQuestionInput = {
  prompt: string;
  explanation: string;
  points: number;
  options: { content: string; is_correct: boolean }[];
};
export type PracticeWorkbookIssue = { field: string; message: string };
export type PracticeWorkbookRow = {
  excel_row: number;
  prompt: string;
  options: string[];
  answer_key: string;
  points: number;
  explanation: string;
  valid: boolean;
  issues: PracticeWorkbookIssue[];
};
export type PracticeWorkbookPreview = {
  total: number;
  valid: number;
  invalid: number;
  importable: boolean;
  rows: PracticeWorkbookRow[];
};
export type PracticeQuizInput = {
  course_id: string;
  material_id?: string | null;
  title: string;
  instructions: string;
  position: number;
  max_attempts: number;
  questions: PracticeQuestionInput[];
};
export type PracticeAttempt = {
  id: string;
  quiz_id: string;
  quiz_title?: string;
  attempt_number: number;
  status: "in_progress" | "submitted";
  score: number | null;
  max_score: number;
  started_at: string;
  submitted_at: string | null;
  questions: PracticeQuestion[];
  answers?: {
    question_id: string;
    selected_option_id: string | null;
    correct_option_id: string;
    is_correct: boolean;
    points_earned: number;
    points: number;
    explanation: string;
  }[];
};

export async function listPracticeQuizzes(courseId?: string) {
  const { data } = await apiClient.get<PaginatedEnvelope<PracticeQuiz>>(
    "/practice-quizzes",
    { params: { course_id: courseId || undefined, per_page: 100 } },
  );
  return data;
}
export async function createPracticeQuiz(input: PracticeQuizInput) {
  const { data } = await apiClient.post<ApiEnvelope<PracticeQuiz>>(
    "/practice-quizzes",
    input,
  );
  return data.data;
}
export async function getPracticeQuiz(id: string) {
  const { data } = await apiClient.get<ApiEnvelope<PracticeQuiz>>(
    `/practice-quizzes/${id}`,
  );
  return data.data;
}
export async function updatePracticeQuiz(id: string, input: PracticeQuizInput) {
  const { data } = await apiClient.put<ApiEnvelope<PracticeQuiz>>(
    `/practice-quizzes/${id}`,
    input,
  );
  return data.data;
}
export async function publishPracticeQuiz(id: string) {
  await apiClient.post(`/practice-quizzes/${id}/publish`);
}
export async function startPracticeAttempt(quizId: string) {
  const { data } = await apiClient.post<ApiEnvelope<PracticeAttempt>>(
    `/practice-quizzes/${quizId}/attempts`,
  );
  return data.data;
}
export async function getPracticeAttempt(id: string) {
  const { data } = await apiClient.get<ApiEnvelope<PracticeAttempt>>(
    `/practice-quizzes/attempts/${id}`,
  );
  return data.data;
}
export async function submitPracticeAttempt(
  id: string,
  answers: { question_id: string; selected_option_id: string }[],
) {
  const { data } = await apiClient.post<ApiEnvelope<PracticeAttempt>>(
    `/practice-quizzes/attempts/${id}/submit`,
    { answers },
  );
  return data.data;
}
export async function downloadPracticeWorkbookTemplate(courseId: string) {
  const { data } = await apiClient.get<Blob>("/practice-quizzes/workbook/template", {
    params: { course_id: courseId },
    responseType: "blob",
  });
  downloadBlob(data, "citra-negara-template-soal-kuis-latihan.xlsx");
}
export async function previewPracticeWorkbook(courseId: string, file: File) {
  const body = new FormData();
  body.append("course_id", courseId);
  body.append("file", file);
  const { data } = await apiClient.post<ApiEnvelope<PracticeWorkbookPreview>>(
    "/practice-quizzes/workbook/preview",
    body,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data.data;
}
