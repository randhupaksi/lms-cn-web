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
import { getApiErrorMessage } from "@/lib/api-error";
import { useClassGroups, useClassMajors } from "@/features/academics/use-academics";
import { StudentClassPlacementFields } from "./student-class-placement-fields";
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
  const { success: notifySuccess, error: notifyError } = useToast();
  const actorRole = useAuth().user?.role;
  const availableRoles = createRolesFor(actorRole);
  const canManageClassAssignment = actorRole === "admin" || actorRole === "superadmin";
  const classGroups = useClassGroups(canManageClassAssignment);
  const majors = useClassMajors(canManageClassAssignment);
  const [form, setForm] = useState({
    identifier: "",
    nis: "",
    nisn: "",
    full_name: "",
    role: (actorRole === "admin" ? "teacher" : "admin") as CreateUserRole,
    temporary_password: "",
    class_group_id: "",
    major_id: "",
  });
  const description =
    actorRole === "superadmin"
      ? "Buat Guru, Siswa, Kurikulum, Kepala Sekolah, atau Admin. Password sementara wajib diganti saat login pertama."
      : "Buat Guru, Siswa, Kurikulum, atau Admin. Password sementara wajib diganti saat login pertama.";
  const classGroupError = axios.isAxiosError<ApiErrorPayload>(mutation.error)
    ? mutation.error.response?.data?.errors?.class_group_id?.[0]
    : undefined;
  const majorError = axios.isAxiosError<ApiErrorPayload>(mutation.error)
    ? mutation.error.response?.data?.errors?.major_id?.[0]
    : undefined;
  function submit(e: FormEvent) {
    e.preventDefault();
    const { class_group_id, major_id, identifier, nis, nisn, ...user } = form;
    mutation.mutate({
      ...user,
      ...(form.role === "student" ? { nis, nisn } : { identifier }),
      ...(canManageClassAssignment && form.role === "student" && class_group_id
        ? { class_group_id, ...(major_id ? { major_id } : {}) }
        : {}),
    }, {
      onSuccess: () => {
        notifySuccess("Akun sekolah berhasil dibuat.");
        onCreated();
      },
      onError: (error) => notifyError(getApiErrorMessage(error, `Akun ${form.full_name.trim() || createRoleLabels[form.role]} belum dapat dibuat. Periksa identitas dan penempatan kelas jika akun ini siswa.`)),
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
        {form.role === "student" ? (
          <>
            <label className="field-label">
              NIS
              <input className="field-input" value={form.nis} maxLength={10} placeholder="Maksimal 10 karakter" required onChange={(e) => setForm({ ...form, nis: e.target.value })} />
            </label>
            <label className="field-label">
              NISN
              <input className="field-input" value={form.nisn} maxLength={10} placeholder="Maksimal 10 karakter" required onChange={(e) => setForm({ ...form, nisn: e.target.value })} />
            </label>
          </>
        ) : (
          <label className="field-label">
            {form.role === "teacher" || form.role === "curriculum" ? "NIP atau username" : "Username"}
            <input
              className="field-input"
              value={form.identifier}
              placeholder={form.role === "teacher" || form.role === "curriculum" ? "Masukkan NIP guru" : "Masukkan username akun"}
              minLength={3}
              maxLength={64}
              required
              onChange={(e) => setForm({ ...form, identifier: e.target.value })}
            />
          </label>
        )}
        <label className="field-label">
          Peran
          <RadixSelectField
            placeholder="Pilih peran untuk akun ini"
            value={form.role}
            onValueChange={(value) =>
              setForm((current) => ({
                ...current,
                role: value as typeof current.role,
                identifier: value === "student" ? "" : current.identifier,
                nis: value === "student" ? current.nis : "",
                nisn: value === "student" ? current.nisn : "",
                class_group_id: value === "student" ? current.class_group_id : "",
                major_id: value === "student" ? current.major_id : "",
              }))
            }
            options={availableRoles.map((role) => ({
              value: role,
              label: createRoleLabels[role],
            }))}
          />
        </label>
        {canManageClassAssignment && form.role === "student" ? (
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
  const { success: notifySuccess, error: notifyError } = useToast();
  const [name, setName] = useState(user.full_name);
  const [identifier, setIdentifier] = useState(user.identifier);
  const [nis, setNis] = useState(user.nis ?? "");
  const [nisn, setNisn] = useState(user.nisn ?? "");
  const [classGroupID, setClassGroupID] = useState(user.assigned_class_group_id ?? "");
  const [majorID, setMajorID] = useState("");
  const actorRole = useAuth().user?.role;
  const canManageClassAssignment = actorRole === "admin" || actorRole === "superadmin";
  const classGroups = useClassGroups(canManageClassAssignment);
  const majors = useClassMajors(canManageClassAssignment);
  const selectedClassGroup = (classGroups.data ?? []).find(
    (classGroup) => classGroup.id === classGroupID,
  );
  const currentMajorID = majorID || selectedClassGroup?.major_id || "";
  const update = useUpdateManagedUser();
  const sessions = useUserSessions(user.id, showSessions);
  const classGroupError = axios.isAxiosError<ApiErrorPayload>(update.error)
    ? update.error.response?.data?.errors?.class_group_id?.[0]
    : undefined;
  const majorError = axios.isAxiosError<ApiErrorPayload>(update.error)
    ? update.error.response?.data?.errors?.major_id?.[0]
    : undefined;
  function submit(e: FormEvent) {
    e.preventDefault();
    update.mutate({
      id: user.id,
      full_name: name,
      ...(user.role === "student" ? { nis, nisn } : { identifier }),
      ...(canManageClassAssignment &&
      user.role === "student" &&
      classGroupID !== (user.assigned_class_group_id ?? "")
        ? { class_group_id: classGroupID, ...(currentMajorID ? { major_id: currentMajorID } : {}) }
        : {}),
    }, {
      onSuccess: () => notifySuccess(`Data ${labels[user.role].toLocaleLowerCase()} ${name.trim()} berhasil diperbarui.`),
      onError: (error) => notifyError(getApiErrorMessage(error, `Data akun ${name.trim() || user.full_name} belum dapat diperbarui. Periksa nama, identitas, dan penempatan kelas siswa.`)),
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
        {user.role === "student" ? (
          <>
            <label className="field-label">
              NIS
              <input className="field-input" value={nis} onChange={(e) => setNis(e.target.value)} maxLength={10} required />
            </label>
            <label className="field-label">
              NISN
              <input className="field-input" value={nisn} onChange={(e) => setNisn(e.target.value)} maxLength={10} required />
            </label>
          </>
        ) : (
          <label className="field-label">
            NIP atau username
            <input
              className="field-input"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Masukkan NIP atau username"
              minLength={3}
              maxLength={64}
              required
            />
          </label>
        )}
        {canManageClassAssignment && user.role === "student" ? (
          <StudentClassPlacementFields
            majorId={currentMajorID}
            classGroupId={classGroupID}
            majors={majors.data ?? []}
            classGroups={classGroups.data ?? []}
            onMajorChange={setMajorID}
            onClassGroupChange={setClassGroupID}
            majorLoading={majors.isLoading}
            majorLoadError={majors.isError}
            classGroupsLoading={classGroups.isLoading}
            classGroupsLoadError={classGroups.isError}
            onRetryMajors={() => void majors.refetch()}
            onRetryClassGroups={() => void classGroups.refetch()}
            majorFieldError={majorError}
            classGroupFieldError={classGroupError}
            preserveCurrentInactiveMajor
            disabled={update.isPending}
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
