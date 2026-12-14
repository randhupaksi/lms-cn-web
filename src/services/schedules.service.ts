import { apiClient } from "@/services/api/client";
import type { ApiEnvelope } from "@/types/api";
import type {
  Course,
  ScheduleOverride,
  ScheduleOverrideEvent,
  SchedulePlan,
  SchoolHoliday,
  TeacherScheduleOccurrence,
} from "@/types/lms";

export type SchedulePlanInput = {
  course_id: string;
  teacher_id: string;
  effective_from: string;
  effective_until?: string;
  slots: Array<{ weekday: number; starts_at: string; ends_at: string }>;
};
export type ScheduleOverrideInput = {
  slot_id: string;
  original_date: string;
  override_type: ScheduleOverride["override_type"];
  replacement_date?: string;
  replacement_starts_at?: string;
  replacement_ends_at?: string;
  substitute_teacher_id?: string;
  reason: string;
};

export async function listSchedulePlans() {
  const { data } = await apiClient.get<ApiEnvelope<SchedulePlan[]>>("/schedules/plans");
  return data.data;
}
export async function listScheduleCourses() {
  const { data } = await apiClient.get<ApiEnvelope<Course[]>>("/schedules/courses");
  return data.data;
}
export async function listScheduleCourseTeachers(courseId: string) {
  const { data } = await apiClient.get<ApiEnvelope<SchedulePlan["teacher"][]>>(
    `/schedules/courses/${courseId}/teachers`,
  );
  return data.data;
}
export async function createSchedulePlan(input: SchedulePlanInput) {
  const { data } = await apiClient.post<ApiEnvelope<SchedulePlan>>("/schedules/plans", input);
  return data.data;
}
export async function updateSchedulePlan(id: string, input: SchedulePlanInput) {
  const { data } = await apiClient.put<ApiEnvelope<SchedulePlan>>(`/schedules/plans/${id}`, input);
  return data.data;
}
export async function setSchedulePlanActive(id: string, is_active: boolean) {
  await apiClient.patch(`/schedules/plans/${id}/status`, { is_active });
}
export async function listScheduleOverrides() {
  const { data } = await apiClient.get<ApiEnvelope<ScheduleOverride[]>>("/schedules/overrides");
  return data.data;
}
export async function createScheduleOverride(input: ScheduleOverrideInput) {
  const { data } = await apiClient.post<ApiEnvelope<ScheduleOverride>>("/schedules/overrides", input);
  return data.data;
}
export async function setScheduleOverrideStatus(id: string, status: ScheduleOverride["status"]) {
  await apiClient.patch(`/schedules/overrides/${id}/status`, { status });
}
export async function listScheduleOverrideHistory(id: string) {
  const { data } = await apiClient.get<ApiEnvelope<ScheduleOverrideEvent[]>>(`/schedules/overrides/${id}/history`);
  return data.data;
}
export async function listSchoolHolidays() {
  const { data } = await apiClient.get<ApiEnvelope<SchoolHoliday[]>>("/schedules/holidays");
  return data.data;
}
export async function createSchoolHoliday(input: { name: string; starts_on: string; ends_on: string }) {
  const { data } = await apiClient.post<ApiEnvelope<SchoolHoliday>>("/schedules/holidays", input);
  return data.data;
}
export async function setSchoolHolidayActive(id: string, is_active: boolean) {
  await apiClient.patch(`/schedules/holidays/${id}/status`, { is_active });
}
export async function listTeacherSchedule(from: string, to: string) {
  const { data } = await apiClient.get<ApiEnvelope<TeacherScheduleOccurrence[]>>("/teacher/schedule", { params: { from, to } });
  return data.data;
}
