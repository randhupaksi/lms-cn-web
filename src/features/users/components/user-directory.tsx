"use client";
import { ActionButton } from "@/components/ui/action-button";
import { Pencil, Trash2, UserRoundMinus, UserRoundCheck } from "lucide-react";

import { useState, type FormEvent } from "react";
import axios from "axios";
import type { ApiErrorPayload, User, UserRole } from "@/types/api";
import {
  useDeleteUser,
  useToggleUser,
  useUpdateUser,
  useUsers,
} from "@/features/users/use-users";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { AsyncFeedback } from "@/components/async-feedback";
import { getApiErrorMessage } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { FilterBar } from "@/components/ui/filter-bar";
import { RadixSelectField } from "@/components/ui/radix-select";
import { useToast } from "@/providers/toast-provider";
import { useAuth } from "@/providers/auth-provider";

type EditableRole = Extract<UserRole, "teacher" | "student">;
type EditableField = "full_name" | "identifier" | "role" | "new_password";
type FieldErrors = Partial<Record<EditableField, string>>;
type EditForm = {
  full_name: string;
  identifier: string;
  role: EditableRole;
  new_password: string;
};

const emptyEditForm: EditForm = {
  full_name: "",
  identifier: "",
  role: "student",
  new_password: "",
};

function getUserFieldErrors(error: unknown): FieldErrors {
  if (!axios.isAxiosError<ApiErrorPayload>(error)) return {};
  const payload = error.response?.data;
  const fields: EditableField[] = [
    "full_name",
    "identifier",
    "role",
    "new_password",
  ];
  const result: FieldErrors = {};
  for (const field of fields) {
    const message = payload?.errors?.[field]?.[0];
    if (message) result[field] = message;
  }
  if (payload?.code === "IDENTIFIER_EXISTS" && !result.identifier) {
    result.identifier = "Username ini sudah digunakan.";
  }
  if (payload?.code === "ACADEMIC_ROLE_LOCKED" && !result.role) {
    result.role = "Role tidak dapat diubah karena akun masih memiliki relasi atau riwayat akademik.";
  }
  return result;
}

function canEditDirectoryUser(
  user: User,
): user is User & { role: EditableRole } {
  return user.role === "teacher" || user.role === "student";
}

export function UserDirectory() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(emptyEditForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [statusUser, setStatusUser] = useState<User | null>(null);
  const actor = useAuth().user;
  const { success: notifySuccess } = useToast();
  const users = useUsers({
    search,
    role: role === "all" ? undefined : role,
    scope: "managed",
    page,
    per_page: 15,
  });
  const toggle = useToggleUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  function openEditor(user: User) {
    if (!canEditDirectoryUser(user)) return;
    updateUser.reset();
    setFieldErrors({});
    setEditingUser(user);
    setEditForm({
      full_name: user.full_name,
      identifier: user.identifier,
      role: user.role,
      new_password: "",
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

  function submitEdit(event: FormEvent) {
    event.preventDefault();
    if (!editingUser || updateUser.isPending) return;
    setFieldErrors({});
    updateUser.reset();
    updateUser.mutate(
      {
        id: editingUser.id,
        identifier: editForm.identifier,
        full_name: editForm.full_name,
        ...(editForm.role !== editingUser.role ? { role: editForm.role } : {}),
        ...(editForm.new_password
          ? { new_password: editForm.new_password }
          : {}),
      },
      {
        onSuccess: () => {
          setEditingUser(null);
          setEditForm(emptyEditForm);
          notifySuccess("Pengguna berhasil diperbarui.");
        },
        onError: (error) => setFieldErrors(getUserFieldErrors(error)),
      },
    );
  }

  function openDelete(user: User) {
    if (!canEditDirectoryUser(user)) return;
    deleteUser.reset();
    setDeleteTarget(user);
  }

  function closeDelete() {
    if (deleteUser.isPending) return;
    setDeleteTarget(null);
    deleteUser.reset();
  }

  function confirmDelete() {
    if (!deleteTarget || deleteUser.isPending) return;
    deleteUser.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          const name = deleteTarget.full_name;
          setDeleteTarget(null);
          notifySuccess(`Pengguna ${name} berhasil dihapus.`);
        },
      },
    );
  }

  function closeStatusDialog() {
    setStatusUser(null);
    toggle.reset();
  }

  function confirmStatusChange() {
    if (!statusUser) return;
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
      },
    );
  }

  return (
    <DataTableShell>
      <FilterBar>
        <label className="field-label">
          Cari pengguna
          <input
            className="field-input"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari nama, NIS, NIP, atau username…"
          />
        </label>
        <label className="field-label">
          Peran
          <RadixSelectField
            value={role}
            onValueChange={(value) => {
              setRole(value);
              setPage(1);
            }}
            placeholder="Semua peran"
            options={[
              { value: "all", label: "Semua peran" },
              { value: "teacher", label: "Guru" },
              { value: "student", label: "Siswa" },
            ]}
          />
        </label>
      </FilterBar>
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
                <td className="font-semibold">{user.full_name}</td>
                <td>{user.identifier}</td>
                <td className="capitalize">{user.role}</td>
                <td>
                  <span
                    className={`status-badge ${user.status === "active" ? "status-active" : ""}`}
                  >
                    {user.status}
                  </span>
                </td>
                <td className="action-column">
                  <div className="record-actions">
                    {canEditDirectoryUser(user) &&
                    (actor?.role === "admin" || actor?.role === "superadmin") ? (
                      <ActionButton
                        icon={Pencil}
                        tone="info"
                        label={`Edit Pengguna ${user.full_name}`}
                        aria-haspopup="dialog"
                        aria-expanded={editingUser?.id === user.id}
                        aria-controls={
                          editingUser?.id === user.id ? "user-edit-form" : undefined
                        }
                        onClick={() => openEditor(user)}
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
                      pending={toggle.isPending && statusUser?.id === user.id}
                      aria-haspopup="dialog"
                      aria-expanded={statusUser?.id === user.id}
                      onClick={() => {
                        toggle.reset();
                        setStatusUser(user);
                      }}
                    />
                    {canEditDirectoryUser(user) &&
                    (actor?.role === "admin" || actor?.role === "superadmin") ? (
                      <ActionButton
                        icon={Trash2}
                        tone="danger"
                        label={`Hapus pengguna ${user.full_name}`}
                        pending={deleteUser.isPending && deleteTarget?.id === user.id}
                        aria-haspopup="dialog"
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
          description="Perbarui nama, username, dan role. Password baru bersifat opsional; password lama tidak pernah ditampilkan."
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
                  (!editForm.full_name.trim() || !editForm.identifier.trim()) ||
                  (editForm.full_name === editingUser.full_name &&
                    editForm.identifier === editingUser.identifier &&
                    editForm.role === editingUser.role &&
                    editForm.new_password === "")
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
            <label className="field-label">
              Username
              <input
                className="field-input"
                value={editForm.identifier}
                minLength={3}
                maxLength={64}
                required
                aria-invalid={Boolean(fieldErrors.identifier)}
                aria-describedby={
                  fieldErrors.identifier ? "edit-username-error" : undefined
                }
                onChange={(event) =>
                  changeEditField("identifier", event.target.value)
                }
              />
              {fieldErrors.identifier ? (
                <span
                  id="edit-username-error"
                  className="text-sm text-danger"
                  role="alert"
                >
                  {fieldErrors.identifier}
                </span>
              ) : null}
            </label>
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
                options={[
                  { value: "teacher", label: "Guru" },
                  { value: "student", label: "Siswa" },
                ]}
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
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) closeDelete();
        }}
        title="Hapus pengguna?"
        description={
          // The dialog description is a paragraph, so only phrasing content fits.
          <>
            <span className="block">
              Akun target: <strong>{deleteTarget?.full_name}</strong> (username: {deleteTarget?.identifier}).
            </span>
            <span className="mt-2 block">
              Penghapusan bersifat permanen dan mengakhiri sesi aktif akun. Ini berbeda dari
              Nonaktif: akun tidak dapat dipulihkan dengan mengaktifkannya kembali.
            </span>
            <span className="mt-2 block">
              Relasi atau riwayat akademik tidak dihapus berantai. Jika masih ada,
              server akan menolak penghapusan; gunakan Nonaktif agar riwayat tetap tersimpan.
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
        onPageChange={setPage}
        disabled={users.isFetching}
        label="Navigasi halaman pengguna"
      />
    </DataTableShell>
  );
}
