"use client";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { getNextMaterialPage } from "@/features/materials/lib/material-pagination";
import * as service from "@/services/materials.service";

const keys = { all: ["materials"] as const };
export function useMaterials(
  courseId?: string,
  filter: service.MaterialFilter = {},
  enabled = true,
) {
  return useQuery({
    queryKey: [...keys.all, courseId ?? "all", filter],
    queryFn: () => service.listMaterials(courseId, filter),
    enabled,
  });
}

export function useInfiniteMaterials(
  courseId?: string,
  filter: Omit<service.MaterialFilter, "page"> = {},
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: [...keys.all, "teacher-list", courseId ?? "all", filter],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      service.listMaterials(courseId, { ...filter, page: pageParam }),
    getNextPageParam: getNextMaterialPage,
    enabled,
  });
}

export function useSaveMaterial() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id?: string;
      input: service.MaterialInput;
    }) =>
      id ? service.updateMaterial(id, input) : service.createMaterial(input),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.all }),
  });
}
export function usePublishMaterial() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: service.publishMaterial,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.all }),
  });
}
export function useUploadMaterialAttachment() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ materialId, file }: { materialId: string; file: File }) =>
      service.uploadMaterialAttachment(materialId, file),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.all }),
  });
}
export function useDeleteMaterialAttachment() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      materialId,
      attachmentId,
    }: {
      materialId: string;
      attachmentId: string;
    }) => service.deleteMaterialAttachment(materialId, attachmentId),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.all }),
  });
}
export function useCompleteMaterial() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: service.completeMaterial,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.all }),
  });
}
