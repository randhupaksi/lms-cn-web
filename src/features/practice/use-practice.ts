"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "@/services/practice.service";

const listKey = ["practice-quizzes"] as const;
export function usePracticeQuizzes(courseId?: string) {
  return useQuery({
    queryKey: [...listKey, courseId ?? "all"],
    queryFn: () => service.listPracticeQuizzes(courseId),
  });
}
export function useCreatePracticeQuiz() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: service.createPracticeQuiz,
    onSuccess: () => client.invalidateQueries({ queryKey: listKey }),
  });
}
export function usePreviewPracticeWorkbook() {
  return useMutation({
    mutationFn: ({ courseId, file }: { courseId: string; file: File }) =>
      service.previewPracticeWorkbook(courseId, file),
  });
}
export function useLoadPracticeQuiz() {
  return useMutation({ mutationFn: service.getPracticeQuiz });
}
export function useUpdatePracticeQuiz() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: service.PracticeQuizInput;
    }) => service.updatePracticeQuiz(id, input),
    onSuccess: () => client.invalidateQueries({ queryKey: listKey }),
  });
}
export function usePublishPracticeQuiz() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: service.publishPracticeQuiz,
    onSuccess: () => client.invalidateQueries({ queryKey: listKey }),
  });
}
export function useStartPracticeAttempt() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: service.startPracticeAttempt,
    onSuccess: () => client.invalidateQueries({ queryKey: listKey }),
  });
}
export function useSubmitPracticeAttempt() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      answers,
    }: {
      id: string;
      answers: { question_id: string; selected_option_id: string }[];
    }) => service.submitPracticeAttempt(id, answers),
    onSuccess: () => client.invalidateQueries({ queryKey: listKey }),
  });
}
