"use client";

import { useState, type FormEvent } from "react";
import { UserRoundPlus } from "lucide-react";
import { useCreateUser } from "@/features/users/use-users";
import axios from "axios";
import type { ApiErrorPayload, UserRole } from "@/types/api";
import { RadixSelectField } from "@/components/ui/radix-select";
import { AsyncFeedback } from "@/components/async-feedback";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { useToast } from "@/providers/toast-provider";
import { getApiErrorMessage } from "@/lib/api-error";
import { useAuth } from "@/providers/auth-provider";
import { useClassGroups, useClassMajors } from "@/features/academics/use-academics";
import { StudentClassPlacementFields } from "./student-class-placement-fields";

type CreateRole = Extract<UserRole, "teacher" | "student" | "admin" | "curriculum" | "principal">;
const initialForm = {
  identifier: "",
  nis: "",
  nisn: "",
  full_name: "",
  role: "student" as CreateRole,
  temporary_password: "",
  class_group_id: "",
  major_id: "",
};

export function UserCreateForm({ onClose }: { onClose: () => void }) {
  const create = useCreateUser();
  const { success: notifySuccess, error: notifyError } = useToast();
  const actorRole = useAuth().user?.role;
  const canManageClass = actorRole === "admin" || actorRole === "superadmin";
  const classGroups = useClassGroups(canManageClass);
  const majors = useClassMajors(canManageClass);
  const availableRoles: CreateRole[] =
    actorRole === "admin"
      ? ["student", "teacher", "admin", "curriculum", "principal"]
      : ["student", "teacher"];
  const [form, setForm] = useState(initialForm);
  const description =
    actorRole === "admin"
      ? "Daftarkan akun Guru, Siswa, Admin, Kurikulum, atau Kepala Sekolah. Password sementara wajib diganti saat masuk."
      : "Daftarkan akun Guru atau Siswa dengan password sementara. Pengguna wajib menggantinya saat masuk.";
  const classGroupError =
    axios.isAxiosError<ApiErrorPayload>(create.error)
      ? create.error.response?.data?.errors?.class_group_id?.[0]
      : undefined;
  const majorError =
    axios.isAxiosError<ApiErrorPayload>(create.error)
      ? create.error.response?.data?.errors?.major_id?.[0]
      : undefined;

  function submit(event: FormEvent) {
    event.preventDefault();
    const { class_group_id, major_id, identifier, nis, nisn, ...user } = form;
    create.mutate({
      ...user,
      ...(form.role === "student" ? { nis, nisn } : { identifier }),
      ...(canManageClass && form.role === "student" && class_group_id
        ? { class_group_id, ...(major_id ? { major_id } : {}) }
        : {}),
    }, {
      onSuccess: () => {
        setForm(initialForm);
        onClose();
        notifySuccess("Pengguna berhasil ditambahkan.");
      },
      onError: (error) => notifyError(getApiErrorMessage(error, `Akun ${form.full_name.trim() || "baru"} belum dapat dibuat. Periksa identitas, password sementara, dan pilihan kelas siswa.`)),
    });
  }

  return (
    <FormDialog
      id="user-editor"
      icon={UserRoundPlus}
      title="Tambah pengguna"
      description={description}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            form="user-create-form"
            disabled={create.isPending}
          >
            {create.isPending ? "Menyimpan…" : "Tambah pengguna"}
          </Button>
        </>
      }
    >
      <form
        id="user-create-form"
        className="grid gap-4 md:grid-cols-2"
        onSubmit={submit}
      >
        {form.role === "student" ? (
          <>
            <label className="field-label">
              NIS
              <input
                className="field-input"
                value={form.nis}
                maxLength={10}
                placeholder="Maksimal 10 karakter"
                onChange={(event) => setForm({ ...form, nis: event.target.value })}
                required
              />
            </label>
            <label className="field-label">
              NISN
              <input
                className="field-input"
                value={form.nisn}
                maxLength={10}
                placeholder="Maksimal 10 karakter"
                onChange={(event) => setForm({ ...form, nisn: event.target.value })}
                required
              />
            </label>
          </>
        ) : (
          <label className="field-label">
            NIP atau username
            <input
              className="field-input"
              value={form.identifier}
              placeholder="Masukkan NIP atau username"
              minLength={3}
              maxLength={64}
              onChange={(event) => setForm({ ...form, identifier: event.target.value })}
              required
            />
          </label>
        )}
        <label className="field-label">
          Nama lengkap
          <input
            className="field-input"
            value={form.full_name}
            placeholder="Contoh: Siti Rahmawati"
            onChange={(event) =>
              setForm({ ...form, full_name: event.target.value })
            }
            required
          />
        </label>
        <label className="field-label">
          Peran
          <RadixSelectField
            value={form.role}
            onValueChange={(value) =>
              setForm((current) => ({
                ...current,
                role: value as CreateRole,
                identifier: value === "student" ? "" : current.identifier,
                nis: value === "student" ? current.nis : "",
                nisn: value === "student" ? current.nisn : "",
                class_group_id: value === "student" ? current.class_group_id : "",
                major_id: value === "student" ? current.major_id : "",
              }))
            }
            placeholder="Pilih peran akun"
            options={availableRoles.map((role) => ({
              value: role,
              label:
                role === "student"
                  ? "Siswa"
                  : role === "teacher"
                    ? "Guru"
                    : role === "admin"
                      ? "Admin"
                    : role === "principal"
                      ? "Kepala Sekolah"
                      : "Kurikulum",
            }))}
          />
        </label>
        {canManageClass && form.role === "student" ? (
          <StudentClassPlacementFields
            majorId={form.major_id}
            classGroupId={form.class_group_id}
            majors={majors.data ?? []}
            classGroups={classGroups.data ?? []}
            onMajorChange={(major_id) => setForm((current) => ({ ...current, major_id }))}
            onClassGroupChange={(class_group_id) => setForm((current) => ({ ...current, class_group_id }))}
            majorLoading={majors.isLoading}
            majorLoadError={majors.isError}
            classGroupsLoading={classGroups.isLoading}
            classGroupsLoadError={classGroups.isError}
            onRetryMajors={() => void majors.refetch()}
            onRetryClassGroups={() => void classGroups.refetch()}
            majorFieldError={majorError}
            classGroupFieldError={classGroupError}
          />
        ) : null}
        <label className="field-label">
          Kata sandi sementara
          <input
            className="field-input"
            type="password"
            minLength={8}
            maxLength={72}
            value={form.temporary_password}
            placeholder="Minimal 8 karakter"
            onChange={(event) =>
              setForm({ ...form, temporary_password: event.target.value })
            }
            required
          />
        </label>
      </form>
      <AsyncFeedback
        error={create.error}
        isError={create.isError}
        isSuccess={false}
        errorMessage="Pengguna belum dapat dibuat. Periksa kembali data."
        successMessage=""
      />
    </FormDialog>
  );
}
