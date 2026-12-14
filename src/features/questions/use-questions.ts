"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "@/services/questions.service";
export const questionKeys = {
  byCourse: (courseId: string) => ["questions", courseId] as const,
  filtered: (courseId: string | undefined, filter: service.QuestionFilter) =>
    ["questions", courseId ?? "all", filter] as const,
};
export function useQuestions(
  courseId: string | undefined,
  filter: service.QuestionFilter = {},
  enabled = true,
) {
  return useQuery({
    queryKey: questionKeys.filtered(courseId, filter),
    queryFn: () => service.listQuestions(courseId, filter),
    enabled,
  });
}
export function useSaveQuestion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id?: string;
      input: service.QuestionInput;
    }) =>
      id ? service.updateQuestion(id, input) : service.createQuestion(input),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["questions"] }),
  });
}
export function useArchiveQuestion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: service.archiveQuestion,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["questions"] }),
  });
}

export function usePreviewQuestionWorkbook() {
  return useMutation({
    mutationFn: ({ courseId, file }: { courseId: string; file: File }) =>
      service.previewQuestionWorkbook(courseId, file),
  });
}

export function useImportQuestionWorkbook() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, file, idempotencyKey }: {
      courseId: string;
      file: File;
      idempotencyKey: string;
    }) => service.importQuestionWorkbook(courseId, file, idempotencyKey),
    onSuccess: () => client.invalidateQueries({ queryKey: ["questions"] }),
  });
}
