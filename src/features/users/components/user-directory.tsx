"use client";
import { ActionButton } from "@/components/ui/action-button";
import { ArrowRightLeft, Pencil, Trash2, UserRoundMinus, UserRoundCheck } from "lucide-react";

import { useState, type FormEvent } from "react";
import axios from "axios";
import Link from "next/link";
import type { Route } from "next";
import type { ApiErrorPayload, User, UserRole } from "@/types/api";
import type { ClassGroup } from "@/types/lms";
import {
  useDeleteUser,
  useToggleUser,
  useUpdateUser,
  useUsers,
} from "@/features/users/use-users";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { AsyncFeedback } from "@/components/async-feedback";
import { getApiErrorMessage } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { RadixSelectField } from "@/components/ui/radix-select";
import { useToast } from "@/providers/toast-provider";
import { useAuth } from "@/providers/auth-provider";
import { useClassGroups, useClassMajors } from "@/features/academics/use-academics";
import { StudentClassPlacementFields } from "./student-class-placement-fields";

type EditableRole = Extract<
  UserRole,
  "teacher" | "student" | "admin" | "curriculum" | "principal"
>;
type EditableField = "full_name" | "identifier" | "nis" | "nisn" | "role" | "new_password" | "class_group_id" | "major_id";
type FieldErrors = Partial<Record<EditableField, string>>;
type EditForm = {
  full_name: string;
  identifier: string;
  nis: string;
  nisn: string;
  role: EditableRole;
  new_password: string;
  class_group_id: string;
  major_id: string;
};

const emptyEditForm: EditForm = {
  full_name: "",
  identifier: "",
  nis: "",
  nisn: "",
  role: "student",
  new_password: "",
  class_group_id: "",
  major_id: "",
};

function getUserFieldErrors(error: unknown): FieldErrors {
  if (!axios.isAxiosError<ApiErrorPayload>(error)) return {};
  const payload = error.response?.data;
  const fields: EditableField[] = [
    "full_name",
    "identifier",
    "nis",
    "nisn",
    "role",
    "new_password",
    "class_group_id",
    "major_id",
  ];
  const result: FieldErrors = {};
  for (const field of fields) {
    const message = payload?.errors?.[field]?.[0];
    if (message) result[field] = message;
  }
  if (payload?.code === "IDENTIFIER_EXISTS" && !result.identifier) {
    result.identifier = "Username ini sudah digunakan.";
  }
  if (payload?.code === "NIS_EXISTS" && !result.nis) result.nis = "NIS sudah digunakan oleh siswa lain.";
  if (payload?.code === "NISN_EXISTS" && !result.nisn) result.nisn = "NISN sudah digunakan oleh siswa lain.";
  if (payload?.code === "ACADEMIC_ROLE_LOCKED" && !result.role) {
    result.role = "Role tidak dapat diubah karena akun masih memiliki relasi atau riwayat akademik.";
  }
  if (payload?.code === "CLASS_ASSIGNMENT_ROLE_CONFLICT" && !result.class_group_id) {
    result.class_group_id = "Lepaskan penetapan kelas siswa sebelum mengubah peran akun.";
  }
  return result;
}

const teacherStudentRoles: EditableRole[] = ["teacher", "student"];
const adminDirectoryRoles: EditableRole[] = [
  "teacher",
  "student",
  "admin",
  "curriculum",
  "principal",
];
const roleLabels: Record<EditableRole, string> = {
  teacher: "Guru",
  student: "Siswa",
  admin: "Admin",
  curriculum: "Kurikulum",
  principal: "Kepala Sekolah",
};

function editableRolesFor(actorRole?: UserRole): EditableRole[] {
  return actorRole === "admin" ? adminDirectoryRoles : teacherStudentRoles;
}

function canEditDirectoryUser(
  user: User,
  actorRole?: UserRole,
): user is User & { role: EditableRole } {
  return editableRolesFor(actorRole).includes(user.role as EditableRole);
}

export function UserDirectory({
  onFiltersChange,
  targetClassGroupId = "",
}: {
  onFiltersChange?: (filters: { search: string; role: string }) => void;
  targetClassGroupId?: string;
} = {}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [classGroupFilter, setClassGroupFilter] = useState("all");
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(emptyEditForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [statusUser, setStatusUser] = useState<User | null>(null);
  const [confirmClassChange, setConfirmClassChange] = useState(false);
  const [placementNotice, setPlacementNotice] = useState<{
    userName: string;
    fromClassGroupId: string;
    toClassGroupId: string;
    remainsStudent: boolean;
  } | null>(null);
  const actor = useAuth().user;
  const editableRoles = editableRolesFor(actor?.role);
  const canManageClassAssignment = actor?.role === "admin" || actor?.role === "superadmin";
  const classGroups = useClassGroups(canManageClassAssignment);
  const majors = useClassMajors(canManageClassAssignment);
  const targetClassGroup = classGroups.data?.find((group) => group.id === targetClassGroupId);
  const targetMajor = majors.data?.find((major) => major.id === targetClassGroup?.major_id);
  const targetClassGroupExists = Boolean(
    targetClassGroup &&
      targetClassGroup.academic_year_status !== "inactive" &&
      (!targetClassGroup.major_id || targetMajor?.is_active),
  );
  const { success: notifySuccess, error: notifyError } = useToast();
  const users = useUsers({
    search,
    role: role === "all" ? undefined : role,
    class_group_id: classGroupFilter === "all" ? undefined : classGroupFilter,
    scope: "managed",
    page,
    per_page: pageSize,
  });
  const toggle = useToggleUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  function openEditor(user: User, placementTargetClassGroupId?: string) {
    if (!canEditDirectoryUser(user, actor?.role) || user.id === actor?.id) return;
    updateUser.reset();
    setFieldErrors({});
    setEditingUser(user);
    const classGroupID =
      user.role === "student" && placementTargetClassGroupId
        ? placementTargetClassGroupId
        : user.assigned_class_group_id ?? "";
    setEditForm({
      full_name: user.full_name,
      identifier: user.identifier,
      nis: user.nis ?? "",
      nisn: user.nisn ?? "",
      role: user.role,
      new_password: "",
      class_group_id: classGroupID,
      major_id: classGroups.data?.find((group) => group.id === classGroupID)?.major_id ?? "",
    });
  }

  function closeEditor() {
    if (updateUser.isPending) return;
    setEditingUser(null);
    setEditForm(emptyEditForm);
    setFieldErrors({});
  }

  function changeEditField<K extends EditableField>(field: K, value: EditForm[K]) {
    setEditForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    if (updateUser.isError) updateUser.reset();
  }

  function saveEdit() {
    if (!editingUser || editingUser.id === actor?.id || updateUser.isPending) return;
    setFieldErrors({});
    updateUser.reset();
    const currentClassGroupId = editingUser.assigned_class_group_id ?? "";
    const nextClassGroupId =
      editingUser.role === "student" && editForm.role !== "student"
        ? ""
        : editForm.class_group_id;
    const nextMajorID =
      editForm.major_id ||
      classGroups.data?.find((group) => group.id === nextClassGroupId)?.major_id ||
      "";
    updateUser.mutate(
      {
        id: editingUser.id,
        full_name: editForm.full_name,
        ...(editForm.role === "student"
          ? { nis: editForm.nis, nisn: editForm.nisn }
          : { identifier: editForm.identifier }),
        ...(editForm.role !== editingUser.role ? { role: editForm.role } : {}),
        ...(nextClassGroupId !== currentClassGroupId
          ? {
              class_group_id: nextClassGroupId,
              ...(nextClassGroupId && nextMajorID ? { major_id: nextMajorID } : {}),
            }
          : {}),
        ...(editForm.new_password
          ? { new_password: editForm.new_password }
          : {}),
      },
      {
        onSuccess: () => {
          if (editingUser.role === "student" && nextClassGroupId !== currentClassGroupId) {
            setPlacementNotice({
              userName: editingUser.full_name,
              fromClassGroupId: currentClassGroupId,
              toClassGroupId: nextClassGroupId,
              remainsStudent: editForm.role === "student",
            });
          }
          setConfirmClassChange(false);
          setEditingUser(null);
          setEditForm(emptyEditForm);
          notifySuccess(
            editingUser.role === "student" && nextClassGroupId !== currentClassGroupId
              ? editForm.role === "student"
                ? "Penempatan kelas diperbarui. Akses ke Course kini mengikuti rombel dan tahun ajaran aktif; histori belajar tetap tersimpan."
                : "Penempatan rombel dilepas karena peran akun berubah. Histori belajar tetap tersimpan."
              : "Pengguna berhasil diperbarui.",
          );
        },
        onError: (error) => {
          setFieldErrors(getUserFieldErrors(error));
          notifyError(getApiErrorMessage(error, `Perubahan pada akun ${editingUser.full_name} belum dapat disimpan. Periksa nama, identitas, peran, kata sandi, dan penempatan kelas.`));
        },
      },
    );
  }

  function submitEdit(event: FormEvent) {
    event.preventDefault();
    if (!editingUser || editingUser.id === actor?.id || updateUser.isPending) return;
    const currentClassGroupId = editingUser.assigned_class_group_id ?? "";
    const nextClassGroupId =
      editingUser.role === "student" && editForm.role !== "student"
        ? ""
        : editForm.class_group_id;
    if (
      canManageClassAssignment &&
      editingUser.role === "student" &&
      nextClassGroupId !== currentClassGroupId
    ) {
      setConfirmClassChange(true);
      return;
    }
    saveEdit();
  }

  function classGroupLabel(id: string, groups: ClassGroup[]) {
    if (!id) return "Tanpa kelas";
    const group = groups.find((item) => item.id === id);
    if (!group) return "Kelas tidak ditemukan";
    return [
      group.name,
      group.grade_level ? `Tingkat ${group.grade_level}` : undefined,
      group.academic_year_name,
    ].filter(Boolean).join(" · ");
  }

  function openDelete(user: User) {
    if (!canEditDirectoryUser(user, actor?.role) || user.id === actor?.id) return;
    deleteUser.reset();
    setDeleteTarget(user);
  }

  function closeDelete() {
    if (deleteUser.isPending) return;
    setDeleteTarget(null);
    deleteUser.reset();
  }

  function confirmDelete() {
    if (!deleteTarget || deleteTarget.id === actor?.id || deleteUser.isPending) return;
    deleteUser.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          const name = deleteTarget.full_name;
          setDeleteTarget(null);
          notifySuccess(`Pengguna ${name} berhasil dihapus.`);
        },
        onError: (error) => notifyError(getApiErrorMessage(error, `Pengguna ${deleteTarget.full_name} belum dapat dihapus. Periksa relasi akademik atau riwayat yang masih terhubung.`)),
      },
    );
  }

  function closeStatusDialog() {
    setStatusUser(null);
    toggle.reset();
  }

  function confirmStatusChange() {
    if (!statusUser || statusUser.id === actor?.id) return;
    const nextStatus =
      statusUser.status === "active" ? "inactive" : "active";
    toggle.mutate(
      { id: statusUser.id, status: nextStatus },
      {
        onSuccess: () => {
          const message =
            nextStatus === "inactive"
              ? `Akun ${statusUser.full_name} berhasil dinonaktifkan.`
              : `Akun ${statusUser.full_name} berhasil diaktifkan.`;
          setStatusUser(null);
          notifySuccess(message);
        },
        onError: (error) => notifyError(getApiErrorMessage(error, `Status akun ${statusUser.full_name} belum dapat ${nextStatus === "inactive" ? "dinonaktifkan" : "diaktifkan"}. Periksa sesi aktif dan akses yang masih digunakan.`)),
      },
    );
  }

  return (
    <DataTableShell>
      <FilterBar
        search={
          <FilterSearch
            label="Cari pengguna"
            placeholder="Cari nama, NIS, NIP, atau username…"
            value={search}
            onValueChange={(nextSearch) => {
              setSearch(nextSearch);
              setPage(1);
              onFiltersChange?.({ search: nextSearch, role: role === "all" ? "" : role });
            }}
          />
        }
        filters={[
          <label className="field-label" key="role">
            Peran
            <RadixSelectField
              value={role}
              onValueChange={(value) => {
                setRole(value);
                setPage(1);
                onFiltersChange?.({ search, role: value === "all" ? "" : value });
              }}
              placeholder="Semua peran"
              options={[
                { value: "all", label: "Semua peran" },
                ...editableRoles.map((value) => ({
                  value,
                  label: roleLabels[value],
                })),
              ]}
            />
          </label>,
          <label className="field-label" key="class-group">
            Kelas
            <RadixSelectField
              value={classGroupFilter}
              onValueChange={(value) => {
                setClassGroupFilter(value);
                setPage(1);
              }}
              placeholder="Semua kelas"
              searchable
              disabled={classGroups.isLoading || classGroups.isError}
              options={[
                { value: "all", label: "Semua kelas" },
                ...(classGroups.data ?? []).map((group) => ({
                  value: group.id,
                  label: classGroupLabel(group.id, classGroups.data ?? []),
                })),
              ]}
            />
          </label>,
        ] as const}
      />
      {targetClassGroupId ? (
        <section className="mb-4 rounded-xl border border-primary/20 bg-primary-soft p-4" aria-live="polite">
          <p className="font-semibold">
            Kelas tujuan: {classGroups.isLoading ? "Memuat kelas…" : classGroupLabel(targetClassGroupId, classGroups.data ?? [])}
          </p>
          <p className="mt-1 text-sm text-muted">
            Impor akun tidak menentukan rombel. Tempatkan siswa yang sesuai ke kelas tahun ajaran aktif agar akses Course otomatis mengikuti penempatan ini; riwayat lama tetap tersimpan.
          </p>
          {classGroups.isError ? (
            <p className="mt-2 text-sm text-danger" role="alert">
              Konteks kelas belum dapat dimuat. Muat ulang halaman sebelum mengubah penempatan.
            </p>
          ) : null}
          {!classGroups.isLoading && !classGroups.isError && !targetClassGroupExists ? (
            <p className="mt-2 text-sm text-danger" role="alert">
              Kelas tujuan tidak ditemukan atau tidak lagi tersedia. Buka kembali detail rombel untuk memilih tujuan yang valid.
            </p>
          ) : null}
        </section>
      ) : null}
      {placementNotice ? (
        <section className="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-primary/20 bg-primary-soft p-4" role="status">
          <div>
            <p className="font-semibold">Penempatan kelas {placementNotice.userName} diperbarui</p>
            <p className="mt-1 text-sm text-muted">
              {classGroupLabel(placementNotice.fromClassGroupId, classGroups.data ?? [])} → {classGroupLabel(placementNotice.toClassGroupId, classGroups.data ?? [])}. {placementNotice.remainsStudent ? "Akses ke Course aktif kini mengikuti penempatan baru." : "Akses Course sebagai siswa berakhir bersama perubahan peran."} Riwayat materi, submission, nilai, dan attempt tetap tersimpan; peserta ujian terbit tidak berubah.
            </p>
          </div>
          {placementNotice.toClassGroupId ? (
            <Link
              href={`/admin/academics?view=class&classGroupId=${encodeURIComponent(placementNotice.toClassGroupId)}` as Route}
              className="button-secondary inline-flex items-center justify-center"
            >
              Tinjau course kelas baru
            </Link>
          ) : null}
        </section>
      ) : null}
      {users.isLoading ? (
        <DataTableSkeleton
          label="Memuat direktori pengguna"
          rows={6}
          columns={[
            { label: "Nama", kind: "stack" },
            { label: "Identitas", kind: "text" },
            { label: "Peran", kind: "badge" },
            { label: "Status", kind: "badge" },
            { label: "Aksi", kind: "actions", align: "center" },
          ]}
        />
      ) : (
        <DataTable caption="Direktori pengguna sekolah">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Identitas</th>
              <th>Peran</th>
              <th>Status</th>
              <th className="action-column">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.data?.data.map((user) => (
              <tr key={user.id}>
                <td className="font-semibold">
                  <div className="flex min-w-0 items-center gap-3">
                    <ProfileInitials name={user.full_name} />
                    <span className="min-w-0">
                      <span className="block">{user.full_name}</span>
                      {user.role === "student" && (actor?.role === "admin" || actor?.role === "superadmin") ? (
                        <span className="mt-1 block text-xs font-normal text-muted">
                          {user.assigned_class_group_id
                            ? classGroupLabel(user.assigned_class_group_id, classGroups.data ?? [])
                            : "Belum ditempatkan ke rombel"}
                        </span>
                      ) : null}
                    </span>
                  </div>
                </td>
              <td>
                {user.role === "student" ? (
                  <span>
                    <span className="block">NIS: {user.nis || "Belum diatur"}</span>
                    <span className="mt-1 block text-xs text-muted">NISN: {user.nisn || "Belum diatur"}</span>
                  </span>
                ) : user.identifier}
              </td>
                <td>{roleLabels[user.role as EditableRole] ?? user.role}</td>
                <td>
                  <span
                    className={`status-badge ${user.status === "active" ? "status-active" : ""}`}
                  >
                    {user.status}
                  </span>
                </td>
                <td className="action-column">
                  <div className="record-actions">
                    {canEditDirectoryUser(user, actor?.role) &&
                    (actor?.role === "admin" || actor?.role === "superadmin") ? (
                      <ActionButton
                        icon={Pencil}
                        tone="info"
                        label={`Edit Pengguna ${user.full_name}`}
                        aria-haspopup="dialog"
                        disabled={user.id === actor?.id}
                        aria-expanded={editingUser?.id === user.id}
                        aria-controls={
                          editingUser?.id === user.id ? "user-edit-form" : undefined
                        }
                        onClick={() => openEditor(user)}
                      />
                    ) : null}
                    {canManageClassAssignment &&
                    user.role === "student" &&
                    targetClassGroupId ? (
                      <ActionButton
                        icon={ArrowRightLeft}
                        tone="info"
                        label={`Pindahkan ${user.full_name} ke ${classGroupLabel(targetClassGroupId, classGroups.data ?? [])}`}
                        disabled={
                          user.id === actor?.id ||
                          !targetClassGroupExists ||
                          user.assigned_class_group_id === targetClassGroupId ||
                          classGroups.isLoading ||
                          classGroups.isError
                        }
                        onClick={() => openEditor(user, targetClassGroupId)}
                      />
                    ) : null}
                    <ActionButton
                      icon={
                        user.status === "active"
                          ? UserRoundMinus
                          : UserRoundCheck
                      }
                      label={`${user.status === "active" ? "Nonaktifkan" : "Aktifkan"} akun ${user.full_name}`}
                      tone={user.status === "active" ? "warning" : "success"}
                      disabled={user.id === actor?.id}
                      pending={toggle.isPending && statusUser?.id === user.id}
                      aria-haspopup="dialog"
                      aria-expanded={statusUser?.id === user.id}
                      onClick={() => {
                        toggle.reset();
                        setStatusUser(user);
                      }}
                    />
                    {canEditDirectoryUser(user, actor?.role) &&
                    (actor?.role === "admin" || actor?.role === "superadmin") ? (
                      <ActionButton
                        icon={Trash2}
                        tone="danger"
                        label={`Hapus pengguna ${user.full_name}`}
                        pending={deleteUser.isPending && deleteTarget?.id === user.id}
                        aria-haspopup="dialog"
                        disabled={user.id === actor?.id}
                        aria-expanded={deleteTarget?.id === user.id}
                        onClick={() => openDelete(user)}
                      />
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
            {!users.isLoading && users.data?.data.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-cell">
                  {search || role !== "all"
                    ? "Tidak ada pengguna yang cocok dengan filter ini."
                    : "Belum ada pengguna. Tambahkan akun melalui tombol Tambah pengguna."}
                </td>
              </tr>
            )}
            {users.isError ? (
              <tr>
                <td colSpan={5} className="empty-cell text-danger" role="alert">
                  Daftar pengguna belum dapat dimuat.{" "}
                  <Button
                    variant="ghost"
                    size="compact"
                    onClick={() => void users.refetch()}
                  >
                    Coba lagi
                  </Button>
                </td>
              </tr>
            ) : null}
          </tbody>
        </DataTable>
      )}
      {editingUser && (
        <FormDialog
          id="user-edit-form"
          icon={Pencil}
          eyebrow="Akses pengguna"
          title="Edit Pengguna"
          description="Perbarui nama dan identitas akun. Siswa menggunakan NIS dan NISN; password baru bersifat opsional."
          onClose={closeEditor}
          dismissible={!updateUser.isPending}
          footer={
            <>
              <Button
                variant="secondary"
                type="button"
                onClick={closeEditor}
                disabled={updateUser.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                form="user-edit-fields"
                disabled={
                  updateUser.isPending ||
                  (!editForm.full_name.trim() ||
                    (editForm.role === "student"
                      ? !editForm.nis.trim() || !editForm.nisn.trim()
                      : !editForm.identifier.trim())) ||
                  (editForm.full_name === editingUser.full_name &&
                    (editForm.role === "student"
                      ? editForm.nis === (editingUser.nis ?? "") && editForm.nisn === (editingUser.nisn ?? "")
                      : editForm.identifier === editingUser.identifier) &&
                    editForm.role === editingUser.role &&
                    editForm.new_password === "" &&
                    editForm.class_group_id ===
                      (editingUser.assigned_class_group_id ?? ""))
                }
              >
                {updateUser.isPending ? "Menyimpan." : "Simpan perubahan"}
              </Button>
            </>
          }
        >
          <form
            id="user-edit-fields"
            className="grid items-start gap-4 md:grid-cols-2"
            onSubmit={submitEdit}
            aria-label="Edit pengguna"
          >
            <label className="field-label">
              Nama lengkap
              <input
                className="field-input"
                value={editForm.full_name}
                minLength={2}
                maxLength={160}
                required
                aria-invalid={Boolean(fieldErrors.full_name)}
                aria-describedby={
                  fieldErrors.full_name ? "edit-full-name-error" : undefined
                }
                onChange={(event) =>
                  changeEditField("full_name", event.target.value)
                }
              />
              {fieldErrors.full_name ? (
                <span
                  id="edit-full-name-error"
                  className="text-sm text-danger"
                  role="alert"
                >
                  {fieldErrors.full_name}
                </span>
              ) : null}
            </label>
            {editForm.role === "student" ? (
              <>
                <label className="field-label">
                  NIS
                  <input
                    className="field-input"
                    value={editForm.nis}
                    maxLength={10}
                    required
                    aria-invalid={Boolean(fieldErrors.nis)}
                    aria-describedby={fieldErrors.nis ? "edit-nis-error" : undefined}
                    onChange={(event) => changeEditField("nis", event.target.value)}
                  />
                  {fieldErrors.nis ? <span id="edit-nis-error" className="text-sm text-danger" role="alert">{fieldErrors.nis}</span> : null}
                </label>
                <label className="field-label">
                  NISN
                  <input
                    className="field-input"
                    value={editForm.nisn}
                    maxLength={10}
                    required
                    aria-invalid={Boolean(fieldErrors.nisn)}
                    aria-describedby={fieldErrors.nisn ? "edit-nisn-error" : undefined}
                    onChange={(event) => changeEditField("nisn", event.target.value)}
                  />
                  {fieldErrors.nisn ? <span id="edit-nisn-error" className="text-sm text-danger" role="alert">{fieldErrors.nisn}</span> : null}
                </label>
              </>
            ) : (
              <label className="field-label">
                NIP atau username
                <input
                  className="field-input"
                  value={editForm.identifier}
                  minLength={3}
                  maxLength={64}
                  required
                  aria-invalid={Boolean(fieldErrors.identifier)}
                  aria-describedby={fieldErrors.identifier ? "edit-username-error" : undefined}
                  onChange={(event) => changeEditField("identifier", event.target.value)}
                />
                {fieldErrors.identifier ? <span id="edit-username-error" className="text-sm text-danger" role="alert">{fieldErrors.identifier}</span> : null}
              </label>
            )}
            <label className="field-label">
              Peran
              <RadixSelectField
                ariaLabel="Peran"
                ariaInvalid={Boolean(fieldErrors.role)}
                ariaDescribedBy={
                  fieldErrors.role ? "edit-role-error" : undefined
                }
                value={editForm.role}
                onValueChange={(value) =>
                  changeEditField("role", value as EditableRole)
                }
                placeholder="Pilih peran"
                disabled={updateUser.isPending}
                options={editableRoles.map((value) => ({
                  value,
                  label: roleLabels[value],
                }))}
              />
              {fieldErrors.role ? (
                <span
                  id="edit-role-error"
                  className="text-sm text-danger"
                  role="alert"
                >
                  {fieldErrors.role}
                </span>
              ) : null}
            </label>
            {canManageClassAssignment && editForm.role === "student" ? (
              <StudentClassPlacementFields
                majorId={
                  editForm.major_id ||
                  classGroups.data?.find((group) => group.id === editForm.class_group_id)?.major_id ||
                  ""
                }
                classGroupId={editForm.class_group_id}
                majors={majors.data ?? []}
                classGroups={classGroups.data ?? []}
                onMajorChange={(major_id) => changeEditField("major_id", major_id)}
                onClassGroupChange={(class_group_id) => changeEditField("class_group_id", class_group_id)}
                majorLoading={majors.isLoading}
                majorLoadError={majors.isError}
                classGroupsLoading={classGroups.isLoading}
                classGroupsLoadError={classGroups.isError}
                onRetryMajors={() => void majors.refetch()}
                onRetryClassGroups={() => void classGroups.refetch()}
                majorFieldError={fieldErrors.major_id}
                classGroupFieldError={fieldErrors.class_group_id}
                preserveCurrentInactiveMajor
                disabled={updateUser.isPending}
              />
            ) : null}
            {canManageClassAssignment &&
            editingUser.role === "student" &&
            editingUser.assigned_class_group_id &&
            editForm.role !== "student" ? (
              <p className="md:col-span-2 rounded-[var(--radius-sm)] border border-warning/30 bg-warning-soft px-3 py-2 text-sm text-warning" role="status">
                Perubahan peran ini akan melepaskan penempatan rombel dan akses Course sebagai siswa. Riwayat akademik serta peserta ujian yang sudah diterbitkan tetap tersimpan.
              </p>
            ) : null}
            <label className="field-label">
              Password baru (opsional)
              <input
                className="field-input"
                type="password"
                autoComplete="new-password"
                placeholder="Masukkan password baru"
                minLength={8}
                maxLength={72}
                value={editForm.new_password}
                aria-invalid={Boolean(fieldErrors.new_password)}
                aria-describedby={
                  fieldErrors.new_password
                    ? "edit-password-error"
                    : "edit-password-help"
                }
                onChange={(event) =>
                  changeEditField("new_password", event.target.value)
                }
              />
              <span
                id="edit-password-help"
                className="text-xs font-normal leading-5 text-muted"
              >
                Kosongkan agar password tetap sama. Password baru mencabut sesi
                dan wajib diganti saat login.
              </span>
              {fieldErrors.new_password ? (
                <span
                  id="edit-password-error"
                  className="text-sm text-danger"
                  role="alert"
                >
                  {fieldErrors.new_password}
                </span>
              ) : null}
            </label>
            {updateUser.isError && Object.keys(fieldErrors).length === 0 ? (
              <p className="md:col-span-2 text-sm text-danger" role="alert">
                {getApiErrorMessage(
                  updateUser.error,
                  "Pengguna belum dapat diperbarui. Periksa kembali data.",
                )}
              </p>
            ) : null}
          </form>
        </FormDialog>
      )}
      <ConfirmationDialog
        open={confirmClassChange}
        onOpenChange={(open) => {
          if (!updateUser.isPending) setConfirmClassChange(open);
        }}
        title="Konfirmasi perubahan kelas siswa?"
        description={
          editingUser ? (
            <>
              Kelas administratif <strong>{editingUser.full_name}</strong> akan berubah dari{" "}
              <strong> {classGroupLabel(editingUser.assigned_class_group_id ?? "", classGroups.data ?? [])}</strong> ke
              <strong> {classGroupLabel(editForm.role === "student" ? editForm.class_group_id : "", classGroups.data ?? [])}</strong>.
              {editForm.role !== editingUser.role ? <> Peran akun juga akan berubah menjadi <strong>{roleLabels[editForm.role]}</strong>.</> : null}
              {editingUser.role === "student" && editForm.role !== "student" ? (
                <>Perubahan peran ini akan melepaskan akses Course yang bergantung pada status siswa dan penempatan rombel. Materi, pengumpulan tugas, progres, nilai, dan attempt lama tetap tersimpan. Peserta ujian yang sudah dipublikasikan tidak berubah otomatis.</>
              ) : (
                <>Akses siswa ke Course aktif akan mengikuti rombel dan tahun ajaran yang dipilih. Materi, pengumpulan tugas, progres, nilai, dan attempt lama tetap tersimpan. Peserta ujian yang sudah dipublikasikan tidak berubah otomatis.</>
              )}
            </>
          ) : "Perubahan kelas belum dapat dikonfirmasi."
        }
        icon={ArrowRightLeft}
        confirmLabel="Simpan perubahan kelas"
        pendingLabel="Menyimpan…"
        pending={updateUser.isPending}
        confirmDisabled={!editingUser}
        onConfirm={saveEdit}
      >
        {updateUser.isError ? (
          <p className="mt-4 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
            {getApiErrorMessage(updateUser.error, "Penempatan belum berubah. Pilihan tetap tersimpan; coba lagi.")}
          </p>
        ) : null}
      </ConfirmationDialog>
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) closeDelete();
        }}
        title="Hapus pengguna?"
        description={
          // The dialog description is a paragraph, so only phrasing content fits.
          <>
            <span className="block">
              Akun target: <strong>{deleteTarget?.full_name}</strong> ({deleteTarget?.role === "student" ? `NIS: ${deleteTarget.nis || "belum diatur"}` : `username: ${deleteTarget?.identifier}`}).
            </span>
            <span className="mt-2 block">
              Akun ini akan dihapus secara permanen dan tidak dapat dipulihkan. Penghapusan
              akan mengakhiri seluruh sesi aktif pengguna. Pastikan akun yang dipilih sudah
              benar sebelum melanjutkan.
            </span>
          </>
        }
        icon={Trash2}
        intent="danger"
        confirmLabel="Hapus pengguna"
        confirmVariant="danger"
        pending={deleteUser.isPending}
        pendingLabel="Menghapus akun."
        onConfirm={confirmDelete}
      >
        {deleteUser.isError ? (
          <p
            className="mt-4 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            {getApiErrorMessage(
              deleteUser.error,
              "Pengguna belum dapat dihapus. Nonaktifkan akun jika ada relasi akademik.",
            )}
          </p>
        ) : null}
      </ConfirmationDialog>
      <ConfirmationDialog
        open={Boolean(statusUser)}
        onOpenChange={(open) => {
          if (!open) closeStatusDialog();
        }}
        title={
          statusUser?.status === "active"
            ? "Nonaktifkan akun?"
            : "Aktifkan akun?"
        }
        description={
          statusUser?.status === "active"
            ? `Akun ${statusUser.full_name} akan dinonaktifkan dan seluruh sesi aktifnya dicabut. Pengguna tidak dapat masuk sampai akun diaktifkan kembali.`
            : `Akun ${statusUser?.full_name ?? "pengguna ini"} akan diaktifkan agar pengguna dapat masuk kembali.`
        }
        icon={
          statusUser?.status === "active" ? UserRoundMinus : UserRoundCheck
        }
        intent={statusUser?.status === "active" ? "danger" : "success"}
        confirmLabel={
          statusUser?.status === "active" ? "Nonaktifkan akun" : "Aktifkan akun"
        }
        confirmVariant={statusUser?.status === "active" ? "danger" : "primary"}
        pending={toggle.isPending}
        pendingLabel="Memperbarui status…"
        onConfirm={confirmStatusChange}
      >
        {toggle.isError ? (
          <p
            className="mt-4 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            Status akun belum dapat diperbarui. Periksa koneksi lalu coba lagi.
          </p>
        ) : null}
      </ConfirmationDialog>
      <div className="px-4">
        {!statusUser ? (
          <AsyncFeedback
            error={toggle.error}
            isError={toggle.isError}
            isSuccess={false}
            errorMessage="Status akun belum dapat diperbarui."
            successMessage=""
          />
        ) : null}
      </div>
      <Pagination
        page={users.data?.meta.page ?? page}
        totalPages={users.data?.meta.total_pages ?? 1}
        totalItems={users.data?.meta.total ?? 0}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(value) => {
          setPageSize(value);
          setPage(1);
        }}
        disabled={users.isFetching}
        label="Navigasi halaman pengguna"
      />
    </DataTableShell>
  );
}
