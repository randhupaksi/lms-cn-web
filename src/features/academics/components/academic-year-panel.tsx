"use client";

import { useState, type FormEvent } from "react";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { EmptyState, ErrorState } from "@/components/data-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { DataTable } from "@/components/ui/data-table";
import { DatePickerField } from "@/components/ui/date-picker";
import { RadixSelectField } from "@/components/ui/radix-select";
import { getApiErrorMessage } from "@/lib/api-error";
import { useToast } from "@/providers/toast-provider";
import type { AcademicYear } from "@/types/lms";
import {
  useAcademicYears,
  useCreateAcademicYear,
  useDeleteAcademicYear,
  useUpdateAcademicYear,
} from "@/features/academics/use-academics";

type AcademicYearForm = {
  name: string;
  starts_on: string;
  ends_on: string;
  status: AcademicYear["status"];
};
const blankForm = (): AcademicYearForm => ({
  name: "",
  starts_on: "",
  ends_on: "",
  status: "active",
});

export function AcademicYearPanel() {
  const years = useAcademicYears();
  const create = useCreateAcademicYear();
  const update = useUpdateAcademicYear();
  const remove = useDeleteAcademicYear();
  const { success: notifySuccess, error: notifyError } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [target, setTarget] = useState<AcademicYear | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AcademicYear | null>(null);
  const [form, setForm] = useState<AcademicYearForm>(blankForm);
  const pending = create.isPending || update.isPending;
  const formError = target ? update.error : create.error;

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

  function openEdit(year: AcademicYear) {
    resetMutations();
    setTarget(year);
    setForm({
      name: year.name,
      starts_on: year.starts_on.slice(0, 10),
      ends_on: year.ends_on.slice(0, 10),
      status: year.status,
    });
    setFormOpen(true);
  }

  function finishForm() {
    setFormOpen(false);
    setTarget(null);
    setForm(blankForm());
  }

  function closeForm() {
    if (pending) return;
    finishForm();
    resetMutations();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = {
      name: form.name.trim(),
      starts_on: form.starts_on,
      ends_on: form.ends_on,
      status: form.status,
    };
    const options = {
      onSuccess: () => {
        finishForm();
        notifySuccess(target ? "Tahun ajaran berhasil diperbarui." : "Tahun ajaran berhasil ditambahkan.");
      },
      onError: (error: unknown) => notifyError(getApiErrorMessage(error, `Tahun ajaran ${input.name} belum dapat ${target ? "diperbarui" : "ditambahkan"}. Periksa nama periode dan rentang tanggalnya.`)),
    };
    if (target) {
      update.mutate({ id: target.id, input }, options);
      return;
    }
    create.mutate(input, options);
  }

  function confirmDelete() {
    if (!deleteTarget || remove.isPending) return;
    remove.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        remove.reset();
        notifySuccess("Tahun ajaran berhasil dihapus.");
      },
      onError: (error) => notifyError(getApiErrorMessage(error, `Tahun ajaran ${deleteTarget.name} tidak dapat dihapus. Pastikan tidak ada kelas atau course yang masih menggunakannya.`)),
    });
  }

  return (
    <section className="space-y-4 border-t border-border pt-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Periode akademik</p>
          <h3 className="section-title">Tahun ajaran</h3>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Periode tetap dikelola terpisah dari mata pelajaran. Tahun yang masih memiliki kelas atau course tidak dapat dihapus.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus aria-hidden="true" size={16} />
          Tambah tahun ajaran
        </Button>
      </header>

      {years.isLoading ? (
        <p className="p-5 text-sm text-muted" role="status">Memuat tahun ajaran.</p>
      ) : null}
      {years.isError ? (
        <div className="p-5">
          <ErrorState label="Daftar tahun ajaran belum dapat dimuat." onRetry={() => void years.refetch()} />
        </div>
      ) : null}
      {!years.isLoading && !years.isError && (years.data ?? []).length === 0 ? (
        <div className="p-5">
          <EmptyState
            title="Belum ada tahun ajaran"
            description="Tambahkan periode akademik sebelum membuat kelas atau course."
            action={<Button onClick={openCreate}><Plus aria-hidden="true" size={16} />Tambah tahun ajaran</Button>}
          />
        </div>
      ) : null}
      {!years.isLoading && !years.isError && (years.data ?? []).length > 0 ? (
        <DataTable caption="Daftar tahun ajaran">
          <thead>
            <tr>
              <th>Nama tahun ajaran</th>
              <th>Periode</th>
              <th>Status</th>
              <th className="action-column">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {(years.data ?? []).map((year) => (
              <tr key={year.id}>
                <td className="font-semibold">{year.name}</td>
                <td>{year.starts_on.slice(0, 10)} – {year.ends_on.slice(0, 10)}</td>
                <td>{year.status === "active" ? "Aktif" : "Nonaktif"}</td>
                <td>
                  <div className="flex items-center justify-end gap-2">
                    <ActionButton icon={Pencil} tone="info" label={`Edit ${year.name}`} onClick={() => openEdit(year)} />
                    <ActionButton
                      icon={Trash2}
                      tone="danger"
                      label={`Hapus ${year.name}`}
                      onClick={() => {
                        resetMutations();
                        setDeleteTarget(year);
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      ) : null}

      {formOpen ? (
        <FormDialog
          id="academic-year-form-dialog"
          icon={CalendarDays}
          eyebrow="Periode akademik"
          title={target ? "Edit tahun ajaran" : "Tambah tahun ajaran"}
          description="Tahun ajaran menjadi konteks kelas dan course. Perubahan tidak mengganti ID periode."
          onClose={closeForm}
          dismissible={!pending}
          footer={
            <>
              <Button variant="secondary" onClick={closeForm} disabled={pending}>Batal</Button>
              <Button form="academic-year-form" type="submit" disabled={pending}>
                {pending ? "Menyimpan…" : "Simpan"}
              </Button>
            </>
          }
        >
          <form id="academic-year-form" className="form-grid" onSubmit={submit}>
            <label className="field-label md:col-span-2">
              Nama tahun ajaran
              <input
                className="field-input"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Contoh: 2026/2027"
                maxLength={80}
                required
              />
            </label>
            <label className="field-label">
              Mulai
              <DatePickerField label="Mulai tahun ajaran" value={form.starts_on} onChange={(starts_on) => setForm({ ...form, starts_on })} required />
            </label>
            <label className="field-label">
              Selesai
              <DatePickerField label="Selesai tahun ajaran" value={form.ends_on} onChange={(ends_on) => setForm({ ...form, ends_on })} required />
            </label>
            <label className="field-label md:col-span-2">
              Status
              <RadixSelectField
                value={form.status}
                onValueChange={(status) => setForm({ ...form, status: status as AcademicYearForm["status"] })}
                placeholder="Pilih status"
                options={[
                  { value: "active", label: "Aktif" },
                  { value: "inactive", label: "Nonaktif" },
                ]}
              />
            </label>
            {formError ? (
              <p className="feedback-message feedback-message-error md:col-span-2" role="alert">
                {getApiErrorMessage(formError, "Tahun ajaran belum dapat disimpan.")}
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
        title="Hapus tahun ajaran?"
        description={
          <>
            <span>Periode <strong>{deleteTarget?.name}</strong> akan dihapus.</span>
            <br />
            <span>Tahun ajaran yang masih memiliki kelas atau course tidak dapat dihapus. Nonaktifkan jika periode atau riwayatnya masih diperlukan.</span>
          </>
        }
        icon={Trash2}
        intent="danger"
        confirmLabel="Hapus"
        confirmVariant="danger"
        pendingLabel="Menghapus…"
        pending={remove.isPending}
        onConfirm={confirmDelete}
      >
        {remove.isError ? (
          <p className="feedback-message feedback-message-error px-6" role="alert">
            {getApiErrorMessage(remove.error, "Tahun ajaran belum dapat dihapus.")}
          </p>
        ) : null}
      </ConfirmationDialog>
    </section>
  );
}
