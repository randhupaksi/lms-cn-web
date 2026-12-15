"use client";

import { useMemo, useState, type FormEvent } from "react";
import { GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { EmptyState, ErrorState } from "@/components/data-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { RadixSelectField } from "@/components/ui/radix-select";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { getApiErrorMessage } from "@/lib/api-error";
import { useToast } from "@/providers/toast-provider";
import type { ClassMajor } from "@/types/lms";
import {
  useClassGroups,
  useClassMajors,
  useCreateClassMajor,
  useDeleteClassMajor,
  useUpdateClassMajor,
} from "@/features/academics/use-academics";

type ClassMajorForm = { code: string; name: string; is_active: boolean };
const blankForm = (): ClassMajorForm => ({ code: "", name: "", is_active: true });

export function ClassMajorManager() {
  const majors = useClassMajors();
  const classes = useClassGroups();
  const create = useCreateClassMajor();
  const update = useUpdateClassMajor();
  const remove = useDeleteClassMajor();
  const { success: notifySuccess, error: notifyError } = useToast();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [target, setTarget] = useState<ClassMajor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassMajor | null>(null);
  const [form, setForm] = useState<ClassMajorForm>(blankForm);
  const normalizedSearch = search.trim().toLocaleLowerCase("id");
  const visibleMajors = useMemo(
    () =>
      (majors.data ?? []).filter((major) =>
        `${major.code} ${major.name}`.toLocaleLowerCase("id").includes(normalizedSearch),
      ),
    [majors.data, normalizedSearch],
  );
  const pending = create.isPending || update.isPending;
  const formError = target ? update.error : create.error;
  const deleteError = getApiErrorMessage(remove.error, "Jurusan belum dapat dihapus.");

  function resetMutations() {
    create.reset();
    update.reset();
    remove.reset();
  }

  function openCreate() {
    resetMutations();
    setTarget(null);
    setForm(blankForm());
    setFormOpen(true);
  }

  function openEdit(major: ClassMajor) {
    resetMutations();
    setTarget(major);
    setForm({ code: major.code, name: major.name, is_active: major.is_active });
    setFormOpen(true);
  }

  function closeForm() {
    if (pending) return;
    finishForm();
    resetMutations();
  }

  function finishForm() {
    setFormOpen(false);
    setTarget(null);
    setForm(blankForm());
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = { code: form.code.trim().toUpperCase(), name: form.name.trim() };
    if (target) {
      update.mutate(
        { id: target.id, input: { ...input, is_active: form.is_active } },
        {
          onSuccess: () => {
            finishForm();
            notifySuccess("Jurusan berhasil diperbarui.");
          },
          onError: (error) => notifyError(getApiErrorMessage(error, `Jurusan ${input.code} belum dapat diperbarui. Periksa kode dan nama jurusan.`)),
        },
      );
      return;
    }
    create.mutate(input, {
      onSuccess: () => {
        finishForm();
        notifySuccess("Jurusan berhasil ditambahkan.");
      },
      onError: (error) => notifyError(getApiErrorMessage(error, `Jurusan ${input.code} belum dapat ditambahkan. Periksa apakah kode jurusan sudah digunakan.`)),
    });
  }

  function confirmDelete() {
    if (!deleteTarget || remove.isPending) return;
    remove.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        remove.reset();
        notifySuccess("Jurusan berhasil dihapus.");
      },
      onError: (error) => notifyError(getApiErrorMessage(error, `Jurusan ${deleteTarget.code} tidak dapat dihapus. Pastikan tidak ada kelas yang masih menggunakannya.`)),
    });
  }

  return (
    <section className="space-y-5">
      <DataTableShell>
        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <h2 className="section-title">Jurusan</h2>
            <p className="mt-1 text-sm text-muted">Kelola master jurusan.</p>
          </div>
        </div>
        <FilterBar description="Cari & filter">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <FilterSearch
              label="Cari jurusan"
              placeholder="Cari kode atau nama jurusan…"
              value={search}
              onValueChange={setSearch}
            />
            <Button onClick={openCreate}>
              <Plus aria-hidden="true" size={16} />
              Tambah jurusan
            </Button>
          </div>
        </FilterBar>

      {majors.isLoading ? (
        <p className="p-5 text-sm text-muted" role="status">Memuat jurusan.</p>
      ) : null}
      {majors.isError ? (
        <div className="p-5">
          <ErrorState label="Daftar jurusan belum dapat dimuat." onRetry={() => void majors.refetch()} />
        </div>
      ) : null}
      {!majors.isLoading && !majors.isError && (majors.data ?? []).length === 0 ? (
        <div className="p-5">
          <EmptyState
            title="Belum ada jurusan"
            description="Tambahkan master jurusan agar nama kelas dan pilihan penempatan siswa mengikuti data resmi."
            action={<Button onClick={openCreate}><Plus aria-hidden="true" size={16} />Tambah jurusan</Button>}
          />
        </div>
      ) : null}
      {!majors.isLoading && !majors.isError && (majors.data ?? []).length > 0 && visibleMajors.length === 0 ? (
        <div className="p-5">
          <EmptyState title="Jurusan tidak ditemukan" description="Ubah kata kunci untuk melihat data lainnya." />
        </div>
      ) : null}
      {visibleMajors.length > 0 ? (
        <DataTable caption="Daftar jurusan resmi">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama jurusan</th>
              <th>Status</th>
              <th>Kelas</th>
              <th className="action-column">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {visibleMajors.map((major) => {
              const classCount = (classes.data ?? []).filter(
                (classGroup) => classGroup.major_id === major.id,
              ).length;
              const canCheckUsage = !classes.isLoading && !classes.isError;
              return (
                <tr key={major.id}>
                  <td className="font-semibold">{major.code}</td>
                  <td>{major.name}</td>
                  <td>{major.is_active ? "Aktif" : "Nonaktif"}</td>
                  <td>
                    {classes.isLoading
                      ? "Memuat…"
                      : classes.isError
                        ? "Belum diketahui"
                        : classCount > 0
                          ? `${classCount} kelas`
                          : "Belum digunakan"}
                  </td>
                  <td className="action-column">
                    <div className="record-actions">
                      <ActionButton
                        icon={Pencil}
                        tone="info"
                        label={`Edit jurusan ${major.code}`}
                        onClick={() => openEdit(major)}
                      />
                      <ActionButton
                        icon={Trash2}
                        tone="danger"
                        label={`Hapus jurusan ${major.code}`}
                        disabled={!canCheckUsage || classCount > 0}
                        onClick={() => {
                          resetMutations();
                          setDeleteTarget(major);
                        }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      ) : null}
      </DataTableShell>

      {formOpen ? (
        <FormDialog
          id="class-major-form-dialog"
          icon={GraduationCap}
          eyebrow="Master akademik"
          title={target ? "Edit jurusan" : "Tambah jurusan"}
          description="Kode jurusan menjadi bagian dari nama kelas. Perubahan kode akan memperbarui label kelas terkait tanpa mengganti ID atau relasinya."
          onClose={closeForm}
          dismissible={!pending}
          footer={
            <>
              <Button variant="secondary" onClick={closeForm} disabled={pending}>Batal</Button>
              <Button form="class-major-form" type="submit" disabled={pending}>
                {pending ? "Menyimpan…" : "Simpan"}
              </Button>
            </>
          }
        >
          <form id="class-major-form" className="form-grid" onSubmit={submit}>
            <label className="field-label">
              Kode jurusan
              <input
                className="field-input"
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
                placeholder="Contoh: DKV"
                minLength={2}
                maxLength={16}
                pattern="[A-Za-z0-9]{2,16}"
                required
              />
            </label>
            <label className="field-label">
              Nama jurusan
              <input
                className="field-input"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Nama resmi jurusan"
                minLength={2}
                maxLength={120}
                required
              />
            </label>
            {target ? (
              <label className="field-label md:col-span-2">
                Status jurusan
                <RadixSelectField
                  value={form.is_active ? "active" : "inactive"}
                  onValueChange={(value) => setForm({ ...form, is_active: value === "active" })}
                  placeholder="Pilih status"
                  options={[
                    { value: "active", label: "Aktif — tersedia untuk kelas dan penempatan baru" },
                    { value: "inactive", label: "Nonaktif — kelas dan riwayat tetap tersimpan" },
                  ]}
                />
              </label>
            ) : null}
            {formError ? (
              <p className="feedback-message feedback-message-error md:col-span-2" role="alert">
                {getApiErrorMessage(formError, "Jurusan belum dapat disimpan.")}
              </p>
            ) : null}
          </form>
        </FormDialog>
      ) : null}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) {
            setDeleteTarget(null);
            remove.reset();
          }
        }}
        title="Hapus jurusan?"
        description={
          <>
            <span>Master <strong>{deleteTarget?.code} · {deleteTarget?.name}</strong> akan dihapus.</span>
            <br />
            <span>Jurusan yang sudah digunakan kelas tidak dapat dihapus. Nonaktifkan jurusan jika data kelas atau riwayatnya masih perlu dipertahankan.</span>
          </>
        }
        icon={Trash2}
        intent="danger"
        confirmLabel="Hapus jurusan"
        confirmVariant="danger"
        pendingLabel="Menghapus…"
        pending={remove.isPending}
        confirmDisabled={!deleteTarget || classes.isLoading || classes.isError}
        onConfirm={confirmDelete}
      >
        {remove.isError ? (
          <p className="feedback-message feedback-message-error px-6" role="alert">{deleteError}</p>
        ) : null}
      </ConfirmationDialog>
    </section>
  );
}
