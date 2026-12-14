"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "@/services/schedules.service";

export const scheduleKeys = {
  courses: ["teaching-schedule-courses"] as const,
  plans: ["teaching-schedule-plans"] as const,
  courseTeachers: (courseId: string) => ["teaching-schedule-course-teachers", courseId] as const,
  overrides: ["teaching-schedule-overrides"] as const,
  holidays: ["school-holidays"] as const,
  teacher: (from: string, to: string) => ["teacher-teaching-schedule", from, to] as const,
  overrideHistory: (id: string) => ["teaching-schedule-overrides", id, "history"] as const,
};

export function useSchedulePlans() { return useQuery({ queryKey: scheduleKeys.plans, queryFn: service.listSchedulePlans }); }
export function useScheduleCourses() { return useQuery({ queryKey: scheduleKeys.courses, queryFn: service.listScheduleCourses }); }
export function useScheduleCourseTeachers(courseId: string) {
  return useQuery({
    queryKey: scheduleKeys.courseTeachers(courseId),
    queryFn: () => service.listScheduleCourseTeachers(courseId),
    enabled: Boolean(courseId),
  });
}
export function useScheduleOverrides() { return useQuery({ queryKey: scheduleKeys.overrides, queryFn: service.listScheduleOverrides }); }
export function useSchoolHolidays() { return useQuery({ queryKey: scheduleKeys.holidays, queryFn: service.listSchoolHolidays }); }
export function useTeacherSchedule(from: string, to: string) { return useQuery({ queryKey: scheduleKeys.teacher(from, to), queryFn: () => service.listTeacherSchedule(from, to), enabled: Boolean(from && to) }); }
export function useScheduleOverrideHistory(id: string) {
  return useQuery({ queryKey: scheduleKeys.overrideHistory(id), queryFn: () => service.listScheduleOverrideHistory(id), enabled: Boolean(id) });
}

function useScheduleMutation<TInput, TResult = unknown>(mutationFn: (input: TInput) => Promise<TResult>, keys: readonly (readonly string[])[]) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: async () => Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey }))) });
}
const teacherKey = ["teacher-teaching-schedule"] as const;
export function useCreateSchedulePlan() { return useScheduleMutation(service.createSchedulePlan, [scheduleKeys.plans, teacherKey]); }
export function useUpdateSchedulePlan() { return useScheduleMutation(({ id, input }: { id: string; input: Parameters<typeof service.updateSchedulePlan>[1] }) => service.updateSchedulePlan(id, input), [scheduleKeys.plans, teacherKey]); }
export function useSetSchedulePlanActive() { return useScheduleMutation(({ id, is_active }: { id: string; is_active: boolean }) => service.setSchedulePlanActive(id, is_active), [scheduleKeys.plans, teacherKey]); }
export function useCreateScheduleOverride() { return useScheduleMutation(service.createScheduleOverride, [scheduleKeys.plans, scheduleKeys.overrides, teacherKey]); }
export function useSetScheduleOverrideStatus() { return useScheduleMutation(({ id, status }: { id: string; status: "active" | "cancelled" }) => service.setScheduleOverrideStatus(id, status), [scheduleKeys.overrides, teacherKey]); }
export function useCreateSchoolHoliday() { return useScheduleMutation(service.createSchoolHoliday, [scheduleKeys.holidays, teacherKey]); }
export function useSetSchoolHolidayActive() { return useScheduleMutation(({ id, is_active }: { id: string; is_active: boolean }) => service.setSchoolHolidayActive(id, is_active), [scheduleKeys.holidays, teacherKey]); }
