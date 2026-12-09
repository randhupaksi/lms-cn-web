import { apiClient } from "@/services/api/client";
import type { ApiEnvelope, PaginatedEnvelope } from "@/types/api";
import type { User } from "@/types/api";
import type { AcademicYear, ClassGroup, Course, Subject } from "@/types/lms";

export async function listAcademicYears() {
  const { data } =
    await apiClient.get<ApiEnvelope<AcademicYear[]>>("/academic-years");
  return data.data;
}
export async function createAcademicYear(input: {
  name: string;
  starts_on: string;
  ends_on: string;
  status: string;
}) {
  const { data } = await apiClient.post<ApiEnvelope<AcademicYear>>(
    "/academic-years",
    input,
  );
  return data.data;
}
export async function updateAcademicYear(id: string, input: {
  name: string; starts_on: string; ends_on: string; status: AcademicYear["status"];
}) {
  const { data } = await apiClient.put<ApiEnvelope<AcademicYear>>(`/academic-years/${id}`, input);
  return data.data;
}
export async function deleteAcademicYear(id: string) {
  await apiClient.delete(`/academic-years/${id}`);
}
export async function listClassGroups(academicYearId?: string) {
  const { data } = await apiClient.get<ApiEnvelope<ClassGroup[]>>(
    "/class-groups",
    { params: { academic_year_id: academicYearId } },
  );
  return data.data;
}
export async function createClassGroup(input: {
  academic_year_id: string;
  name: string;
  grade_level: number;
}) {
  const { data } = await apiClient.post<ApiEnvelope<ClassGroup>>(
    "/class-groups",
    input,
  );
  return data.data;
}
export async function updateClassGroup(id: string, input: { name: string; grade_level: number }) {
  const { data } = await apiClient.put<ApiEnvelope<ClassGroup>>(`/class-groups/${id}`, input);
  return data.data;
}
export async function deleteClassGroup(id: string) {
  await apiClient.delete(`/class-groups/${id}`);
}
export async function listSubjects() {
  const { data } = await apiClient.get<ApiEnvelope<Subject[]>>("/subjects");
  return data.data;
}
export async function createSubject(input: { code: string; name: string }) {
  const { data } = await apiClient.post<ApiEnvelope<Subject>>(
    "/subjects",
    input,
  );
  return data.data;
}
export async function updateSubject(id: string, input: { code: string; name: string }) {
  const { data } = await apiClient.put<ApiEnvelope<Subject>>(`/subjects/${id}`, input);
  return data.data;
}
export async function deleteSubject(id: string) {
  await apiClient.delete(`/subjects/${id}`);
}
export type CourseListFilter = { page?: number; per_page?: number; search?: string };
export async function listCourses(filter: CourseListFilter = {}) {
  const { data } = await apiClient.get<PaginatedEnvelope<Course>>("/courses", {
    params: filter,
  });
  return data;
}
export async function createCourse(input: {
  academic_year_id: string;
  class_group_id: string;
  subject_id: string;
  name: string;
}) {
  const { data } = await apiClient.post<ApiEnvelope<Course>>("/courses", input);
  return data.data;
}
export async function updateCourse(id: string, input: { name: string; status: Course["status"] }) {
  const { data } = await apiClient.put<ApiEnvelope<Course>>(`/courses/${id}`, input);
  return data.data;
}
export async function deleteCourse(id: string) {
  await apiClient.delete(`/courses/${id}`);
}
export async function assignTeachers(courseId: string, userIds: string[]) {
  await apiClient.put(`/courses/${courseId}/teachers`, { user_ids: userIds });
}
export async function assignStudents(courseId: string, userIds: string[]) {
  await apiClient.put(`/courses/${courseId}/students`, { user_ids: userIds });
}

export async function getCourseMembers(courseId: string) {
  const { data } = await apiClient.get<
    ApiEnvelope<{ teachers: User[]; students: User[] }>
  >(`/courses/${courseId}/members`);
  return data.data;
}
