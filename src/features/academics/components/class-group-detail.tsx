"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  BookOpenCheck,
  GraduationCap,
  School,
  UserRoundCog,
  UsersRound,
} from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { BackAction } from "@/components/ui/back-action";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { EmptyState, ErrorState } from "@/components/data-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { DataTable } from "@/components/ui/data-table";
import { useUsers } from "@/features/users";
import {
  useAssignClassGroupHomeroom,
  useClassGroupOverview,
  useRemoveClassGroupHomeroom,
} from "@/features/academics/use-academics";
import { getApiErrorMessage } from "@/lib/api-error";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import type { User } from "@/types/api";
import type { AcademicRosterStudent } from "@/types/lms";

const TEACHERS_PER_PAGE = 10;

export function ClassGroupDetail({
  classGroupId,
  onCreateCourse,
  onReviewCourses,
  onManageCourse,
}: {
  classGroupId: string;
  onCreateCourse: (classGroupId: string) => void;
  onReviewCourses: (classGroupId: string) => void;
  onManageCourse: (courseId: string, classGroupId: string) => void;
}) {
  const overview = useClassGroupOverview(classGroupId);
  const { user } = useAuth();
  const assignHomeroom = useAssignClassGroupHomeroom();
  const removeHomeroom = useRemoveClassGroupHomeroom();
  const { success: notifySuccess, error: notifyError } = useToast();
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [teacherPage, setTeacherPage] = useState(1);
  const [teacherPageSize, setTeacherPageSize] = useState(TEACHERS_PER_PAGE);
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [selectedTeacherRecord, setSelectedTeacherRecord] = useState<
    Pick<User, "id" | "identifier" | "full_name" | "role" | "status"> | null
  >(null);
  const [confirmation, setConfirmation] = useState<
    | { type: "replace"; teacherId: string }
    | { type: "remove" }
    | null
  >(null);
  const [notice, setNotice] = useState("");
  const teachers = useUsers({
    role: "teacher",
    search: teacherSearch,
    page: teacherPage,
    per_page: teacherPageSize,
  });
  const activeTeachers = (teachers.data?.data ?? []).filter(
    (teacher) => teacher.status === "active",
  );
  const selectedTeacher = activeTeachers.find(
    (teacher) => teacher.id === selectedTeacherId,
  ) ?? (overview.data?.homeroom_teacher?.id === selectedTeacherId
    ? overview.data.homeroom_teacher
    : selectedTeacherRecord);

  function openAssignment() {
    assignHomeroom.reset();
    setNotice("");
    setTeacherSearch("");
    setTeacherPage(1);
    setSelectedTeacherId(overview.data?.homeroom_teacher?.id ?? "");
    setSelectedTeacherRecord(overview.data?.homeroom_teacher ?? null);
    setAssignmentOpen(true);
  }

  function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!classGroupId || !selectedTeacherId || assignHomeroom.isPending) return;
    const currentTeacher = overview.data?.homeroom_teacher;
    if (currentTeacher && currentTeacher.id !== selectedTeacherId) {
      setConfirmation({ type: "replace", teacherId: selectedTeacherId });
      return;
    }
    saveAssignment(selectedTeacherId);
  }

  function saveAssignment(teacherId: string) {
    assignHomeroom.mutate(
      { classGroupId, teacherId },
      {
        onSuccess: () => {
          setConfirmation(null);
          setAssignmentOpen(false);
          setNotice("Wali kelas berhasil disimpan.");
          notifySuccess(`Wali kelas ${selectedTeacher?.full_name ?? "guru"} berhasil ditetapkan.`);
        },
        onError: (error) => notifyError(getApiErrorMessage(error, `Penugasan ${selectedTeacher?.full_name ?? "guru"} sebagai wali kelas belum dapat disimpan. Periksa status guru dan penugasan yang sudah ada.`)),
      },
    );
  }

  function confirmRemoval() {
    if (!classGroupId || removeHomeroom.isPending) return;
    removeHomeroom.mutate(classGroupId, {
      onSuccess: () => {
        setConfirmation(null);
        setNotice("Penugasan wali kelas berhasil dihapus.");
        notifySuccess("Penugasan wali kelas berhasil dilepas dari rombel.");
      },
      onError: (error) => notifyError(getApiErrorMessage(error, "Wali kelas pada rombel ini belum dapat dilepas. Muat ulang detail rombel lalu coba lagi.")),
    });
  }

  if (!classGroupId) {
    return (
      <EmptyState
        title="Rombel belum dipilih"
        description="Kembali ke daftar kelas dan buka rombel yang ingin Anda kelola."
        action={<BackAction />}
      />
    );
  }

  if (overview.isLoading) {
    return (
      <section className="panel" aria-busy="true">
        <p className="text-sm text-muted" role="status">
          Memuat detail rombel…
        </p>
      </section>
    );
  }

  if (overview.isError || !overview.data) {
    return (
      <ErrorState
        label="Detail rombel belum dapat dimuat."
        onRetry={() => void overview.refetch()}
      />
    );
  }

  const { class_group: classGroup, homeroom_teacher: homeroom, students, courses } = overview.data;

  return (
    <div className="space-y-5">
      <div className="space-y-4">
        <BackAction />
        <PageHeader
          eyebrow="Akademik · Kelas"
          title={classGroup.name}
          description={`Tingkat ${classGroup.grade_level >= 1 && classGroup.grade_level <= 12 ? ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][classGroup.grade_level] : classGroup.grade_level}${classGroup.major_code ? ` · Jurusan ${classGroup.major_code}` : ""}${classGroup.class_number ? ` · Rombel ${classGroup.class_number}` : ""} · ${classGroup.academic_year_name ?? "Tahun ajaran belum tersedia"}`}
          icon={School}
        />
      </div>
      {notice ? (
        <p className="feedback-message feedback-message-success" role="status">
          {notice}
        </p>
      ) : null}

      <section className="panel space-y-4" aria-labelledby="class-roster-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 id="class-roster-heading" className="section-title">
              Siswa di rombel
            </h2>
            <p className="mt-1 text-sm text-muted">
              Penempatan siswa aktif di rombel menjadi sumber peserta Course pada tahun ajaran yang sama.
            </p>
          </div>
          {user?.role === "admin" || user?.role === "superadmin" ? (
            <Link
              className="button-secondary"
              href={`/admin/users?targetClassGroupId=${encodeURIComponent(classGroup.id)}` as Route}
            >
              <UsersRound aria-hidden="true" size={16} />
              Tempatkan siswa
            </Link>
          ) : null}
        </div>
        <RosterTable students={students} emptyLabel="Belum ada siswa yang ditempatkan di rombel ini." />
      </section>

      <section className="panel space-y-4" aria-labelledby="class-homeroom-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 id="class-homeroom-heading" className="section-title">
              Wali kelas
            </h2>
            <p className="mt-1 text-sm text-muted">
              Penugasan ini memberi guru akses baca ke ringkasan dan daftar siswa rombel ini saja.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={openAssignment}>
              <UserRoundCog aria-hidden="true" size={16} />
              {homeroom ? "Ubah wali kelas" : "Tetapkan wali kelas"}
            </Button>
            {homeroom ? (
              <ActionButton
                icon={UsersRound}
                tone="danger"
                label={`Hapus penugasan wali kelas ${homeroom.full_name}`}
                onClick={() => setConfirmation({ type: "remove" })}
              />
            ) : null}
          </div>
        </div>
        {homeroom ? (
          <div className="selection-item flex flex-wrap items-center justify-between gap-3 p-3">
            <div>
              <p className="font-semibold">{homeroom.full_name}</p>
              <p className="text-xs text-muted">{homeroom.identifier}</p>
            </div>
            {homeroom.status !== "active" ? (
              <span className="text-xs font-semibold text-muted">Akun nonaktif</span>
            ) : null}
          </div>
        ) : (
          <p className="rounded-md border border-border px-3 py-2 text-sm text-muted">
            Belum ada wali kelas yang ditugaskan.
          </p>
        )}
      </section>

      <section className="panel space-y-4" aria-labelledby="class-courses-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 id="class-courses-heading" className="section-title">
              Course, guru, dan peserta
            </h2>
            <p className="mt-1 text-sm text-muted">
              Siswa aktif di rombel ini otomatis memperoleh akses ke Course aktif pada tahun ajaran yang sama. Penugasan guru tetap dikelola per Course.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => onReviewCourses(classGroup.id)}>
              <UsersRound aria-hidden="true" size={16} />
              Tinjau course kelas baru
            </Button>
            <Button type="button" onClick={() => onCreateCourse(classGroup.id)}>
              <BookOpenCheck aria-hidden="true" size={16} />
              Buat course
            </Button>
          </div>
        </div>
        {!courses.length ? (
          <EmptyState
            title="Belum ada course untuk rombel ini"
            description="Buat Course dengan memilih mata pelajaran dari master. Siswa aktif di rombel ini akan otomatis menjadi peserta."
            action={
              <Button type="button" onClick={() => onCreateCourse(classGroup.id)}>
                Buat course untuk rombel ini
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {courses.map(({ course, teachers: courseTeachers, students: courseStudents }) => (
              <article className="selection-item p-4" key={course.id}>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{course.name}</h3>
                    <p className="mt-1 text-sm text-muted">
                      {course.subject.code} · {course.subject.name} · {course.academic_year.name} · {course.class_group.name}
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Guru pengelola</p>
                        <p className="mt-1 text-sm">{courseTeachers.length ? courseTeachers.map((teacher) => teacher.full_name).join(", ") : "Belum ada guru"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Peserta course</p>
                        <p className="mt-1 text-sm">{courseStudents.length} siswa terdaftar</p>
                      </div>
                    </div>
                  </div>
                  <Button type="button" variant="secondary" onClick={() => onManageCourse(course.id, classGroup.id)}>
                    Kelola guru & peserta
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {assignmentOpen ? (
        <FormDialog
          id="class-homeroom-form-dialog"
          icon={GraduationCap}
          eyebrow={`${classGroup.name} · ${classGroup.academic_year_name ?? "Tahun ajaran"}`}
          title={homeroom ? "Ubah wali kelas" : "Tetapkan wali kelas"}
          description="Pilih satu guru aktif untuk rombel ini. Penugasan wali kelas terpisah dari guru pengelola course."
          onClose={() => {
            if (!assignHomeroom.isPending) setAssignmentOpen(false);
          }}
          dismissible={!assignHomeroom.isPending}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setAssignmentOpen(false)} disabled={assignHomeroom.isPending}>
                Batal
              </Button>
              <Button
                type="submit"
                form="class-homeroom-form"
                disabled={!selectedTeacherId || assignHomeroom.isPending || selectedTeacherId === homeroom?.id}
              >
                {assignHomeroom.isPending ? "Menyimpan…" : homeroom ? "Simpan perubahan" : "Tetapkan wali kelas"}
              </Button>
            </>
          }
        >
          {homeroom && selectedTeacherId !== homeroom.id ? (
            <p className="feedback-message feedback-message-warning mb-4" role="note">
              Setelah disimpan, {homeroom.full_name} akan digantikan sebagai wali kelas.
            </p>
          ) : null}
          <form id="class-homeroom-form" className="space-y-4" onSubmit={submitAssignment}>
            <label className="field-label">
              Cari guru
              <input
                className="field-input"
                type="search"
                value={teacherSearch}
                onChange={(event) => {
                  setTeacherSearch(event.target.value);
                  setTeacherPage(1);
                }}
                placeholder="Nama atau nomor induk guru"
              />
            </label>
            {teachers.isLoading ? <p className="text-sm text-muted" role="status">Memuat guru aktif…</p> : null}
            {teachers.isError ? <ErrorState label="Daftar guru belum dapat dimuat." onRetry={() => void teachers.refetch()} /> : null}
            {!teachers.isLoading && !teachers.isError && activeTeachers.length === 0 ? (
              <EmptyState
                title="Tidak ada guru aktif pada hasil ini"
                description={teacherSearch ? "Coba kata kunci lain. Guru yang dapat dipilih harus memiliki akun aktif." : "Tambahkan atau aktifkan akun guru terlebih dahulu."}
              />
            ) : null}
            {activeTeachers.length ? (
              <fieldset className="max-h-64 space-y-2 overflow-y-auto rounded-md border border-border p-3">
                <legend className="px-1 text-sm font-semibold">Pilih satu guru</legend>
                {activeTeachers.map((teacher) => (
                  <label className="selection-item flex cursor-pointer items-center gap-3 p-3 text-sm" key={teacher.id}>
                    <input
                      type="radio"
                      name="homeroom-teacher"
                      value={teacher.id}
                      checked={selectedTeacherId === teacher.id}
                      onChange={() => {
                        setSelectedTeacherId(teacher.id);
                        setSelectedTeacherRecord(teacher);
                      }}
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{teacher.full_name}</span>
                      <span className="text-xs text-muted">{teacher.identifier}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : null}
            {teachers.data && teachers.data.meta.total_pages > 1 ? (
              <Pagination
                page={teacherPage}
                totalPages={teachers.data.meta.total_pages}
                totalItems={teachers.data.meta.total}
                pageSize={teacherPageSize}
                onPageChange={setTeacherPage}
                onPageSizeChange={(value) => {
                  setTeacherPageSize(value);
                  setTeacherPage(1);
                }}
              />
            ) : null}
            {assignHomeroom.isError ? (
              <p className="feedback-message feedback-message-error" role="alert">
                {getApiErrorMessage(assignHomeroom.error, "Penugasan wali kelas belum dapat disimpan.")}
              </p>
            ) : null}
          </form>
        </FormDialog>
      ) : null}

      <ConfirmationDialog
        open={Boolean(confirmation)}
        onOpenChange={(open) => {
          if (!open && !assignHomeroom.isPending && !removeHomeroom.isPending) setConfirmation(null);
        }}
        title={confirmation?.type === "remove" ? "Hapus wali kelas?" : "Ganti wali kelas?"}
        description={
          confirmation?.type === "remove" ? (
            <>Penugasan <strong>{homeroom?.full_name}</strong> untuk <strong>{classGroup.name}</strong> akan dihapus. Riwayat course dan peserta tidak berubah.</>
          ) : (
            <>Penugasan <strong>{homeroom?.full_name}</strong> akan diganti menjadi <strong>{selectedTeacher?.full_name ?? "guru yang dipilih"}</strong> untuk <strong>{classGroup.name}</strong>.</>
          )
        }
        icon={UserRoundCog}
        intent={confirmation?.type === "remove" ? "danger" : "neutral"}
        confirmLabel={confirmation?.type === "remove" ? "Hapus penugasan" : "Ganti wali kelas"}
        confirmVariant={confirmation?.type === "remove" ? "danger" : "primary"}
        pendingLabel="Menyimpan…"
        pending={assignHomeroom.isPending || removeHomeroom.isPending}
        onConfirm={() => {
          if (confirmation?.type === "remove") confirmRemoval();
          if (confirmation?.type === "replace") saveAssignment(confirmation.teacherId);
        }}
      >
        {assignHomeroom.isError ? <p className="feedback-message feedback-message-error px-6" role="alert">{getApiErrorMessage(assignHomeroom.error, "Wali kelas belum dapat diganti. Coba lagi.")}</p> : null}
        {removeHomeroom.isError ? <p className="feedback-message feedback-message-error px-6" role="alert">{getApiErrorMessage(removeHomeroom.error, "Penugasan wali kelas belum dapat dihapus. Coba lagi.")}</p> : null}
      </ConfirmationDialog>
    </div>
  );
}

function RosterTable({
  students,
  emptyLabel,
}: {
  students: AcademicRosterStudent[];
  emptyLabel: string;
}) {
  if (!students.length) {
    return <p className="rounded-md border border-border px-3 py-3 text-sm text-muted">{emptyLabel}</p>;
  }
  return (
    <DataTable caption="Daftar siswa yang ditempatkan secara administratif di rombel ini">
      <thead>
        <tr>
          <th>Nama siswa</th>
          <th>Nomor induk</th>
          <th>Status akun</th>
        </tr>
      </thead>
      <tbody>
        {students.map((student) => (
          <tr key={student.id}>
            <td className="font-semibold">
              <span className="inline-flex min-w-0 items-center gap-3">
                <ProfileInitials name={student.full_name} />
                <span>{student.full_name}</span>
              </span>
            </td>
            <td>{student.identifier}</td>
            <td>{student.status === "active" ? "Aktif" : "Nonaktif"}</td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}
