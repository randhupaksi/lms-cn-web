"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "@/services/learning.service";

const announcementKey = ["learning-announcements"] as const;
export function useAnnouncements(courseId?: string) {
  return useQuery({
    queryKey: [...announcementKey, courseId ?? "all"],
    queryFn: () => service.listAnnouncements(courseId),
  });
}
export function useCreateAnnouncement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: service.createAnnouncement,
    onSuccess: () => client.invalidateQueries({ queryKey: announcementKey }),
  });
}
export function useUpdateAnnouncement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: service.AnnouncementInput;
    }) => service.updateAnnouncement(id, input),
    onSuccess: () => client.invalidateQueries({ queryKey: announcementKey }),
  });
}
export function usePublishAnnouncement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: service.publishAnnouncement,
    onSuccess: () => client.invalidateQueries({ queryKey: announcementKey }),
  });
}
export function useLearningCalendar(from: string, to: string) {
  return useQuery({
    queryKey: ["learning-calendar", from, to],
    queryFn: () => service.getLearningCalendar(from, to),
    enabled: Boolean(from && to),
  });
}
export function useImportLearningWorkbook() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, file }: { courseId: string; file: File }) =>
      service.importLearningWorkbook(courseId, file),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["materials"] }),
        client.invalidateQueries({ queryKey: ["assignments"] }),
        client.invalidateQueries({ queryKey: ["practice-quizzes"] }),
      ]),
  });
}
