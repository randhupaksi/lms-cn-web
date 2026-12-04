import { apiClient } from "@/services/api/client";
import type { ApiEnvelope } from "@/types/api";

export type CourseLearningSummary = {
  course_id: string; course_name: string; enrolled_students: number;
  published_materials: number; material_completions: number; material_completion_rate: number;
  published_assignments: number; assignment_submissions: number; graded_submissions: number;
  assignment_submission_rate: number; published_quizzes: number; quiz_attempts: number; quiz_average_percent: number;
};
import type {
  DashboardSummary,
  DashboardInsights,
  ExamAnalytics,
} from "@/types/lms";

export async function getDashboardSummary() {
  const { data } = await apiClient.get<ApiEnvelope<DashboardSummary>>(
    "/analytics/dashboard",
  );
  return data.data;
}
export async function getExamAnalytics(examId: string) {
  const { data } = await apiClient.get<ApiEnvelope<ExamAnalytics>>(
    `/analytics/exams/${examId}`,
  );
  return data.data;
}

export async function getDashboardInsights() {
  const { data } = await apiClient.get<ApiEnvelope<DashboardInsights>>(
    "/analytics/dashboard/insights",
  );
  return data.data;
}

export async function getCourseLearningSummary(courseId: string) {
  const { data } = await apiClient.get<ApiEnvelope<CourseLearningSummary>>(`/analytics/courses/${courseId}/learning`);
  return data.data;
}
