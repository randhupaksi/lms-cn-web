"use client";
import { useState, type FormEvent } from "react";
import { BookOpenCheck, Pencil, Plus, Trash2, UsersRound, type LucideIcon } from "lucide-react";
import type { ClassGroup, Course } from "@/types/lms";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { ActionButton } from "@/components/ui/action-button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState } from "@/components/data-state";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import { useAcademicData, useCourses, useCreateCourse, useDeleteCourse, useUpdateCourse } from "@/features/academics/use-academics";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { RadixSelectField } from "@/components/ui/radix-select";
import { getApiErrorMessage } from "@/lib/api-error";
const PAGE_SIZE = 25;
type CourseForm = { class_group_id: string; subject_id: string; status: "active" | "archived" };
export function CourseTable({
  onManageMembers,
  onManageStructure,
  initialClassGroupId = "",
  autoOpenForClass = false,
  onCloseCreateForClass,
}: {
  onManageMembers?: (courseId: string, classGroupId?: string) => void;
  onManageStructure?: (category: "years" | "classes" | "subjects") => void;
  initialClassGroupId?: string;
  autoOpenForClass?: boolean;
  onCloseCreateForClass?: () => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [academicYearFilter, setAcademicYearFilter] = useState("all");
  const [classGroupFilter, setClassGroupFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<CourseForm>({ class_group_id: "", subject_id: "", status: "active" });

  const academic = useAcademicData();
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const deleteCourse = useDeleteCourse();
  const courses = useCourses({
    search,
    page,
    per_page: pageSize,
    academic_year_id: academicYearFilter === "all" ? undefined : academicYearFilter,
    class_group_id: classGroupFilter === "all" ? undefined : classGroupFilter,
    status: statusFilter === "all" ? undefined : statusFilter as "active" | "archived",
  });
  const isPending = createCourse.isPending || updateCourse.isPending;
  const activeError = editing ? updateCourse.error : createCourse.error;
  const classContext = academic.classes.data?.find((item) => item.id === initialClassGroupId);
  const activeForm =
    !editing && autoOpenForClass && classContext
      ? { ...form, class_group_id: classContext.id }
      : form;
  const isDialogOpen = dialogOpen || Boolean(autoOpenForClass && classContext);
  const contextYearIsActive = classContext?.academic_year_status === "active";
  const availableClasses = academic.classes.data?.filter((item) => item.academic_year_status === "active") ?? [];
  const selectedClassGroup = availableClasses.find((item) => item.id === activeForm.class_group_id) ?? classContext;
  const selectedSubject = academic.subjects.data?.find((item) => item.id === activeForm.subject_id && item.is_active !== false);
  const generatedCourseTitle =
    selectedClassGroup && selectedSubject
      ? selectedSubject.name + " · " + selectedClassGroup.name
      : "";
  const activeSubjects = academic.subjects.data?.filter((item) => item.is_active !== false) ?? [];
  function openCreate(classGroup?: ClassGroup) {
    createCourse.reset(); updateCourse.reset();
    setNotice("");
    setEditing(null);
    setForm({
      class_group_id: classGroup?.id ?? "",
      subject_id: "",
      status: "active",
    });
    setDialogOpen(true);
  }
  function closeForm() {
    if (isPending) return;
    const clearCreateContext = !editing && Boolean(initialClassGroupId);
    setDialogOpen(false);
    setEditing(null);
    if (clearCreateContext) onCloseCreateForClass?.();
  }
  function openEdit(item: Course) {
    createCourse.reset(); updateCourse.reset();
    setNotice("");
    setEditing(item);
    setForm({ class_group_id: item.class_group.id, subject_id: item.subject.id, status: item.status === "archived" ? "archived" : "active" });
    setDialogOpen(true);
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    if (editing) {
      updateCourse.mutate({ id: editing.id, input: { status: activeForm.status } }, { onSuccess: () => { setNotice("Course berhasil diperbarui."); setDialogOpen(false); setEditing(null); } });
    } else {
      createCourse.mutate({ class_group_id: activeForm.class_group_id, subject_id: activeForm.subject_id }, { onSuccess: (created) => {
        setNotice("Course berhasil ditambahkan.");
        setDialogOpen(false);
        if (initialClassGroupId) onManageMembers?.(created.id, activeForm.class_group_id);
      } });
    }
  }
  return (
    <DataTableShell>
      <FilterBar
        search={
          <FilterSearch
            label="Cari course"
            placeholder="Cari nama course, mata pelajaran, atau kelas…"
            value={search}
            onValueChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        }
        actions={<Button onClick={() => openCreate(classContext)}><Plus aria-hidden="true" size={16} />Tambah course</Button>}
        filters={[
          <label className="field-label" key="academic-year">
            Tahun ajaran
            <RadixSelectField
              ariaLabel="Filter tahun ajaran course"
              value={academicYearFilter}
              onValueChange={(value) => { setAcademicYearFilter(value); setPage(1); }}
              placeholder="Semua tahun ajaran"
              searchable
              options={[
                { value: "all", label: "Semua tahun ajaran" },
                ...(academic.years.data ?? []).map((year) => ({ value: year.id, label: year.name })),
              ]}
            />
          </label>,
          <label className="field-label" key="class-group">
            Kelas
            <RadixSelectField
              ariaLabel="Filter kelas course"
              value={classGroupFilter}
              onValueChange={(value) => { setClassGroupFilter(value); setPage(1); }}
              placeholder="Semua kelas"
              searchable
              options={[
                { value: "all", label: "Semua kelas" },
                ...(academic.classes.data ?? []).map((group) => ({
                  value: group.id,
                  label: [group.name, group.academic_year_name].filter(Boolean).join(" · "),
                })),
              ]}
            />
          </label>,
          <label className="field-label" key="status">
            Status
            <RadixSelectField
              ariaLabel="Filter status course"
              value={statusFilter}
              onValueChange={(value) => { setStatusFilter(value); setPage(1); }}
              placeholder="Semua status"
              options={[
                { value: "all", label: "Semua status" },
                { value: "active", label: "Aktif" },
                { value: "archived", label: "Diarsipkan" },
              ]}
            />
          </label>,
        ]}
      />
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
                    {onManageMembers ? <ActionButton icon={UsersRound} tone="success" label={`Kelola anggota ${item.name}`} onClick={() => onManageMembers(item.id, item.class_group.id)} /> : null}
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
          totalItems={courses.data.meta.total}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(value) => {
            setPageSize(value);
            setPage(1);
          }}
        />
      ) : null}
      {isDialogOpen ? (
        <FormDialog
          id="course-record-form-dialog"
          icon={BookOpenCheck}
          eyebrow={editing ? "Edit course" : "Course baru"}
          title={editing ? "Edit course" : "Tambah course"}
          description={editing ? "Nama Course mengikuti mata pelajaran dan kelas yang terhubung. Status dapat diubah." : initialClassGroupId ? "Pilih mata pelajaran untuk rombel ini. Siswa aktif di rombel akan otomatis mendapat akses setelah Course dibuat." : "Pilih kelas dan mata pelajaran untuk membuat Course."}
          onClose={closeForm}
          dismissible={!isPending}
          footer={<><Button variant="secondary" onClick={closeForm} disabled={isPending}>Batal</Button><Button form="course-record-form" type="submit" disabled={isPending || (!editing && (!activeForm.class_group_id || !activeForm.subject_id || Boolean(initialClassGroupId && (!classContext || !contextYearIsActive))))}>{isPending ? "Menyimpan…" : "Simpan"}</Button></>}
        >
          <form id="course-record-form" className="form-grid" onSubmit={handleSubmit}>
            <div className="field-label md:col-span-2">Nama Course (otomatis)<p className="field-input mt-2 min-h-11 bg-muted/30" aria-live="polite">{editing?.name ?? (generatedCourseTitle || (activeForm.class_group_id ? "Pilih mata pelajaran" : "Pilih kelas dan mata pelajaran"))}</p></div>
            {editing ? <>
              <div className="md:col-span-2 rounded-md border border-border p-3 text-sm text-muted">{editing.academic_year.name} · {editing.class_group.name} · {editing.subject.code} — {editing.subject.name}</div>
              <label className="field-label md:col-span-2">Status<RadixSelectField value={activeForm.status} onValueChange={(status) => setForm({ ...activeForm, status: status as CourseForm["status"] })} placeholder="Pilih status" options={[{ value: "active", label: "Aktif" }, { value: "archived", label: "Diarsipkan" }]} /></label>
            </> : <>
              {initialClassGroupId ? (
                classContext ? <div className="md:col-span-2 rounded-md border border-border bg-background p-3 text-sm"><span className="font-semibold">Konteks rombel</span><p className="mt-1 text-muted">{classContext.name} · Tingkat {classContext.grade_level} · {classContext.academic_year_name ?? academic.years.data?.find((year) => year.id === classContext.academic_year_id)?.name ?? (academic.years.isLoading ? "Memuat tahun ajaran…" : "Tahun ajaran belum tersedia")}</p>{contextYearIsActive ? <p className="mt-2 text-xs text-muted">Siswa aktif yang ditempatkan pada rombel ini otomatis menjadi peserta Course. Penugasan guru tetap diatur setelah Course tersimpan.</p> : <p className="mt-2 text-xs text-danger" role="status">Tahun ajaran rombel ini nonaktif. Aktifkan tahun ajaran sebelum membuat Course baru.</p>}</div> : academic.classes.isError ? <div className="md:col-span-2 rounded-md border border-border p-3 text-sm" role="alert"><p>Konteks rombel belum dapat dimuat.</p><Button type="button" variant="secondary" size="compact" className="mt-2" onClick={() => void academic.classes.refetch()}>Coba lagi</Button></div> : <p className="md:col-span-2 text-sm text-muted" role="status">Memuat konteks rombel…</p>
              ) : <>
                {academic.classes.isLoading ? <p className="md:col-span-2 text-sm text-muted" role="status">Memuat kelas.</p> : academic.classes.isError ? <p className="md:col-span-2 text-sm text-muted" role="alert">Daftar kelas belum dapat dimuat.</p> : availableClasses.length === 0 ? <PrerequisiteNotice title="Belum ada kelas di tahun ajaran aktif" action="Kelola kelas" onAction={() => { setDialogOpen(false); onManageStructure?.("classes"); }} icon={UsersRound} /> : <label className="field-label">Kelas<RadixSelectField searchable value={activeForm.class_group_id} onValueChange={(class_group_id) => setForm({ ...form, class_group_id })} placeholder="Pilih kelas" options={availableClasses.map((item) => ({ value: item.id, label: [item.name, item.academic_year_name ?? academic.years.data?.find((year) => year.id === item.academic_year_id)?.name].filter(Boolean).join(" · ") }))} /></label>}
              </>}
              {academic.subjects.isLoading ? <p className="text-sm text-muted" role="status">Memuat mata pelajaran.</p> : academic.subjects.isError ? <p className="text-sm text-muted" role="alert">Mata pelajaran belum dapat dimuat.</p> : !activeSubjects.length ? <PrerequisiteNotice title="Belum ada mata pelajaran aktif" action="Kelola mata pelajaran" onAction={() => { setDialogOpen(false); onManageStructure?.("subjects"); }} icon={BookOpenCheck} /> : <label className="field-label">Mata pelajaran<RadixSelectField value={activeForm.subject_id} onValueChange={(subject_id) => setForm({ ...form, subject_id })} placeholder="Pilih mata pelajaran" options={activeSubjects.map((item) => ({ value: item.id, label: item.code + " — " + item.name }))} /></label>}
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
