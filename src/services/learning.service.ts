import { apiClient } from "@/services/api/client";
import type { ApiEnvelope, PaginatedEnvelope } from "@/types/api";

export type CourseAnnouncement = {
  id: string;
  course_id: string;
  course_name?: string;
  title: string;
  body: string;
  priority: "normal" | "important";
  status: "draft" | "published" | "archived";
  scheduled_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};
export type AnnouncementInput = {
  course_id: string;
  title: string;
  body: string;
  priority: "normal" | "important";
  scheduled_at?: string | null;
};
export type LearningCalendarEvent = {
  id: string;
  kind: "assignment_due" | "exam_start" | "announcement";
  title: string;
  course_name: string;
  starts_at: string;
  href: string;
};

export async function listAnnouncements(courseId?: string) {
  const { data } = await apiClient.get<PaginatedEnvelope<CourseAnnouncement>>(
    "/learning/announcements",
    { params: { course_id: courseId || undefined, per_page: 100 } },
  );
  return data;
}
export async function createAnnouncement(input: AnnouncementInput) {
  const { data } = await apiClient.post<ApiEnvelope<CourseAnnouncement>>(
    "/learning/announcements",
    input,
  );
  return data.data;
}
export async function updateAnnouncement(id: string, input: AnnouncementInput) {
  const { data } = await apiClient.put<ApiEnvelope<CourseAnnouncement>>(
    `/learning/announcements/${id}`,
    input,
  );
  return data.data;
}
export async function publishAnnouncement(id: string) {
  await apiClient.post(`/learning/announcements/${id}/publish`);
}
export async function getLearningCalendar(from: string, to: string) {
  const { data } = await apiClient.get<ApiEnvelope<LearningCalendarEvent[]>>(
    "/learning/calendar",
    { params: { from, to } },
  );
  return data.data;
}

async function downloadWorkbook(url: string, filename: string) {
  const { data } = await apiClient.get<Blob>(url, { responseType: "blob" });
  const objectUrl = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
export async function downloadLearningTemplate() {
  await downloadWorkbook(
    "/learning/workbooks/template",
    "citra-negara-learning-template.xlsx",
  );
}
export async function downloadLearningExport(courseId: string) {
  await downloadWorkbook(
    `/learning/workbooks/courses/${courseId}/export`,
    "citra-negara-learning-export.xlsx",
  );
}
export async function importLearningWorkbook(courseId: string, file: File) {
  const body = new FormData();
  body.append("file", file);
  const { data } = await apiClient.post<
    ApiEnvelope<{ materials: number; assignments: number; quizzes: number }>
  >(`/learning/workbooks/courses/${courseId}/import`, body);
  return data.data;
}
