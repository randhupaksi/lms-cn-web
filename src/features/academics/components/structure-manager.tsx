"use client";

import { useState, type FormEvent } from "react";
import { BookOpenCheck, Eye, Pencil, Plus, Trash2, UsersRound } from "lucide-react";
import type { ClassGroup, Subject } from "@/types/lms";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/action-button";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/data-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { RadixSelectField } from "@/components/ui/radix-select";
import { StatusBadge } from "@/components/ui/status-badge";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { getApiErrorMessage } from "@/lib/api-error";
import { useToast } from "@/providers/toast-provider";
import {
  useAcademicData,
  useClassGroupFormOptions,
  useCreateClassGroup,
  useCreateSubject,
  useDeleteClassGroup,
  useDeleteSubject,
  useUpdateClassGroup,
  useUpdateSubject,
} from "@/features/academics/use-academics";

export type AcademicCategory = "classes" | "subjects";
type StructureRecord = ClassGroup | Subject;
type FormState = {
  name: string;
  academic_year_id: string;
  grade_level: number;
  major_id: string;
  class_number: string;
  code: string;
  is_active: boolean;
};
const categoryLabels: Record<AcademicCategory, string> = {
  classes: "Kelas",
  subjects: "Mata pelajaran",
};
const blankForm = (): FormState => ({
  name: "",
  academic_year_id: "", grade_level: 12, major_id: "", class_number: "",
  code: "", is_active: true,
});
const gradeLabels = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export function StructureManager({
  category,
  onOpenClassGroup,
}: {
  category: AcademicCategory;
  onOpenClassGroup?: (classGroupId: string) => void;
}) {
  const data = useAcademicData();
  const { success: notifySuccess, error: notifyError } = useToast();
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
  const [classMajorFilter, setClassMajorFilter] = useState("all");
  const [subjectSearch, setSubjectSearch] = useState("");
  const [subjectSearchField, setSubjectSearchField] = useState("all");
  const [subjectStatusFilter, setSubjectStatusFilter] = useState("all");
  const [form, setForm] = useState<FormState>(blankForm);
  const [notice, setNotice] = useState("");
  const classOptions = useClassGroupFormOptions(form.academic_year_id, category === "classes");

  const rows: StructureRecord[] = category === "classes"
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
        yearName.includes(normalizedClassSearch) ||
        (record.major_code ?? "").toLocaleLowerCase("id").includes(normalizedClassSearch) ||
        String(record.class_number ?? "").includes(normalizedClassSearch);
      return matchesSearch &&
        (classYearFilter === "all" || record.academic_year_id === classYearFilter) &&
        (classGradeFilter === "all" || String(record.grade_level) === classGradeFilter) &&
        (classMajorFilter === "all" || record.major_id === classMajorFilter);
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
  const query = category === "classes" ? data.classes : data.subjects;
  const isPending = createClass.isPending || updateClass.isPending || createSubject.isPending || updateSubject.isPending;
  const activeError = category === "classes"
    ? (target ? updateClass.error : createClass.error)
    : (target ? updateSubject.error : createSubject.error);
  const deleteMutation = category === "classes" ? deleteClass : deleteSubject;

  function resetMutations() {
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
      ...(category === "classes" && "academic_year_id" in record
        ? {
            academic_year_id: record.academic_year_id,
            grade_level: record.grade_level,
            major_id: record.major_id ?? "",
            class_number: record.class_number ? String(record.class_number) : "",
          }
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
      notifySuccess(`${category === "classes" ? `Kelas ${previewName || "pilihan"}` : `Mata pelajaran ${form.code.trim() || form.name.trim() || "baru"}`} berhasil ${target ? "diperbarui" : "ditambahkan"}.`);
      setDialogOpen(false);
      setTarget(null);
    };
    const onError = (error: unknown) => {
      const fallback = category === "classes"
        ? `Kelas belum dapat ${target ? "diperbarui" : "ditambahkan"}. Periksa tahun ajaran, tingkat, jurusan, dan nomor rombel.`
        : `Mata pelajaran ${form.code.trim() || form.name.trim()} belum dapat ${target ? "diperbarui" : "ditambahkan"}. Periksa kode dan nama mata pelajaran.`;
      notifyError(getApiErrorMessage(error, fallback));
    };
    if (category === "classes") {
      const attributes = {
        grade_level: form.grade_level,
        major_id: form.major_id,
        class_number: Number(form.class_number),
      };
      if (target) updateClass.mutate({ id: target.id, input: attributes }, { onSuccess, onError });
      else createClass.mutate({ academic_year_id: form.academic_year_id, ...attributes }, { onSuccess, onError });
    } else {
      const input = { code: form.code.trim(), name: form.name.trim() };
      if (target) updateSubject.mutate({ id: target.id, input: { ...input, is_active: form.is_active } }, { onSuccess, onError });
      else createSubject.mutate(input, { onSuccess, onError });
    }
  }

  function confirmDelete() {
    if (!deleteTarget || deleteMutation.isPending) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => { setNotice(`${categoryLabels[category]} berhasil dihapus.`); notifySuccess(`${categoryLabels[category]} ${deleteTarget.name} berhasil dihapus.`); setDeleteTarget(null); },
      onError: (error) => notifyError(getApiErrorMessage(error, `${categoryLabels[category]} ${deleteTarget.name} tidak dapat dihapus. Periksa apakah data ini masih digunakan.`)),
    });
  }

  const fieldError = activeError
    ? getApiErrorMessage(activeError, `Data ${categoryLabels[category].toLowerCase()} belum dapat disimpan.`)
    : null;
  const deleteError = deleteMutation.isError
    ? getApiErrorMessage(deleteMutation.error, "Data belum dapat dihapus karena masih digunakan.")
    : null;
  const Icon = category === "classes" ? UsersRound : BookOpenCheck;
  const classGrades = [...new Set((data.classes.data ?? []).map((group) => group.grade_level))].sort((a, b) => a - b);
  const targetClass = category === "classes" && target && "academic_year_id" in target ? target : null;
  const currentInactiveMajor = targetClass?.major_id
    ? data.majors.data?.find((major) => major.id === targetClass.major_id && !major.is_active)
    : undefined;
  const formMajors = [
    ...(classOptions.data?.majors ?? []),
    ...(currentInactiveMajor ? [currentInactiveMajor] : []),
  ];
  const selectedMajor = formMajors.find((major) => major.id === form.major_id);
  const previewName = selectedMajor && form.class_number && Number(form.class_number) > 0
    ? `${gradeLabels[form.grade_level] ?? ""} ${selectedMajor.code} ${Number(form.class_number)}`.trim()
    : "";
  const hasClassNumber = Boolean(form.class_number && Number(form.class_number) > 0);
  const hasCompletePreview = Boolean(
    form.academic_year_id && gradeLabels[form.grade_level] && selectedMajor && hasClassNumber,
  );
  const previewHint = !form.academic_year_id
    ? "Pilih tahun ajaran."
    : !gradeLabels[form.grade_level]
      ? "Pilih tingkat kelas."
      : !selectedMajor && !hasClassNumber
        ? "Pilih jurusan dan isi nomor rombel."
        : !selectedMajor
          ? "Pilih jurusan."
          : "Isi nomor rombel.";
  const selectedYearName = data.years.data?.find(
    (year) => year.id === form.academic_year_id,
  )?.name;
  const currentInactiveMajorPreserved = Boolean(
    targetClass?.major_id && targetClass.major_id === form.major_id && currentInactiveMajor,
  );
  const isLegacyClassWithoutAvailableNumbers = Boolean(
    targetClass && !targetClass.class_number && classOptions.data?.class_numbers.length === 0,
  );
  const classFormInvalid = category === "classes" && (
    !form.academic_year_id || !form.major_id || !form.class_number ||
    !formMajors.some((major) => major.id === form.major_id) ||
    Boolean(selectedMajor && !selectedMajor.is_active && !currentInactiveMajorPreserved) ||
    Boolean(target && !isLegacyClassWithoutAvailableNumbers && !classOptions.data?.class_numbers.includes(Number(form.class_number)))
  );

  return (
    <section className="space-y-5">
      <DataTableShell>
        {notice ? <p className="feedback-message feedback-message-success px-4 pt-4" role="status">{notice}</p> : null}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <h2 className="section-title">{categoryLabels[category]}</h2>
            <p className="mt-1 text-sm text-muted">Kelola data yang menjadi dasar course.</p>
          </div>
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
                    ...classGrades.map((grade) => ({ value: String(grade), label: `Tingkat ${gradeLabels[grade] ?? grade}` })),
                  ]}
                />
              </label>,
              <label className="field-label" key="major">
                Jurusan
                <RadixSelectField
                  ariaLabel="Filter jurusan kelas"
                  value={classMajorFilter}
                  onValueChange={setClassMajorFilter}
                  placeholder="Semua jurusan"
                  searchable
                  options={[
                    { value: "all", label: "Semua jurusan" },
                    ...(data.majors.data ?? []).map((major) => ({ value: major.id, label: `${major.code} · ${major.name}${major.is_active ? "" : " · Nonaktif"}` })),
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
              {category === "classes" ? <><th>Tingkat</th><th>Jurusan</th><th>Nomor rombel</th><th>Tahun ajaran</th></> : null}
              {category === "subjects" ? <><th>Nama mata pelajaran</th><th>Status</th></> : null}
              <th className="action-column">Aksi</th>
            </tr></thead>
            <tbody>{visibleRows.map((record) => (
              <tr key={record.id}>
                {category === "subjects" && "code" in record ? <td className="font-semibold">{record.code}</td> : <td className="font-semibold">{record.name}</td>}
                {category === "classes" && "academic_year_id" in record ? <>
                  <td>{gradeLabels[record.grade_level] ?? record.grade_level}</td>
                  <td>{record.major_code || <span className="text-muted">Belum dipetakan</span>}</td>
                  <td>{record.class_number ?? <span className="text-muted">—</span>}</td>
                  <td>{parentYearName(record.academic_year_id)}</td>
                </> : null}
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
          description={category === "classes" ? "Pilih atribut kelas. Nama kelas dibuat otomatis dan relasi akademik tetap memakai ID yang sama." : "Perubahan akan langsung digunakan pada pilihan course terkait."}
          onClose={closeForm}
          dismissible={!isPending}
          footer={<><Button variant="secondary" onClick={closeForm} disabled={isPending}>Batal</Button><Button form="academic-structure-form" type="submit" disabled={isPending || classOptions.isLoading || classOptions.isError || classFormInvalid || (category === "classes" && !target && !data.years.data?.length)}>{isPending ? "Menyimpan." : "Simpan"}</Button></>}
        >
          <form id="academic-structure-form" className="form-grid" onSubmit={handleSubmit}>
            {category === "classes" ? <>
              {target ? <div className="md:col-span-2"><span className="field-label">Tahun ajaran</span><p className="mt-2 text-sm">{parentYearName(form.academic_year_id)}</p></div> : data.years.data?.length ? <label className="field-label md:col-span-2">Tahun ajaran<RadixSelectField value={form.academic_year_id} onValueChange={(academic_year_id) => setForm({ ...form, academic_year_id })} placeholder="Pilih tahun ajaran" options={data.years.data.map((year) => ({ value: year.id, label: year.name }))} /></label> : <p className="md:col-span-2 text-sm text-muted">Tambahkan tahun ajaran terlebih dahulu sebelum membuat kelas.</p>}
              <label className="field-label">Tingkat kelas<RadixSelectField value={String(form.grade_level)} onValueChange={(value) => setForm({ ...form, grade_level: Number(value) })} placeholder="Pilih tingkat" options={Array.from({ length: 12 }, (_, index) => index + 1).map((grade) => ({ value: String(grade), label: gradeLabels[grade] }))} /></label>
              <label className="field-label">Jurusan<RadixSelectField value={form.major_id} onValueChange={(major_id) => setForm({ ...form, major_id })} placeholder={classOptions.isLoading ? "Memuat jurusan…" : "Pilih jurusan"} searchable options={formMajors.map((major) => ({ value: major.id, label: `${major.code} · ${major.name}${major.is_active ? "" : " · Nonaktif"}` }))} /></label>
              <label className="field-label">
                Nomor rombel
                {target && !isLegacyClassWithoutAvailableNumbers ? (
                  <RadixSelectField
                    value={form.class_number}
                    onValueChange={(class_number) => setForm({ ...form, class_number })}
                    placeholder="Pilih nomor tersimpan"
                    options={(classOptions.data?.class_numbers ?? []).map((number) => ({ value: String(number), label: String(number) }))}
                  />
                ) : (
                  <input
                    className="field-input"
                    type="number"
                    min={1}
                    step={1}
                    value={form.class_number}
                    onChange={(event) => setForm({ ...form, class_number: event.target.value })}
                    placeholder="Contoh: 2"
                    required
                  />
                )}
                {isLegacyClassWithoutAvailableNumbers ? (
                  <span className="text-xs text-muted" role="status">
                    Belum ada nomor rombel tersimpan pada tahun ajaran ini. Isi nomor yang benar; server akan menolak kombinasi yang sudah digunakan.
                  </span>
                ) : null}
              </label>
              <div className="md:col-span-2 flex min-w-0 items-start gap-3 rounded-xl border border-primary/20 bg-primary-soft p-4" aria-live="polite">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-primary/20 bg-card text-primary">
                  <UsersRound size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">Pratinjau kelas</p>
                  {hasCompletePreview ? (
                    <p className="mt-1 break-words text-xl font-bold leading-snug text-foreground">{previewName}</p>
                  ) : (
                    <p className="mt-1 text-sm text-muted">{previewHint}</p>
                  )}
                  {selectedYearName ? <p className="mt-1 text-xs text-muted">{selectedYearName}</p> : null}
                </div>
              </div>
              {targetClass && (!targetClass.major_id || !targetClass.class_number) ? <p className="md:col-span-2 text-sm text-muted">Kelas lama ini belum memiliki struktur jurusan dan rombel yang dapat dipetakan dengan jelas. Pilih atributnya untuk memperbarui nama pada record yang sama.</p> : null}
              {classOptions.isError ? <p className="md:col-span-2 text-sm text-danger" role="alert">Pilihan jurusan dan nomor rombel belum dapat dimuat. Tutup lalu buka kembali formulir.</p> : null}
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
        description={<><span>Data <strong>{deleteTarget?.name}</strong> akan dihapus.</span><br /><span>{category === "classes" ? "Kelas yang masih memiliki course, penempatan siswa, atau wali kelas tidak dapat dihapus." : "Mata pelajaran yang masih digunakan oleh course tidak dapat dihapus."}</span></>}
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
