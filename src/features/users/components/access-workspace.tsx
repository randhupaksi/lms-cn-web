"use client";
import { DataTable } from "@/components/ui/data-table";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import {
  KeyRound,
  LogOut,
  Monitor,
  Plus,

  ShieldCheck,
  UserRoundCheck,
  UserRoundMinus,
  UserRoundX,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import type { User, UserRole } from "@/types/api";
import {
  CreateManagedUser,
  Feedback,
  labels,
  UserInspector,
} from "./access-workspace-sections";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/action-button";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { RadixSelectField } from "@/components/ui/radix-select";
import { useClassGroups } from "@/features/academics/use-academics";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Pagination } from "@/components/ui/pagination";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { StatusBadge } from "@/components/ui/status-badge";
import { ErrorState } from "@/components/data-state";
import { getApiErrorMessage } from "@/lib/api-error";
import { useToast } from "@/providers/toast-provider";
import { UserWorkbookActions } from "./user-workbook-actions";
import {
  useChangeUserRole,
  useResetCredential,
  useRevokeUserSessions,
  useToggleUser,
  useUsers,
} from "../use-users";

export function AccessWorkspace() {
  const [notice, setNotice] = useState("");
  const { success: notifySuccess, error: notifyError } = useToast();
  const { user: actor } = useAuth();
  const isSuperadmin = actor?.role === "superadmin";
  const canViewClassGroups = isSuperadmin || actor?.role === "principal";
  const classGroups = useClassGroups(canViewClassGroups);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [classGroupFilter, setClassGroupFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [creating, setCreating] = useState(false);
  const [inspected, setInspected] = useState("");
  const query = useUsers({
    search,
    role,
    class_group_id: classGroupFilter || undefined,
    page,
    per_page: pageSize,
  });
  const selected = query.data?.data.find((user) => user.id === inspected);
  const [action, setAction] = useState<{
    user: User;
    kind: "role" | "reset" | "toggle" | "revoke";
  } | null>(null);
  const [newRole, setNewRole] = useState<UserRole>("admin");
  const [nis, setNis] = useState("");
  const [nisn, setNisn] = useState("");
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const changeRole = useChangeUserRole();
  const reset = useResetCredential();
  const toggle = useToggleUser();
  const revoke = useRevokeUserSessions();
  const mutations = [changeRole, reset, toggle, revoke];
  const pending = mutations.some((m) => m.isPending);
  function open(user: User, kind: NonNullable<typeof action>["kind"]) {
    setNotice("");
    mutations.forEach((m) => m.reset());
    setAction({ user, kind });
    setNewRole(user.role);
    setNis(user.nis ?? "");
    setNisn(user.nisn ?? "");
    setReason("");
    setPassword("");
  }
  function close() {
    setAction(null);
    setPassword("");
    setReason("");
    setNis("");
    setNisn("");
  }
  function confirm() {
    if (!action) return;
    const options = {
      onSuccess: () => {
        notifySuccess(
          action.kind === "role"
            ? `Peran akun ${action.user.full_name} berhasil diperbarui; sesi lama akun tujuan diakhiri.`
            : action.kind === "reset"
              ? `Kredensial ${action.user.full_name} berhasil direset.`
              : action.kind === "revoke"
                ? `Seluruh sesi ${action.user.full_name} berhasil diakhiri.`
                : `Status akun ${action.user.full_name} berhasil diperbarui.`,
        );
        setNotice(
          action.kind === "role"
            ? "Role diperbarui dan sesi lama akun tujuan diakhiri."
            : action.kind === "reset"
              ? "Kredensial direset. Pengguna wajib mengganti kata sandi saat masuk."
              : action.kind === "revoke"
                ? "Seluruh sesi akun tujuan berhasil diakhiri."
                : "Status akun berhasil diperbarui.",
        );
        close();
      },
      onError: (error: unknown) => {
        const fallback = action.kind === "role"
          ? `Peran akun ${action.user.full_name} belum dapat diubah. Periksa alasan perubahan dan kata sandi Anda.`
          : action.kind === "reset"
            ? `Kata sandi sementara untuk ${action.user.full_name} belum dapat diatur ulang. Periksa ketentuan panjang kata sandi.`
            : action.kind === "revoke"
              ? `Sesi aktif ${action.user.full_name} belum dapat diakhiri. Muat ulang daftar sesi lalu coba lagi.`
              : `Status akun ${action.user.full_name} belum dapat diubah. Akun dan sesi tetap seperti sebelumnya.`;
        notifyError(getApiErrorMessage(error, fallback));
      },
    };
    if (action.kind === "role")
      changeRole.mutate(
        {
          id: action.user.id,
          role: newRole,
          reason,
          current_password: password,
          ...(newRole === "student" ? { nis, nisn } : {}),
        },
        options,
      );
    if (action.kind === "reset")
      reset.mutate({ id: action.user.id, password }, options);
    if (action.kind === "toggle")
      toggle.mutate(
        {
          id: action.user.id,
          status: action.user.status === "active" ? "inactive" : "active",
        },
        options,
      );
    if (action.kind === "revoke") revoke.mutate(action.user.id, options);
  }
  const disabled =
    action?.kind === "role"
      ? newRole === action.user.role ||
        reason.trim().length < 10 ||
        password.length === 0 ||
        (newRole === "student" && (!nis.trim() || !nisn.trim()))
      : action?.kind === "reset"
        ? password.length < 8
        : false;
  return (
    <div className="governance-workspace">
      <PageHeader
        eyebrow="Tata kelola akses"
        title="Orang yang tepat, kewenangan yang jelas"
        description="Kelola akun sekolah, administrator, dan sesi aktif dengan jejak perubahan yang terjaga."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <UserWorkbookActions scope="all" search={search} role={role || undefined} />
            <Button
              aria-haspopup="dialog"
              aria-expanded={creating}
              aria-controls={creating ? "managed-user-form" : undefined}
              onClick={() => setCreating(true)}
            >
              <Plus size={17} aria-hidden="true" />
              Buat akun
            </Button>
          </div>
        }
      />
      <div className="governance-guidance">
        <ShieldCheck size={22} aria-hidden="true" />
        <p>
          Perubahan peran memerlukan konfirmasi kata sandi Anda dan mengakhiri
          sesi akun tujuan. Akun dengan relasi akademik memiliki batas perubahan
          role.
        </p>
      </div>
      {creating && (
        <CreateManagedUser
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            setNotice("");
          }}
        />
      )}
      {notice && (
        <p className="feedback-message feedback-message-success" role="status">
          {notice}
        </p>
      )}
      <FilterBar
        search={
          <FilterSearch
            label="Cari pengguna"
            placeholder="Cari nama atau identitas…"
            value={search}
            onValueChange={(value) => {
              setSearch(value);
              setPage(1);
              setInspected("");
            }}
          />
        }
        filters={[
          <label className="field-label" key="role">
            Peran
            <RadixSelectField
              ariaLabel="Filter peran pengguna"
              value={role || "all"}
              onValueChange={(value) => {
                setRole(value === "all" ? "" : value);
                setPage(1);
                setInspected("");
              }}
              placeholder="Semua pengguna"
              options={[
                { value: "all", label: "Semua pengguna" },
                ...(isSuperadmin
                  ? [
                      { value: "superadmin", label: labels.superadmin },
                      { value: "principal", label: labels.principal },
                    ]
                  : []),
                { value: "curriculum", label: labels.curriculum },
                { value: "admin", label: labels.admin },
                { value: "teacher", label: labels.teacher },
                { value: "student", label: labels.student },
              ]}
            />
          </label>,
          <label className="field-label" key="class-group">
            Kelas
            <RadixSelectField
              ariaLabel="Filter kelas pengguna"
              value={classGroupFilter || "all"}
              onValueChange={(value) => {
                setClassGroupFilter(value === "all" ? "" : value);
                setPage(1);
                setInspected("");
              }}
              placeholder="Semua kelas"
              searchable
              disabled={!canViewClassGroups || classGroups.isLoading || classGroups.isError}
              options={[
                { value: "all", label: "Semua kelas" },
                ...(classGroups.data ?? []).map((group) => ({
                  value: group.id,
                  label: group.academic_year_name
                    ? group.name + " · " + group.academic_year_name
                    : group.name,
                })),
              ]}
            />
          </label>,
        ] as const}
      />
      <div className={`access-layout ${selected ? "has-inspector" : ""}`}>
        <section className="governance-section">
          <div className="governance-toolbar">
            <span className="text-sm text-muted">
              {query.data?.meta.total ?? "—"} pengguna
            </span>
          </div>
          {query.isLoading && (
            <DataTableSkeleton
              label="Memuat akses pengguna"
              className="access-table"
              rows={6}
              columns={[
                { label: "Pengguna", kind: "stack" },
                { label: "Peran", kind: "badge" },
                { label: "Status", kind: "badge" },
                { label: "Tindakan", kind: "actions", align: "center" },
              ]}
            />
          )}
          {query.isError && (
            <ErrorState
              label="Pengguna belum dapat dimuat."
              onRetry={() => void query.refetch()}
            />
          )}
          {query.data && (
            <>
              <DataTable caption="Akun sekolah dan status akses" className="access-table">
                <thead>
                  <tr>
                    <th>Pengguna</th>
                    <th>Peran</th>
                    <th>Status</th>
                    <th>
                      <span className="sr-only">Tindakan</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.data.map((user) => (
                    <tr key={user.id} data-inspected={inspected === user.id}>
                      <td>
                        <div className="flex min-w-0 items-center gap-3">
                          <ProfileInitials name={user.full_name} />
                          <div className="min-w-0">
                            <button
                              className="access-user-link"
                              onClick={() =>
                                setInspected(inspected === user.id ? "" : user.id)
                              }
                              aria-expanded={inspected === user.id}
                            >
                              {user.full_name}
                            </button>
                            <p className="text-xs text-muted mt-1">
                              {user.role === "student"
                                ? `NIS ${user.nis || "belum diatur"} · NISN ${user.nisn || "belum diatur"}`
                                : user.identifier}
                              {user.id === actor?.id ? " · Anda" : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>{labels[user.role]}</td>
                      <td>
                        <StatusBadge
                          tone={
                            user.status === "active" ? "success" : "neutral"
                          }
                        >
                          {user.status === "active" ? "Aktif" : "Nonaktif"}
                        </StatusBadge>
                      </td>
                      <td>
                        <div className="table-actions">
                          <ActionButton
                            icon={Monitor}
                            tone="success"
                            label={`Rincian ${user.full_name}`}
                            onClick={() =>
                              setInspected(
                                inspected === user.id ? "" : user.id,
                              )
                            }
                          />
                          {isSuperadmin && (
                            <ActionButton
                              icon={ShieldCheck}
                              tone="info"
                              label={`Ubah peran ${user.full_name}`}
                              disabled={user.id === actor?.id}
                              onClick={() => open(user, "role")}
                            />
                          )}
                          <ActionButton
                            icon={KeyRound}
                            tone="warning"
                            label={`Reset kredensial ${user.full_name}`}
                            disabled={user.id === actor?.id}
                            onClick={() => open(user, "reset")}
                          />
                          <ActionButton
                            icon={
                              user.status === "active"
                                ? UserRoundX
                                : UserRoundCheck
                            }
                            tone={
                              user.status === "active" ? "warning" : "success"
                            }
                            label={`${user.status === "active" ? "Nonaktifkan" : "Aktifkan"} ${user.full_name}`}
                            disabled={user.id === actor?.id}
                            onClick={() => open(user, "toggle")}
                          />
                          {isSuperadmin && (
                            <ActionButton
                              icon={LogOut}
                              tone="danger"
                              label={`Akhiri seluruh sesi ${user.full_name}`}
                              disabled={user.id === actor?.id}
                              onClick={() => open(user, "revoke")}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
              {query.data.data.length === 0 && (
                <p className="governance-empty">
                  Tidak ada pengguna yang sesuai pencarian.
                </p>
              )}
              <Pagination
                page={page}
                totalPages={query.data.meta.total_pages}
                totalItems={query.data.meta.total}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(value) => {
                  setPageSize(value);
                  setPage(1);
                }}
                disabled={query.isFetching}
              />
            </>
          )}
        </section>
        {selected && (
          <UserInspector
            key={`${selected.id}-${selected.updated_at}`}
            user={selected}
            showSessions={isSuperadmin}
          />
        )}
      </div>
      <ConfirmationDialog
        open={Boolean(action)}
        onOpenChange={(value) => {
          if (!value) close();
        }}
        title={
          action?.kind === "role"
            ? "Ubah peran pengguna"
            : action?.kind === "reset"
              ? "Reset kredensial"
              : action?.kind === "revoke"
                ? "Akhiri seluruh sesi?"
                : action?.user.status === "active"
                  ? "Nonaktifkan akun?"
                  : "Aktifkan akun?"
        }
        description={
          action?.kind === "toggle"
            ? action.user.status === "active"
              ? `Akun ${action.user.full_name} akan dinonaktifkan dan seluruh sesi aktifnya dicabut. Pengguna tidak dapat masuk sampai akun diaktifkan kembali.`
              : `Akun ${action.user.full_name} akan diaktifkan agar pengguna dapat masuk kembali.`
            : action?.user.full_name ?? ""
        }
        icon={
          action?.kind === "toggle"
            ? action.user.status === "active"
              ? UserRoundMinus
              : UserRoundCheck
            : undefined
        }
        intent={
          action?.kind === "toggle"
            ? action.user.status === "active"
              ? "danger"
              : "success"
            : "neutral"
        }
        confirmLabel={
          action?.kind === "role"
            ? "Simpan peran"
            : action?.kind === "reset"
              ? "Reset kredensial"
              : action?.kind === "toggle"
                ? action.user.status === "active"
                  ? "Nonaktifkan akun"
                  : "Aktifkan akun"
                : action?.kind === "revoke"
                  ? "Akhiri sesi"
                  : "Lanjutkan"
        }
        confirmVariant={
          (action?.kind === "toggle" && action.user.status === "active") ||
          action?.kind === "revoke"
            ? "danger"
            : "primary"
        }
        pending={pending}
        confirmDisabled={disabled}
        onConfirm={confirm}
      >
        {action?.kind === "role" && (
          <div className="space-y-4 mt-4">
            <label className="field-label">
              Peran baru
              <RadixSelectField
                placeholder="Pilih peran baru"
                value={newRole}
                onValueChange={(value) => setNewRole(value as UserRole)}
                options={Object.entries(labels).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </label>
            {newRole === "student" ? (
              <>
                <label className="field-label">
                  NIS
                  <input className="field-input" value={nis} maxLength={10} required onChange={(event) => setNis(event.target.value)} />
                </label>
                <label className="field-label">
                  NISN
                  <input className="field-input" value={nisn} maxLength={10} required onChange={(event) => setNisn(event.target.value)} />
                </label>
              </>
            ) : null}
            <label className="field-label">
              Alasan perubahan
              <textarea
                className="field-input"
                rows={2}
                value={reason}
                minLength={10}
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Jelaskan alasan perubahan peran…"
              />
            </label>
            <label className="field-label">
              Konfirmasi kata sandi Anda
              <input
                className="field-input"
                type="password"
                autoComplete="current-password"
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi Anda untuk konfirmasi"
              />
            </label>
          </div>
        )}
        {action?.kind === "reset" && (
          <label className="field-label mt-4">
            Kata sandi sementara baru
            <input
              className="field-input"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <span className="text-xs text-muted">
              Pengguna wajib mengganti kata sandi pada login berikutnya.
            </span>
          </label>
        )}
        {mutations.map((mutation, index) => (
          <Feedback key={index} mutation={mutation} />
        ))}
      </ConfirmationDialog>
    </div>
  );
}
