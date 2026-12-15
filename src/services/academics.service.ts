import { apiClient } from "@/services/api/client";
import type { ApiEnvelope, PaginatedEnvelope } from "@/types/api";
import type {
  AcademicYear,
  ClassMajor,
  ClassGroup,
  ClassGroupFormOptions,
  ClassGroupOverview,
  Course,
  CourseMembers,
  Subject,
  TeacherHomeroomClass,
} from "@/types/lms";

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
export async function listClassMajors() {
  const { data } = await apiClient.get<ApiEnvelope<ClassMajor[]>>("/class-majors");
  return data.data;
}
export async function createClassMajor(input: { code: string; name: string }) {
  const { data } = await apiClient.post<ApiEnvelope<ClassMajor>>("/class-majors", input);
  return data.data;
}
export async function updateClassMajor(id: string, input: { code: string; name: string; is_active?: boolean }) {
  const { data } = await apiClient.put<ApiEnvelope<ClassMajor>>(`/class-majors/${id}`, input);
  return data.data;
}
export async function deleteClassMajor(id: string) {
  await apiClient.delete(`/class-majors/${id}`);
}
export async function listClassGroups(academicYearId?: string) {
  const { data } = await apiClient.get<ApiEnvelope<ClassGroup[]>>(
    "/class-groups",
    { params: { academic_year_id: academicYearId } },
  );
  return data.data;
}
export async function listClassGroupFormOptions(academicYearId?: string) {
  const { data } = await apiClient.get<ApiEnvelope<ClassGroupFormOptions>>(
    "/class-groups/form-options",
    { params: { academic_year_id: academicYearId } },
  );
  return data.data;
}
export async function createClassGroup(input: {
  academic_year_id: string;
  grade_level: number;
  major_id: string;
  class_number: number;
}) {
  const { data } = await apiClient.post<ApiEnvelope<ClassGroup>>(
    "/class-groups",
    input,
  );
  return data.data;
}
export async function updateClassGroup(id: string, input: { grade_level: number; major_id: string; class_number: number }) {
  const { data } = await apiClient.put<ApiEnvelope<ClassGroup>>(`/class-groups/${id}`, input);
  return data.data;
}
export async function deleteClassGroup(id: string) {
  await apiClient.delete(`/class-groups/${id}`);
}
export async function getClassGroupOverview(id: string) {
  const { data } = await apiClient.get<ApiEnvelope<ClassGroupOverview>>(
    `/class-groups/${id}/overview`,
  );
  return data.data;
}
export async function assignClassGroupHomeroom(
  classGroupId: string,
  teacherId: string,
) {
  const { data } = await apiClient.put<ApiEnvelope<unknown>>(
    `/class-groups/${classGroupId}/homeroom`,
    { teacher_id: teacherId },
  );
  return data.data;
}
export async function removeClassGroupHomeroom(classGroupId: string) {
  await apiClient.delete(`/class-groups/${classGroupId}/homeroom`);
}
export async function listTeacherHomeroomClasses() {
  const { data } = await apiClient.get<ApiEnvelope<{ classes: TeacherHomeroomClass[] }>>(
    "/teacher/homeroom",
  );
  return data.data.classes;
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
export async function updateSubject(id: string, input: { code: string; name: string; is_active?: boolean }) {
  const { data } = await apiClient.put<ApiEnvelope<Subject>>(`/subjects/${id}`, input);
  return data.data;
}
export async function deleteSubject(id: string) {
  await apiClient.delete(`/subjects/${id}`);
}
export type CourseListFilter = {
  page?: number;
  per_page?: number;
  search?: string;
  academic_year_id?: string;
  class_group_id?: string;
  status?: "active" | "archived";
};
export async function listCourses(filter: CourseListFilter = {}) {
  const { data } = await apiClient.get<PaginatedEnvelope<Course>>("/courses", {
    params: filter,
  });
  return data;
}
export async function createCourse(input: {
  class_group_id: string;
  subject_id: string;
}) {
  const { data } = await apiClient.post<ApiEnvelope<Course>>("/courses", input);
  return data.data;
}
export async function updateCourse(id: string, input: { status: Course["status"] }) {
  const { data } = await apiClient.put<ApiEnvelope<Course>>(`/courses/${id}`, input);
  return data.data;
}
export async function deleteCourse(id: string) {
  await apiClient.delete(`/courses/${id}`);
}
export async function assignTeachers(courseId: string, userIds: string[]) {
  await apiClient.put(`/courses/${courseId}/teachers`, { user_ids: userIds });
}
export type CourseMemberDelta = {
  expected_user_ids: string[];
  add_user_ids: string[];
  remove_user_ids: string[];
};

export async function updateCourseTeachers(courseId: string, delta: CourseMemberDelta) {
  await apiClient.patch(`/courses/${courseId}/teachers`, delta);
}

export async function getCourseMembers(courseId: string) {
  const { data } = await apiClient.get<
    ApiEnvelope<CourseMembers>
  >(`/courses/${courseId}/members`);
  return data.data;
}
