"use client";

import { useState, type FormEvent } from "react";
import { BookOpenCheck, CalendarDays, Eye, Pencil, Plus, Trash2, UsersRound } from "lucide-react";
import type { AcademicYear, ClassGroup, Subject } from "@/types/lms";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/action-button";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/data-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { DatePickerField } from "@/components/ui/date-picker";
import { RadixSelectField } from "@/components/ui/radix-select";
import { StatusBadge } from "@/components/ui/status-badge";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useAcademicData,
  useCreateAcademicYear,
  useCreateClassGroup,
  useCreateSubject,
  useDeleteAcademicYear,
  useDeleteClassGroup,
  useDeleteSubject,
  useUpdateAcademicYear,
  useUpdateClassGroup,
  useUpdateSubject,
} from "@/features/academics/use-academics";

export type AcademicCategory = "years" | "classes" | "subjects";
type StructureRecord = AcademicYear | ClassGroup | Subject;
type FormState = {
  name: string;
  starts_on: string;
  ends_on: string;
  status: "active" | "inactive";
  academic_year_id: string;
  grade_level: number;
  code: string;
  is_active: boolean;
};
const categoryLabels: Record<AcademicCategory, string> = {
  years: "Tahun ajaran",
  classes: "Kelas",
  subjects: "Mata pelajaran",
};
const blankForm = (): FormState => ({
  name: "", starts_on: "", ends_on: "", status: "active",
  academic_year_id: "", grade_level: 12, code: "", is_active: true,
});

export function StructureManager({
  category,
  onCategoryChange,
  onOpenClassGroup,
}: {
  category: AcademicCategory;
  onCategoryChange: (category: AcademicCategory) => void;
  onOpenClassGroup?: (classGroupId: string) => void;
}) {
  const data = useAcademicData();
  const createYear = useCreateAcademicYear();
  const updateYear = useUpdateAcademicYear();
  const deleteYear = useDeleteAcademicYear();
  const createClass = useCreateClassGroup();
  const updateClass = useUpdateClassGroup();
  const deleteClass = useDeleteClassGroup();
  const createSubject = useCreateSubject();
  const updateSubject = useUpdateSubject();
  const deleteSubject = useDeleteSubject();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [target, setTarget] = useState<StructureRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StructureRecord | null>(null);
  const [classSearch, setClassSearch] = useState("");
  const [classYearFilter, setClassYearFilter] = useState("all");
  const [classGradeFilter, setClassGradeFilter] = useState("all");
  const [subjectSearch, setSubjectSearch] = useState("");
  const [subjectSearchField, setSubjectSearchField] = useState("all");
  const [subjectStatusFilter, setSubjectStatusFilter] = useState("all");
  const [form, setForm] = useState<FormState>(blankForm);
  const [notice, setNotice] = useState("");

  const rows: StructureRecord[] = category === "years"
    ? data.years.data ?? []
    : category === "classes"
      ? data.classes.data ?? []
      : data.subjects.data ?? [];
  const parentYearName = (id: string) => data.years.data?.find((year) => year.id === id)?.name ?? "Tahun ajaran tidak ditemukan";
  const normalizedClassSearch = classSearch.trim().toLocaleLowerCase("id");
  const normalizedSubjectSearch = subjectSearch.trim().toLocaleLowerCase("id");
  const visibleRows = rows.filter((record) => {
    if (category === "classes" && "academic_year_id" in record) {
      const yearName = parentYearName(record.academic_year_id).toLocaleLowerCase("id");
      const matchesSearch = !normalizedClassSearch ||
        record.name.toLocaleLowerCase("id").includes(normalizedClassSearch) ||
        yearName.includes(normalizedClassSearch);
      return matchesSearch &&
        (classYearFilter === "all" || record.academic_year_id === classYearFilter) &&
        (classGradeFilter === "all" || String(record.grade_level) === classGradeFilter);
    }
    if (category === "subjects" && "code" in record) {
      const matchesSearch = !normalizedSubjectSearch ||
        (subjectSearchField !== "code" && record.name.toLocaleLowerCase("id").includes(normalizedSubjectSearch)) ||
        (subjectSearchField !== "name" && record.code.toLocaleLowerCase("id").includes(normalizedSubjectSearch));
      const matchesStatus = subjectStatusFilter === "all" ||
        (subjectStatusFilter === "active" ? record.is_active !== false : record.is_active === false);
      return matchesSearch && matchesStatus;
    }
    return true;
  });
  const query = category === "years" ? data.years : category === "classes" ? data.classes : data.subjects;
  const isPending = createYear.isPending || updateYear.isPending || createClass.isPending || updateClass.isPending || createSubject.isPending || updateSubject.isPending;
  const activeError = category === "years"
    ? (target ? updateYear.error : createYear.error)
    : category === "classes"
      ? (target ? updateClass.error : createClass.error)
      : (target ? updateSubject.error : createSubject.error);
  const deleteMutation = category === "years" ? deleteYear : category === "classes" ? deleteClass : deleteSubject;

  function resetMutations() {
    createYear.reset(); updateYear.reset(); deleteYear.reset();
    createClass.reset(); updateClass.reset(); deleteClass.reset();
    createSubject.reset(); updateSubject.reset(); deleteSubject.reset();
  }

  function openCreate() {
    resetMutations();
    setNotice("");
    setTarget(null);
    const activeYears = (data.years.data ?? []).filter((year) => year.status === "active");
    setForm({
      ...blankForm(),
      ...(category === "classes" && activeYears.length === 1
        ? { academic_year_id: activeYears[0].id }
        : {}),
    });
    setDialogOpen(true);
  }

  function openEdit(record: StructureRecord) {
    resetMutations();
    setNotice("");
    setTarget(record);
    setForm({
      ...blankForm(),
      name: record.name,
      ...(category === "years" && "starts_on" in record
        ? { starts_on: record.starts_on.slice(0, 10), ends_on: record.ends_on.slice(0, 10), status: record.status }
        : {}),
      ...(category === "classes" && "academic_year_id" in record
        ? { academic_year_id: record.academic_year_id, grade_level: record.grade_level }
        : {}),
      ...(category === "subjects" && "code" in record ? { code: record.code, is_active: record.is_active ?? true } : {}),
    });
    setDialogOpen(true);
  }

  function closeForm() {
    if (isPending) return;
    setDialogOpen(false);
    setTarget(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    const onSuccess = () => {
      setNotice(`${categoryLabels[category]} berhasil ${target ? "diperbarui" : "ditambahkan"}.`);
      setDialogOpen(false);
      setTarget(null);
    };
    if (category === "years") {
      const input = { name: form.name.trim(), starts_on: form.starts_on, ends_on: form.ends_on, status: form.status };
      if (target) updateYear.mutate({ id: target.id, input }, { onSuccess });
      else createYear.mutate(input, { onSuccess });
    } else if (category === "classes") {
      const input = { academic_year_id: form.academic_year_id, name: form.name.trim(), grade_level: form.grade_level };
      if (target) updateClass.mutate({ id: target.id, input: { name: input.name, grade_level: input.grade_level } }, { onSuccess });
      else createClass.mutate(input, { onSuccess });
    } else {
      const input = { code: form.code.trim(), name: form.name.trim() };
      if (target) updateSubject.mutate({ id: target.id, input: { ...input, is_active: form.is_active } }, { onSuccess });
      else createSubject.mutate(input, { onSuccess });
    }
  }

  function confirmDelete() {
    if (!deleteTarget || deleteMutation.isPending) return;
    deleteMutation.mutate(deleteTarget.id, { onSuccess: () => { setNotice(`${categoryLabels[category]} berhasil dihapus.`); setDeleteTarget(null); } });
  }

  const fieldError = activeError
    ? getApiErrorMessage(activeError, `Data ${categoryLabels[category].toLowerCase()} belum dapat disimpan.`)
    : null;
  const deleteError = deleteMutation.isError
    ? getApiErrorMessage(deleteMutation.error, "Data belum dapat dihapus karena masih digunakan.")
    : null;
  const Icon = category === "years" ? CalendarDays : category === "classes" ? UsersRound : BookOpenCheck;
  const classGrades = [...new Set((data.classes.data ?? []).map((group) => group.grade_level))].sort((a, b) => a - b);

  return (
    <section className="space-y-5">
      <div className="view-switcher" role="group" aria-label="Kategori struktur akademik">
        {(["years", "classes", "subjects"] as const).map((key) => (
          <button key={key} type="button" className={category === key ? "view-switcher-active" : ""} aria-pressed={category === key} onClick={() => onCategoryChange(key)}>
            {categoryLabels[key]}
          </button>
        ))}
      </div>
      <DataTableShell>
        {notice ? <p className="feedback-message feedback-message-success px-4 pt-4" role="status">{notice}</p> : null}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <h2 className="section-title">{categoryLabels[category]}</h2>
            <p className="mt-1 text-sm text-muted">Kelola data yang menjadi dasar course.</p>
          </div>
          {category === "years" ? <Button onClick={openCreate}><Plus aria-hidden="true" size={16} />Tambah {categoryLabels[category].toLowerCase()}</Button> : null}
        </div>
        {category === "classes" ? (
          <FilterBar
            search={
              <FilterSearch
                label="Cari kelas"
                placeholder="Cari nama kelas atau tahun ajaran…"
                value={classSearch}
                onValueChange={setClassSearch}
              />
            }
            actions={<Button onClick={openCreate}><Plus aria-hidden="true" size={16} />Tambah kelas</Button>}
            filters={[
              <label className="field-label" key="year">
                Tahun ajaran
                <RadixSelectField
                  ariaLabel="Filter tahun ajaran kelas"
                  value={classYearFilter}
                  onValueChange={setClassYearFilter}
                  placeholder="Semua tahun ajaran"
                  searchable
                  options={[
                    { value: "all", label: "Semua tahun ajaran" },
                    ...(data.years.data ?? []).map((year) => ({ value: year.id, label: year.name })),
                  ]}
                />
              </label>,
              <label className="field-label" key="grade">
                Tingkat
                <RadixSelectField
                  ariaLabel="Filter tingkat kelas"
                  value={classGradeFilter}
                  onValueChange={setClassGradeFilter}
                  placeholder="Semua tingkat"
                  options={[
                    { value: "all", label: "Semua tingkat" },
                    ...classGrades.map((grade) => ({ value: String(grade), label: `Tingkat ${grade}` })),
                  ]}
                />
              </label>,
            ]}
          />
        ) : null}
        {category === "subjects" ? (
          <FilterBar
            search={
              <FilterSearch
                label="Cari mata pelajaran"
                placeholder={subjectSearchField === "code" ? "Cari kode mata pelajaran…" : subjectSearchField === "name" ? "Cari nama mata pelajaran…" : "Cari nama atau kode mata pelajaran…"}
                value={subjectSearch}
                onValueChange={setSubjectSearch}
              />
            }
            actions={<Button onClick={openCreate}><Plus aria-hidden="true" size={16} />Tambah mata pelajaran</Button>}
            filters={[
              <label className="field-label" key="status">
                Status
                <RadixSelectField
                  ariaLabel="Filter status mata pelajaran"
                  value={subjectStatusFilter}
                  onValueChange={setSubjectStatusFilter}
                  placeholder="Semua status"
                  options={[
                    { value: "all", label: "Semua status" },
                    { value: "active", label: "Aktif" },
                    { value: "inactive", label: "Nonaktif" },
                  ]}
                />
              </label>,
              <label className="field-label" key="search-field">
                Cari berdasarkan
                <RadixSelectField
                  ariaLabel="Bidang pencarian mata pelajaran"
                  value={subjectSearchField}
                  onValueChange={setSubjectSearchField}
                  placeholder="Nama dan kode"
                  options={[
                    { value: "all", label: "Nama dan kode" },
                    { value: "name", label: "Nama" },
                    { value: "code", label: "Kode" },
                  ]}
                />
              </label>,
            ]}
          />
        ) : null}
        {query.isLoading ? <p className="p-5 text-sm text-muted" role="status">Memuat {categoryLabels[category].toLowerCase()}.</p> : null}
        {query.isError ? <div className="p-5"><ErrorState label={`${categoryLabels[category]} belum dapat dimuat.`} onRetry={() => void query.refetch()} /></div> : null}
        {!query.isLoading && !query.isError && rows.length === 0 ? (
          <div className="p-5"><EmptyState title={`Belum ada ${categoryLabels[category].toLowerCase()}`} description="Tambahkan data untuk mulai menyusun struktur akademik." /></div>
        ) : null}
        {!query.isLoading && !query.isError && rows.length > 0 && visibleRows.length === 0 ? (
          <div className="p-5"><EmptyState title={`${categoryLabels[category]} tidak ditemukan`} description="Ubah kata kunci atau filter untuk melihat data lainnya." /></div>
        ) : null}
        {visibleRows.length > 0 ? (
          <DataTable caption={`Daftar ${categoryLabels[category].toLowerCase()}`}>
            <thead><tr>
              <th>{category === "subjects" ? "Kode" : "Nama"}</th>
              {category === "years" ? <><th>Periode</th><th>Status</th></> : null}
              {category === "classes" ? <><th>Tingkat</th><th>Tahun ajaran</th></> : null}
              {category === "subjects" ? <><th>Nama mata pelajaran</th><th>Status</th></> : null}
              <th className="action-column">Aksi</th>
            </tr></thead>
            <tbody>{visibleRows.map((record) => (
              <tr key={record.id}>
                {category === "subjects" && "code" in record ? <td className="font-semibold">{record.code}</td> : <td className="font-semibold">{record.name}</td>}
                {category === "years" && "starts_on" in record ? <><td>{record.starts_on.slice(0, 10)} – {record.ends_on.slice(0, 10)}</td><td>{record.status === "active" ? "Aktif" : "Nonaktif"}</td></> : null}
                {category === "classes" && "academic_year_id" in record ? <><td>{record.grade_level}</td><td>{parentYearName(record.academic_year_id)}</td></> : null}
                {category === "subjects" && "code" in record ? <><td>{record.name}</td><td><StatusBadge tone={record.is_active === false ? "neutral" : "success"}>{record.is_active === false ? "Nonaktif" : "Aktif"}</StatusBadge></td></> : null}
                <td className="action-column"><div className="record-actions">
                  {category === "classes" && onOpenClassGroup ? <ActionButton icon={Eye} tone="success" label={`Buka detail ${record.name}`} onClick={() => onOpenClassGroup(record.id)} /> : null}
                  <ActionButton icon={Pencil} tone="info" label={`Edit ${record.name}`} onClick={() => openEdit(record)} />
                  <ActionButton icon={Trash2} tone="danger" label={`Hapus ${record.name}`} onClick={() => { resetMutations(); setDeleteTarget(record); }} />
                </div></td>
              </tr>
            ))}</tbody>
          </DataTable>
        ) : null}
      </DataTableShell>

      {dialogOpen ? (
        <FormDialog
          id="academic-structure-form-dialog"
          icon={Icon}
          eyebrow={target ? "Edit data" : "Data baru"}
          title={`${target ? "Edit" : "Tambah"} ${categoryLabels[category].toLowerCase()}`}
          description="Perubahan akan langsung digunakan pada pilihan course terkait."
          onClose={closeForm}
          dismissible={!isPending}
          footer={<><Button variant="secondary" onClick={closeForm} disabled={isPending}>Batal</Button><Button form="academic-structure-form" type="submit" disabled={isPending || (category === "classes" && !target && (!data.years.data?.length || !form.academic_year_id))}>{isPending ? "Menyimpan." : "Simpan"}</Button></>}
        >
          <form id="academic-structure-form" className="form-grid" onSubmit={handleSubmit}>
            {category === "years" ? <>
              <label className="field-label md:col-span-2">Nama tahun ajaran<input className="field-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Contoh: 2026/2027" maxLength={80} required /></label>
              <label className="field-label">Mulai<DatePickerField label="Mulai tahun ajaran" value={form.starts_on} onChange={(starts_on) => setForm({ ...form, starts_on })} required /></label>
              <label className="field-label">Selesai<DatePickerField label="Selesai tahun ajaran" value={form.ends_on} onChange={(ends_on) => setForm({ ...form, ends_on })} required /></label>
              <label className="field-label md:col-span-2">Status<RadixSelectField value={form.status} onValueChange={(status) => setForm({ ...form, status: status as FormState["status"] })} placeholder="Pilih status" options={[{ value: "active", label: "Aktif" }, { value: "inactive", label: "Nonaktif" }]} /></label>
            </> : null}
            {category === "classes" ? <>
              {target ? <div className="md:col-span-2"><span className="field-label">Tahun ajaran</span><p className="mt-2 text-sm">{parentYearName(form.academic_year_id)}</p></div> : data.years.data?.length ? <label className="field-label md:col-span-2">Tahun ajaran<RadixSelectField value={form.academic_year_id} onValueChange={(academic_year_id) => setForm({ ...form, academic_year_id })} placeholder="Pilih tahun ajaran" options={data.years.data.map((year) => ({ value: year.id, label: year.name }))} /></label> : <p className="md:col-span-2 text-sm text-muted">Tambahkan tahun ajaran terlebih dahulu sebelum membuat kelas.</p>}
              <label className="field-label">Nama kelas<input className="field-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Contoh: X IPA 1" maxLength={80} required /></label>
              <label className="field-label">Tingkat<input className="field-input" type="number" min={1} max={12} value={form.grade_level} onChange={(event) => setForm({ ...form, grade_level: Number(event.target.value) })} required /></label>
            </> : null}
            {category === "subjects" ? <>
              <label className="field-label">Kode<input className="field-input" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="Contoh: MAT" maxLength={32} required /></label>
              <label className="field-label">Nama<input className="field-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Contoh: Matematika Terapan" maxLength={120} required /></label>
              {target ? <label className="field-label md:col-span-2">Status mata pelajaran<RadixSelectField value={form.is_active ? "active" : "inactive"} onValueChange={(value) => setForm({ ...form, is_active: value === "active" })} placeholder="Pilih status" options={[{ value: "active", label: "Aktif — tersedia untuk course dan jadwal baru" }, { value: "inactive", label: "Nonaktif — tersimpan, tidak untuk jadwal baru" }]} /></label> : null}
            </> : null}
            {fieldError ? <p className="feedback-message feedback-message-error md:col-span-2" role="alert">{fieldError}</p> : null}
          </form>
        </FormDialog>
      ) : null}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => { if (!open && !deleteMutation.isPending) { setDeleteTarget(null); deleteMutation.reset(); } }}
        title={`Hapus ${categoryLabels[category].toLowerCase()}?`}
        description={<><span>Data <strong>{deleteTarget?.name}</strong> akan dihapus.</span><br /><span>{category === "years" ? "Tahun ajaran yang masih memiliki kelas atau course tidak dapat dihapus. Nonaktifkan jika masih perlu disimpan." : "Data yang masih digunakan oleh course tidak dapat dihapus."}</span></>}
        icon={Trash2}
        intent="danger"
        confirmLabel="Hapus"
        confirmVariant="danger"
        pendingLabel="Menghapus."
        pending={deleteMutation.isPending}
        onConfirm={confirmDelete}
      >
        {deleteError ? <p className="feedback-message feedback-message-error px-6" role="alert">{deleteError}</p> : null}
      </ConfirmationDialog>
    </section>
  );
}
