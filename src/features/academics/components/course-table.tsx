"use client";
import { useState, type FormEvent } from "react";
import { BookOpenCheck, CalendarDays, Pencil, Plus, Trash2, UsersRound, type LucideIcon } from "lucide-react";
import type { Course } from "@/types/lms";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { ActionButton } from "@/components/ui/action-button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState } from "@/components/data-state";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import { useAcademicData, useCourses, useCreateCourse, useDeleteCourse, useUpdateCourse } from "@/features/academics/use-academics";
import { FilterBar } from "@/components/ui/filter-bar";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { RadixSelectField } from "@/components/ui/radix-select";
import { getApiErrorMessage } from "@/lib/api-error";
const PAGE_SIZE = 20;
type CourseForm = { name: string; academic_year_id: string; class_group_id: string; subject_id: string; status: "active" | "archived" };
export function CourseTable({
  onManageMembers,
  onManageStructure,
}: {
  onManageMembers?: (courseId: string) => void;
  onManageStructure?: (category: "years" | "classes" | "subjects") => void;
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<CourseForm>({ name: "", academic_year_id: "", class_group_id: "", subject_id: "", status: "active" });
  const academic = useAcademicData();
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const deleteCourse = useDeleteCourse();
  const courses = useCourses({ search, page, per_page: PAGE_SIZE });
  const isPending = createCourse.isPending || updateCourse.isPending;
  const activeError = editing ? updateCourse.error : createCourse.error;
  const availableClasses = academic.classes.data?.filter((item) => item.academic_year_id === form.academic_year_id) ?? [];
  function openCreate() {
    createCourse.reset(); updateCourse.reset();
    setNotice("");
    setEditing(null);
    setForm({ name: "", academic_year_id: "", class_group_id: "", subject_id: "", status: "active" });
    setDialogOpen(true);
  }
  function openEdit(item: Course) {
    createCourse.reset(); updateCourse.reset();
    setNotice("");
    setEditing(item);
    setForm({ name: item.name, academic_year_id: item.academic_year.id, class_group_id: item.class_group.id, subject_id: item.subject.id, status: item.status === "archived" ? "archived" : "active" });
    setDialogOpen(true);
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    if (editing) {
      updateCourse.mutate({ id: editing.id, input: { name: form.name.trim(), status: form.status } }, { onSuccess: () => { setNotice("Course berhasil diperbarui."); setDialogOpen(false); setEditing(null); } });
    } else {
      createCourse.mutate({ name: form.name.trim(), academic_year_id: form.academic_year_id, class_group_id: form.class_group_id, subject_id: form.subject_id }, { onSuccess: () => { setNotice("Course berhasil ditambahkan."); setDialogOpen(false); } });
    }
  }
  return (
    <DataTableShell>
      <FilterBar>
        <label className="field-label">
          Cari course
          <input
            className="field-input"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari nama course, mata pelajaran, atau kelas…"
          />
        </label>
        <div className="ml-auto flex items-end">
          <Button onClick={openCreate}><Plus aria-hidden="true" size={16} />Tambah course</Button>
        </div>
      </FilterBar>
      {notice ? <p className="feedback-message feedback-message-success px-4" role="status">{notice}</p> : null}
      {courses.isLoading ? (
        <div className="p-5">
          <DataTableSkeleton
            label="Memuat course"
            rows={5}
            columns={[
              { label: "Course", kind: "stack" },
              { label: "Mata pelajaran", kind: "text" },
              { label: "Kelas", kind: "text" },
              { label: "Tahun ajaran", kind: "text" },
              { label: "Status", kind: "text" },
              { label: "Aksi", kind: "text" },
            ]}
          />
        </div>
      ) : null}
      {courses.isError ? (
        <div className="p-5">
          <ErrorState
            label="Daftar course belum dapat dimuat."
            onRetry={() => void courses.refetch()}
          />
        </div>
      ) : null}
      {!courses.isLoading &&
      !courses.isError &&
      courses.data?.data.length === 0 ? (
        <div className="p-5">
          <EmptyState
            title={search ? "Course tidak ditemukan" : "Belum ada course"}
            description={
              search
                ? "Coba kata kunci lain untuk menemukan course."
                : "Course aktif akan tampil di sini saat tersedia."
            }
          />
        </div>
      ) : null}
      {courses.data?.data.length ? (
        <DataTable caption="Daftar course sekolah">
          <thead>
            <tr>
              <th>Course</th>
              <th>Mata pelajaran</th>
              <th>Kelas</th>
              <th>Tahun ajaran</th>
              <th>Status</th>
              <th className="action-column">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {courses.data.data.map((item) => (
              <tr key={item.id}>
                <td className="font-semibold">{item.name}</td>
                <td>{item.subject.name}</td>
                <td>{item.class_group.name}</td>
                <td>{item.academic_year.name}</td>
                <td>{item.status === "archived" ? "Diarsipkan" : "Aktif"}</td>
                <td className="action-column">
                  <div className="record-actions">
                    {onManageMembers ? <ActionButton icon={UsersRound} tone="success" label={`Kelola anggota ${item.name}`} onClick={() => onManageMembers(item.id)} /> : null}
                    <ActionButton icon={Pencil} tone="info" label={`Edit ${item.name}`} onClick={() => openEdit(item)} />
                    <ActionButton icon={Trash2} tone="danger" label={`Hapus ${item.name}`} onClick={() => { deleteCourse.reset(); setDeleting(item); }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      ) : null}
      {courses.data ? (
        <Pagination
          page={page}
          totalPages={courses.data.meta.total_pages}
          onPageChange={setPage}
        />
      ) : null}
      {dialogOpen ? (
        <FormDialog
          id="course-record-form-dialog"
          icon={BookOpenCheck}
          eyebrow={editing ? "Edit course" : "Course baru"}
          title={editing ? "Edit course" : "Tambah course"}
          description={editing ? "Nama dan status dapat diubah; relasi akademik tetap mengikuti data course yang ada." : "Pilih tahun ajaran, kelas, dan mata pelajaran untuk course ini."}
          onClose={() => { if (!isPending) { setDialogOpen(false); setEditing(null); } }}
          dismissible={!isPending}
          footer={<><Button variant="secondary" onClick={() => { setDialogOpen(false); setEditing(null); }} disabled={isPending}>Batal</Button><Button form="course-record-form" type="submit" disabled={isPending || (!editing && (!form.name.trim() || !form.academic_year_id || !form.class_group_id || !form.subject_id))}>{isPending ? "Menyimpan." : "Simpan"}</Button></>}
        >
          <form id="course-record-form" className="form-grid" onSubmit={handleSubmit}>
            <label className="field-label md:col-span-2">Nama course<input className="field-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={160} required /></label>
            {editing ? <>
              <div className="md:col-span-2 rounded-md border border-border p-3 text-sm text-muted">{editing.academic_year.name} · {editing.class_group.name} · {editing.subject.code} — {editing.subject.name}</div>
              <label className="field-label md:col-span-2">Status<RadixSelectField value={form.status} onValueChange={(status) => setForm({ ...form, status: status as CourseForm["status"] })} placeholder="Pilih status" options={[{ value: "active", label: "Aktif" }, { value: "archived", label: "Diarsipkan" }]} /></label>
            </> : <>
              {academic.years.isLoading ? <p className="md:col-span-2 text-sm text-muted" role="status">Memuat tahun ajaran.</p> : academic.years.isError ? <p className="md:col-span-2 text-sm text-muted" role="alert">Tahun ajaran belum dapat dimuat. Coba lagi setelah data tersedia.</p> : !academic.years.data?.length ? <PrerequisiteNotice title="Tahun ajaran belum tersedia" action="Kelola tahun ajaran" onAction={() => { setDialogOpen(false); onManageStructure?.("years"); }} icon={CalendarDays} /> : <label className="field-label md:col-span-2">Tahun ajaran<RadixSelectField value={form.academic_year_id} onValueChange={(academic_year_id) => setForm({ ...form, academic_year_id, class_group_id: "" })} placeholder="Pilih tahun ajaran" options={academic.years.data.map((year) => ({ value: year.id, label: year.name }))} /></label>}
              {form.academic_year_id ? academic.classes.isLoading ? <p className="md:col-span-2 text-sm text-muted" role="status">Memuat kelas.</p> : academic.classes.isError ? <p className="md:col-span-2 text-sm text-muted" role="alert">Daftar kelas belum dapat dimuat.</p> : availableClasses.length === 0 ? <PrerequisiteNotice title="Kelas belum tersedia untuk tahun ajaran ini" action="Kelola kelas" onAction={() => { setDialogOpen(false); onManageStructure?.("classes"); }} icon={UsersRound} /> : <label className="field-label">Kelas<RadixSelectField value={form.class_group_id} onValueChange={(class_group_id) => setForm({ ...form, class_group_id })} placeholder="Pilih kelas" options={availableClasses.map((item) => ({ value: item.id, label: item.name }))} /></label> : null}
              {academic.subjects.isLoading ? <p className="text-sm text-muted" role="status">Memuat mata pelajaran.</p> : academic.subjects.isError ? <p className="text-sm text-muted" role="alert">Mata pelajaran belum dapat dimuat.</p> : !academic.subjects.data?.length ? <PrerequisiteNotice title="Mata pelajaran belum tersedia" action="Kelola mata pelajaran" onAction={() => { setDialogOpen(false); onManageStructure?.("subjects"); }} icon={BookOpenCheck} /> : <label className="field-label">Mata pelajaran<RadixSelectField value={form.subject_id} onValueChange={(subject_id) => setForm({ ...form, subject_id })} placeholder="Pilih mata pelajaran" options={academic.subjects.data.map((item) => ({ value: item.id, label: `${item.code} — ${item.name}` }))} /></label>}
            </>}
            {activeError ? <p className="feedback-message feedback-message-error md:col-span-2" role="alert">{getApiErrorMessage(activeError, "Course belum dapat disimpan.")}</p> : null}
          </form>
        </FormDialog>
      ) : null}
      <ConfirmationDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => { if (!open && !deleteCourse.isPending) { setDeleting(null); deleteCourse.reset(); } }}
        title="Hapus course?"
        description={<><span>Course <strong>{deleting?.name}</strong> akan dihapus.</span><br /><span>Data yang memiliki anggota, materi, tugas, soal, ujian, pengumuman, kuis, atau riwayat belajar akan dipertahankan dan penghapusan ditolak server. Arsipkan course jika datanya masih diperlukan.</span></>}
        icon={Trash2}
        intent="danger"
        confirmLabel="Hapus"
        confirmVariant="danger"
        pendingLabel="Menghapus."
        pending={deleteCourse.isPending}
        onConfirm={() => { if (deleting && !deleteCourse.isPending) deleteCourse.mutate(deleting.id, { onSuccess: () => { setNotice("Course berhasil dihapus."); setDeleting(null); } }); }}
      >
        {deleteCourse.isError ? <p className="feedback-message feedback-message-error px-6" role="alert">{getApiErrorMessage(deleteCourse.error, "Course masih memiliki data terkait dan tidak dapat dihapus.")}</p> : null}
      </ConfirmationDialog>
    </DataTableShell>
  );
}

function PrerequisiteNotice({
  title,
  action,
  onAction,
  icon: Icon,
}: {
  title: string;
  action: string;
  onAction: () => void;
  icon: LucideIcon;
}) {
  return <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3"><p className="flex items-center gap-2 text-sm text-muted"><Icon aria-hidden="true" size={16} />{title}</p><Button type="button" variant="secondary" size="compact" onClick={onAction}>{action}</Button></div>;
}
