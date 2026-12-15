import { apiClient } from "@/services/api/client";
import type {
  ApiEnvelope,
  PaginatedEnvelope,
  User,
  UserRole,
  UserStatus,
} from "@/types/api";

export type CreateUserInput = {
  identifier?: string;
  nis?: string;
  nisn?: string;
  full_name: string;
  role: Exclude<UserRole, "superadmin">;
  temporary_password: string;
  class_group_id?: string;
  major_id?: string;
};
export async function listUsers(params?: {
  search?: string;
  role?: string;
  class_group_id?: string;
  include_class_groups?: boolean;
  scope?: "managed";
  page?: number;
  per_page?: number;
}) {
  const { data } = await apiClient.get<PaginatedEnvelope<User>>("/users", {
    params,
  });
  return data;
}
export async function createUser(input: CreateUserInput) {
  const { data } = await apiClient.post<ApiEnvelope<User>>("/users", input);
  return data.data;
}
export async function updateUser(
  id: string,
  input: Partial<{
    identifier: string;
    nis: string;
    nisn: string;
    full_name: string;
    role: Extract<UserRole, "teacher" | "student" | "admin" | "curriculum" | "principal">;
    new_password: string;
    status: UserStatus;
    class_group_id: string;
    major_id: string;
  }>,
) {
  const { data } = await apiClient.patch<ApiEnvelope<User>>(
    `/users/${id}`,
    input,
  );
  return data.data;
}
export async function deleteUser(id: string) {
  await apiClient.delete(`/users/${id}`);
}
export async function resetCredential(id: string, temporaryPassword: string) {
  await apiClient.post(`/users/${id}/reset-credential`, {
    temporary_password: temporaryPassword,
  });
}

export type UserSession = {id:string;created_at:string;last_used_at:string;expires_at:string};
export async function changeUserRole(input:{id:string;role:UserRole;reason:string;current_password:string;nis?:string;nisn?:string}){const {id,...body}=input;await apiClient.patch(`/users/${id}/role`,body);}
export async function listUserSessions(id:string){const {data}=await apiClient.get<ApiEnvelope<UserSession[]>>(`/users/${id}/sessions`);return data.data;}
export async function revokeUserSessions(id:string){await apiClient.post(`/users/${id}/revoke-sessions`);}
