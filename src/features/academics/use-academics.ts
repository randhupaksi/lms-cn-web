"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "@/services/academics.service";
import * as workbookService from "@/services/academic-workbooks.service";
import * as userService from "@/services/users.service";
import type { Course } from "@/types/lms";
export const academicKeys = {
  years: ["academic-years"] as const,
  classMajors: ["class-majors"] as const,
  classes: ["class-groups"] as const,
  classGroupFormOptions: ["class-groups", "form-options"] as const,
  classGroupOverview: (id: string) => ["class-groups", id, "overview"] as const,
  teacherHomeroom: (userId: string) => ["teacher-homeroom", userId] as const,
  subjects: ["subjects"] as const,
  courses: ["courses"] as const,
  members: (courseId: string) => ["courses", courseId, "members"] as const,
};
export function useAcademicData() {
  return {
    years: useQuery({
      queryKey: academicKeys.years,
      queryFn: service.listAcademicYears,
    }),
    majors: useQuery({
      queryKey: academicKeys.classMajors,
      queryFn: service.listClassMajors,
    }),
    classes: useQuery({
      queryKey: academicKeys.classes,
      queryFn: () => service.listClassGroups(),
    }),
    subjects: useQuery({
      queryKey: academicKeys.subjects,
      queryFn: service.listSubjects,
    }),
    courses: useQuery({
      queryKey: [...academicKeys.courses, { page: 1, per_page: 20 }],
      queryFn: () => service.listCourses({ page: 1, per_page: 20 }),
    }),
  };
}
export function useAcademicYears(enabled = true) {
  return useQuery({
    queryKey: academicKeys.years,
    queryFn: service.listAcademicYears,
    enabled,
  });
}
export function useClassMajors(enabled = true) {
  return useQuery({
    queryKey: academicKeys.classMajors,
    queryFn: service.listClassMajors,
    enabled,
  });
}
export function useCourses(params: service.CourseListFilter = {}) {
  return useQuery({
    queryKey: [...academicKeys.courses, params],
    queryFn: () => service.listCourses(params),
  });
}
export function useClassGroups(enabled = true) {
  return useQuery({
    queryKey: academicKeys.classes,
    queryFn: () => service.listClassGroups(),
    enabled,
  });
}
export function useClassGroupFormOptions(academicYearId: string, enabled = true) {
  return useQuery({
    queryKey: [...academicKeys.classGroupFormOptions, academicYearId],
    queryFn: () => service.listClassGroupFormOptions(academicYearId),
    enabled,
  });
}
export function useClassGroupOverview(classGroupId: string) {
  return useQuery({
    queryKey: academicKeys.classGroupOverview(classGroupId),
    queryFn: () => service.getClassGroupOverview(classGroupId),
    enabled: Boolean(classGroupId),
  });
}
export function useTeacherHomeroom(userId: string) {
  return useQuery({
    queryKey: academicKeys.teacherHomeroom(userId),
    queryFn: service.listTeacherHomeroomClasses,
    enabled: Boolean(userId),
  });
}
export function useStudentDirectory(
  params: { search?: string; page?: number; per_page?: number },
  enabled = true,
) {
  return useQuery({
    queryKey: ["users", { role: "student", ...params }],
    queryFn: () => userService.listUsers({ role: "student", ...params }),
    enabled,
  });
}
export function useAllCourses() {
  return useQuery({
    queryKey: [...academicKeys.courses, "all"],
    queryFn: async () => {
      const courses: Course[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const result = await service.listCourses({ page, per_page: 100 });
        courses.push(...result.data);
        totalPages = result.meta.total_pages;
        page += 1;
      } while (page <= totalPages);
      return courses;
    },
  });
}
function useInvalidatingMutation<TInput, TResult = unknown>(
  mutationFn: (input: TInput) => Promise<TResult>,
  key: readonly string[],
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
}
function useInvalidatingMutationFor<TInput, TResult = unknown>(
  mutationFn: (input: TInput) => Promise<TResult>,
  keys: readonly (readonly string[])[],
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
    },
  });
}
export function useCreateAcademicYear() {
  return useInvalidatingMutation(
    service.createAcademicYear,
    academicKeys.years,
  );
}
export function useImportAcademicStructureWorkbook() {
  return useInvalidatingMutationFor(
    workbookService.importAcademicStructureWorkbook,
    [
      academicKeys.classMajors,
      academicKeys.classes,
      academicKeys.classGroupFormOptions,
      academicKeys.subjects,
      academicKeys.courses,
    ],
  );
}
export function useImportCourseWorkbook() {
  return useInvalidatingMutation(
    workbookService.importCourseWorkbook,
    academicKeys.courses,
  );
}
export function useCreateClassGroup() {
	return useInvalidatingMutationFor(
		service.createClassGroup,
		[academicKeys.classes, academicKeys.classGroupFormOptions],
	);
}
export function useCreateClassMajor() {
  return useInvalidatingMutationFor(service.createClassMajor, [
    academicKeys.classMajors,
    academicKeys.classGroupFormOptions,
  ]);
}
export function useUpdateClassMajor() {
  return useInvalidatingMutationFor<{ id: string; input: Parameters<typeof service.updateClassMajor>[1] }>(
    ({ id, input }) => service.updateClassMajor(id, input),
    [academicKeys.classMajors, academicKeys.classes, academicKeys.classGroupFormOptions, academicKeys.courses],
  );
}
export function useDeleteClassMajor() {
  return useInvalidatingMutationFor<string>(service.deleteClassMajor, [
    academicKeys.classMajors,
    academicKeys.classGroupFormOptions,
  ]);
}
export function useCreateSubject() {
  return useInvalidatingMutation(service.createSubject, academicKeys.subjects);
}
export function useCreateCourse() {
  return useInvalidatingMutationFor(service.createCourse, [academicKeys.courses, ["class-groups"]]);
}

export function useUpdateAcademicYear() {
  return useInvalidatingMutationFor<{ id: string; input: Parameters<typeof service.updateAcademicYear>[1] }>(
    ({ id, input }) => service.updateAcademicYear(id, input),
    [academicKeys.years, academicKeys.courses],
  );
}
export function useDeleteAcademicYear() {
  return useInvalidatingMutationFor<string>(service.deleteAcademicYear, [academicKeys.years, academicKeys.courses]);
}
export function useUpdateClassGroup() {
  return useInvalidatingMutationFor<{ id: string; input: Parameters<typeof service.updateClassGroup>[1] }>(
    ({ id, input }) => service.updateClassGroup(id, input),
		[academicKeys.classes, academicKeys.classGroupFormOptions, academicKeys.courses],
  );
}
export function useDeleteClassGroup() {
	return useInvalidatingMutationFor<string>(service.deleteClassGroup, [academicKeys.classes, academicKeys.classGroupFormOptions, academicKeys.courses]);
}
export function useUpdateSubject() {
  return useInvalidatingMutationFor<{ id: string; input: Parameters<typeof service.updateSubject>[1] }>(
    ({ id, input }) => service.updateSubject(id, input),
    [academicKeys.subjects, academicKeys.courses],
  );
}
export function useDeleteSubject() {
  return useInvalidatingMutationFor<string>(service.deleteSubject, [academicKeys.subjects, academicKeys.courses]);
}
export function useUpdateCourse() {
  return useInvalidatingMutationFor<{ id: string; input: Parameters<typeof service.updateCourse>[1] }>(
    ({ id, input }) => service.updateCourse(id, input),
    [academicKeys.courses, ["class-groups"]],
  );
}
export function useDeleteCourse() {
  return useInvalidatingMutationFor<string>(service.deleteCourse, [academicKeys.courses, ["class-groups"]]);
}

export function useCourseMembers(courseId: string) {
  return useQuery({
    queryKey: academicKeys.members(courseId),
    queryFn: () => service.getCourseMembers(courseId),
    enabled: Boolean(courseId),
  });
}

export function useUpdateCourseMembers(courseId: string) {
  const client = useQueryClient();
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: academicKeys.members(courseId) }),
    client.invalidateQueries({ queryKey: ["class-groups"] }),
  ]);
  return {
    teachers: useMutation({
      mutationFn: (delta: service.CourseMemberDelta) => service.updateCourseTeachers(courseId, delta),
      onSuccess: refresh,
    }),
  };
}

function useHomeroomMutation<T>(
  mutationFn: (input: T) => Promise<unknown>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["class-groups"] }),
        client.invalidateQueries({ queryKey: ["teacher-homeroom"] }),
      ]);
    },
  });
}

export function useAssignClassGroupHomeroom() {
  return useHomeroomMutation(
    ({ classGroupId, teacherId }: { classGroupId: string; teacherId: string }) =>
      service.assignClassGroupHomeroom(classGroupId, teacherId),
  );
}

export function useRemoveClassGroupHomeroom() {
  return useHomeroomMutation((classGroupId: string) =>
    service.removeClassGroupHomeroom(classGroupId),
  );
}
