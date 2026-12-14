import { useState, type FormEvent } from "react";
import { Monitor, UserRoundPlus } from "lucide-react";
import axios from "axios";
import type { ApiErrorPayload, User, UserRole } from "@/types/api";
import { Button } from "@/components/ui/button";
import { RadixSelectField } from "@/components/ui/radix-select";
import { FormDialog } from "@/components/ui/form-dialog";
import { AsyncFeedback } from "@/components/async-feedback";
import { ErrorState } from "@/components/data-state";
import { SessionRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import { useClassGroups } from "@/features/academics/use-academics";
import { ClassGroupPicker } from "./class-group-picker";
import {
  useCreateUser,
  useUpdateManagedUser,
  useUserSessions,
} from "../use-users";
export const labels: Record<UserRole, string> = {
  superadmin: "Superadmin",
  principal: "Kepala Sekolah",
  curriculum: "Guru Kurikulum",
  admin: "Administrator",
  teacher: "Guru",
  student: "Siswa",
};
type CreateUserRole = Exclude<UserRole, "superadmin">;
const createRoleLabels: Record<CreateUserRole, string> = {
  principal: "Kepala Sekolah",
  curriculum: "Kurikulum",
  admin: "Admin",
  teacher: "Guru",
  student: "Siswa",
};
function createRolesFor(actorRole?: UserRole): CreateUserRole[] {
  if (actorRole === "superadmin") {
    return ["principal", "curriculum", "admin", "teacher", "student"];
  }
  if (actorRole === "principal") {
    return ["curriculum", "admin", "teacher", "student"];
  }
  if (actorRole === "admin") return ["teacher", "student", "admin", "curriculum"];
  return [];
}
const when = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
export function Feedback({
  mutation,
  success = "Perubahan berhasil disimpan.",
  showSuccess = true,
}: {
  mutation: { error: unknown; isError: boolean; isSuccess: boolean };
  success?: string;
  showSuccess?: boolean;
}) {
  return (
    <AsyncFeedback
      {...mutation}
      isSuccess={showSuccess && mutation.isSuccess}
      errorMessage="Perubahan belum dapat disimpan."
      successMessage={success}
    />
  );
}

export function CreateManagedUser({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const mutation = useCreateUser();
  const { success: notifySuccess } = useToast();
  const actorRole = useAuth().user?.role;
  const availableRoles = createRolesFor(actorRole);
  const canManageClassAssignment = actorRole === "admin" || actorRole === "superadmin";
  const classGroups = useClassGroups(canManageClassAssignment);
  const [form, setForm] = useState({
    identifier: "",
    full_name: "",
    role: (actorRole === "admin" ? "teacher" : "admin") as CreateUserRole,
    temporary_password: "",
    class_group_id: "",
  });
  const identifierLabel =
    form.role === "student"
      ? "Username siswa"
      : form.role === "teacher" || form.role === "curriculum"
        ? "NIP atau username"
        : "Username";
  const identifierPlaceholder =
    form.role === "student"
      ? "Masukkan username siswa"
      : form.role === "teacher" || form.role === "curriculum"
        ? "Masukkan NIP guru"
        : "Masukkan username akun";
  const description =
    actorRole === "superadmin"
      ? "Buat Guru, Siswa, Kurikulum, Kepala Sekolah, atau Admin. Password sementara wajib diganti saat login pertama."
      : "Buat Guru, Siswa, Kurikulum, atau Admin. Password sementara wajib diganti saat login pertama.";
  const classGroupError = axios.isAxiosError<ApiErrorPayload>(mutation.error)
    ? mutation.error.response?.data?.errors?.class_group_id?.[0]
    : undefined;
  function submit(e: FormEvent) {
    e.preventDefault();
    const { class_group_id, ...user } = form;
    mutation.mutate({
      ...user,
      ...(canManageClassAssignment && form.role === "student" && class_group_id
        ? { class_group_id }
        : {}),
    }, {
      onSuccess: () => {
        notifySuccess("Akun sekolah berhasil dibuat.");
        onCreated();
      },
    });
  }
  return (
    <FormDialog
      id="managed-user-form"
      icon={UserRoundPlus}
      eyebrow="Akun sekolah"
      title="Buat akses baru"
      description={description}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            form="managed-user-fields"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Membuat akun…" : "Buat akun"}
          </Button>
        </>
      }
    >
      <form
        id="managed-user-fields"
        className="governance-form-grid"
        onSubmit={submit}
      >
        <label className="field-label">
          Nama lengkap
          <input
            className="field-input"
            value={form.full_name}
            placeholder="Masukkan nama lengkap pengguna"
            minLength={2}
            maxLength={160}
            required
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
        </label>
        <label className="field-label">
          {identifierLabel}
          <input
            className="field-input"
            value={form.identifier}
            placeholder={identifierPlaceholder}
            minLength={3}
            maxLength={64}
            required
            onChange={(e) => setForm({ ...form, identifier: e.target.value })}
          />
        </label>
        <label className="field-label">
          Peran
          <RadixSelectField
            placeholder="Pilih peran untuk akun ini"
            value={form.role}
            onValueChange={(value) =>
              setForm((current) => ({
                ...current,
                role: value as typeof current.role,
                class_group_id: value === "student" ? current.class_group_id : "",
              }))
            }
            options={availableRoles.map((role) => ({
              value: role,
              label: createRoleLabels[role],
            }))}
          />
        </label>
        {canManageClassAssignment && form.role === "student" ? (
          <div className="min-w-0">
            <ClassGroupPicker
              value={form.class_group_id}
              classGroups={classGroups.data ?? []}
              onChange={(class_group_id) =>
                setForm((current) => ({ ...current, class_group_id }))
              }
              loading={classGroups.isLoading}
              loadError={classGroups.isError}
              onRetry={() => void classGroups.refetch()}
              fieldError={classGroupError}
            />
          </div>
        ) : null}
        <label className="field-label">
          Kata sandi sementara
          <input
            className="field-input"
            type="password"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            minLength={8}
            maxLength={72}
            value={form.temporary_password}
            required
            onChange={(e) =>
              setForm({ ...form, temporary_password: e.target.value })
            }
          />
        </label>
        <div className="governance-form-wide">
          <p className="text-sm text-muted mb-4">
            Pengguna wajib mengganti kata sandi saat masuk. Pemberian peran
            superadmin dilakukan melalui tindakan perubahan peran dengan
            konfirmasi kata sandi Anda.
          </p>
          <Feedback mutation={mutation} showSuccess={false} />
        </div>
      </form>
    </FormDialog>
  );
}
export function UserInspector({
  user,
  showSessions = true,
}: {
  user: User;
  showSessions?: boolean;
}) {
  const [name, setName] = useState(user.full_name);
  const [identifier, setIdentifier] = useState(user.identifier);
  const [classGroupID, setClassGroupID] = useState(user.assigned_class_group_id ?? "");
  const actorRole = useAuth().user?.role;
  const canManageClassAssignment = actorRole === "admin" || actorRole === "superadmin";
  const classGroups = useClassGroups(canManageClassAssignment);
  const update = useUpdateManagedUser();
  const sessions = useUserSessions(user.id, showSessions);
  const classGroupError = axios.isAxiosError<ApiErrorPayload>(update.error)
    ? update.error.response?.data?.errors?.class_group_id?.[0]
    : undefined;
  function submit(e: FormEvent) {
    e.preventDefault();
    update.mutate({
      id: user.id,
      identifier,
      full_name: name,
      ...(canManageClassAssignment &&
      user.role === "student" &&
      classGroupID !== (user.assigned_class_group_id ?? "")
        ? { class_group_id: classGroupID }
        : {}),
    });
  }
  return (
    <aside className="governance-section access-inspector">
      <header className="governance-section-heading">
        <div>
          <p className="eyebrow">Rincian pengguna</p>
          <h2 className="section-title">{user.full_name}</h2>
        </div>
      </header>
      <form className="p-6 space-y-4" onSubmit={submit}>
        <label className="field-label">
          Nama lengkap
          <input
            className="field-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap pengguna"
            minLength={2}
            maxLength={160}
            required
          />
        </label>
        <label className="field-label">
          Identitas masuk
          <input
            className="field-input"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="NIS, NIP, atau username"
            minLength={3}
            maxLength={64}
            required
          />
        </label>
        {canManageClassAssignment && user.role === "student" ? (
          <ClassGroupPicker
            value={classGroupID}
            classGroups={classGroups.data ?? []}
            onChange={setClassGroupID}
            disabled={update.isPending}
            loading={classGroups.isLoading}
            loadError={classGroups.isError}
            onRetry={() => void classGroups.refetch()}
            clearable
            fieldError={classGroupError}
          />
        ) : null}
        <Button type="submit" variant="secondary" disabled={update.isPending}>
          Simpan perubahan
        </Button>
        <Feedback mutation={update} />
      </form>
      {showSessions && (
        <div className="access-sessions">
          <h3>
            <Monitor size={17} aria-hidden="true" />
            Sesi aktif
          </h3>
          {sessions.isLoading && <SessionRowsSkeleton />}
          {sessions.isError && (
            <ErrorState
              label="Sesi belum dapat dimuat."
              onRetry={() => void sessions.refetch()}
            />
          )}{" "}
          {sessions.data?.length === 0 && (
            <p className="text-sm text-muted">Tidak ada sesi aktif.</p>
          )}
          {sessions.data?.map((session, index) => (
            <div className="session-record" key={session.id}>
              <strong>Sesi {index + 1}</strong>
              <p>Dibuat {when(session.created_at)} WIB</p>
              <p>Pembaruan sesi {when(session.last_used_at)} WIB</p>
              <small>Berakhir {when(session.expires_at)} WIB</small>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
