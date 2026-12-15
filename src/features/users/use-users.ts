"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserRole } from "@/types/api";
import * as workbookService from "@/services/user-workbooks.service";
import * as service from "@/services/users.service";
export const userKeys = { all: ["users"] as const };
export function useUsers(params?: Parameters<typeof service.listUsers>[0]) {
  return useQuery({
    queryKey: [...userKeys.all, params],
    queryFn: () => service.listUsers(params),
  });
}
export function useCreateUser() {
  return useGovernedUserMutation(service.createUser);
}
export function useToggleUser() {
  return useGovernedUserMutation(
    ({ id, status }: { id: string; status: "active" | "inactive" }) =>
      service.updateUser(id, { status }),
  );
}

export function useUpdateUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      id: string;
      identifier?: string;
      nis?: string;
      nisn?: string;
      full_name?: string;
      role?: Extract<UserRole, "teacher" | "student" | "admin" | "curriculum" | "principal">;
      new_password?: string;
      class_group_id?: string;
      major_id?: string;
    }) => {
      const { id, ...body } = input;
      return service.updateUser(id, body);
    },
    onSuccess: async (_result, input) => {
      const invalidations = [
        client.invalidateQueries({ queryKey: userKeys.all }),
        client.invalidateQueries({ queryKey: ["governance"] }),
      ];
      if (input.class_group_id !== undefined) {
        invalidations.push(client.invalidateQueries({ queryKey: ["class-groups"] }));
      }
      await Promise.all(invalidations);
    },
  });
}

export function useDeleteUser() {
  return useGovernedUserMutation(({ id }: { id: string }) =>
    service.deleteUser(id),
  );
}

export function usePreviewUserWorkbook() {
  return useMutation({
    mutationFn: ({
      scope,
      file,
      academicYearId,
    }: {
      scope: workbookService.UserWorkbookScope;
      file: File;
      academicYearId: string;
    }) => workbookService.previewUsersWorkbook(scope, file, academicYearId),
  });
}

export function useImportUserWorkbook() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      scope,
      file,
      academicYearId,
    }: {
      scope: workbookService.UserWorkbookScope;
      file: File;
      academicYearId: string;
    }) => workbookService.importUsersWorkbook(scope, file, academicYearId),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: userKeys.all }),
        client.invalidateQueries({ queryKey: ["governance"] }),
      ]),
  });
}

export function useResetCredential() {
  return useGovernedUserMutation(
    ({ id, password }: { id: string; password: string }) =>
      service.resetCredential(id, password),
  );
}

export function useUserSessions(id: string, enabled = true) {
  return useQuery({
    queryKey: [...userKeys.all, id, "sessions"],
    queryFn: () => service.listUserSessions(id),
    enabled: Boolean(id) && enabled,
  });
}
function useGovernedUserMutation<T>(
  mutationFn: (input: T) => Promise<unknown>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: userKeys.all }),
        client.invalidateQueries({ queryKey: ["governance"] }),
      ]),
  });
}
export const useChangeUserRole = () =>
  useGovernedUserMutation(service.changeUserRole);
export const useRevokeUserSessions = () =>
  useGovernedUserMutation(service.revokeUserSessions);
export const useUpdateManagedUser = () =>
  useGovernedUserMutation(
    (input: { id: string; identifier?: string; nis?: string; nisn?: string; full_name?: string; class_group_id?: string; major_id?: string }) =>
      service.updateUser(input.id, {
        ...(input.identifier !== undefined ? { identifier: input.identifier } : {}),
        ...(input.nis !== undefined ? { nis: input.nis } : {}),
        ...(input.nisn !== undefined ? { nisn: input.nisn } : {}),
        ...(input.full_name !== undefined ? { full_name: input.full_name } : {}),
        ...(input.class_group_id !== undefined ? { class_group_id: input.class_group_id } : {}),
        ...(input.major_id !== undefined ? { major_id: input.major_id } : {}),
      }),
  );
