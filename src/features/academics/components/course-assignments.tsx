"use client";

import Link from "next/link";
import type { Route } from "next";
import { useState } from "react";
import { UsersRound } from "lucide-react";
import { useAllCourses, useCourseMembers, useUpdateCourseMembers } from "@/features/academics/use-academics";
import { courseSelectEmptyState } from "@/features/academics";
import { useUsers } from "@/features/users";
import { RadixSelectField } from "@/components/ui/radix-select";
import { AsyncFeedback } from "@/components/async-feedback";
import { BackAction } from "@/components/ui/back-action";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, SelectionState } from "@/components/data-state";
import { FilterOptionsSkeleton, MemberListSkeleton } from "@/components/ui/skeleton-patterns";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import { getApiErrorMessage } from "@/lib/api-error";
import type { User } from "@/types/api";

const PAGE_SIZE = 25;
type Member = Pick<User, "id" | "full_name" | "identifier" | "status">;

export function CourseAssignments({
  initialCourseId = "",
  initialClassGroupId = "",
}: {
  initialCourseId?: string;
  initialClassGroupId?: string;
}) {
  const { user } = useAuth();
  const { success: notifySuccess, error: notifyError } = useToast();
  const canReviewRoster = user?.role === "admin" || user?.role === "superadmin";
  const courses = useAllCourses();
  const [courseId, setCourseId] = useState(initialCourseId);
  const selectedCourse = courses.data?.find((item) => item.id === courseId);
  const courseOptions = courses.data?.map((item) => ({
    value: item.id,
    label: `${item.name} · ${item.class_group.name} · ${item.academic_year.name}`,
  })) ?? [];
  const members = useCourseMembers(courseId);
  const assignments = useUpdateCourseMembers(courseId);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [teacherPage, setTeacherPage] = useState(1);
  const [teacherPageSize, setTeacherPageSize] = useState(PAGE_SIZE);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentPage, setStudentPage] = useState(1);
  const [studentPageSize, setStudentPageSize] = useState(PAGE_SIZE);
  const [teacherAdds, setTeacherAdds] = useState<Member[]>([]);
  const [pendingAddition, setPendingAddition] = useState<Member[] | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<Member | null>(null);
  const listsAllTeachingStaff = user?.role === "superadmin";
  const teachers = useUsers({
    role: listsAllTeachingStaff ? "teaching_staff" : "teacher",
    search: teacherSearch,
    page: teacherPage,
    per_page: teacherPageSize,
  });
  const currentTeachers = members.data?.teachers ?? [];
  const currentStudents = members.data?.students ?? [];
  const membersReady = !members.isLoading && !members.isError;
  const matchingStudents = currentStudents.filter((student) => {
    const needle = studentSearch.trim().toLocaleLowerCase();
    return !needle || `${student.full_name} ${student.identifier}`.toLocaleLowerCase().includes(needle);
  });
  const studentPages = Math.max(1, Math.ceil(matchingStudents.length / studentPageSize));
  const visibleStudents = matchingStudents.slice((studentPage - 1) * studentPageSize, studentPage * studentPageSize);
  const transition = members.data?.roster_transition;

  function requestTeacherAddition() {
    const currentIDs = new Set(currentTeachers.map((member) => member.id));
    const additions = Array.from(
      new Map(teacherAdds.filter((member) => member.status === "active" && !currentIDs.has(member.id)).map((member) => [member.id, member])).values(),
    );
    if (additions.length) setPendingAddition(additions);
  }

  function confirmTeacherAddition() {
    if (!pendingAddition || !membersReady || assignments.teachers.isPending) return;
    const additions = Array.from(new Set(pendingAddition.map((member) => member.id))).filter(
      (id) => pendingAddition.some((member) => member.id === id && member.status === "active") &&
        !currentTeachers.some((member) => member.id === id),
    );
    if (!additions.length) {
      setPendingAddition(null);
      return;
    }
    assignments.teachers.mutate({
      expected_user_ids: currentTeachers.map((member) => member.id),
      add_user_ids: additions,
      remove_user_ids: [],
    }, {
      onSuccess: () => {
        setTeacherAdds([]);
        setPendingAddition(null);
        notifySuccess(`${additions.length} guru berhasil ditambahkan ke ${selectedCourse?.name ?? "Course ini"}.`);
      },
      onError: (error) => {
        notifyError(getApiErrorMessage(error, `Guru belum dapat ditambahkan ke ${selectedCourse?.name ?? "Course ini"}. Periksa status guru dan pilihan anggota terbaru.`));
        void members.refetch();
      },
    });
  }

  function removeTeacher() {
    if (!pendingRemoval || !membersReady || assignments.teachers.isPending) return;
    assignments.teachers.mutate({
      expected_user_ids: currentTeachers.map((member) => member.id),
      add_user_ids: [],
      remove_user_ids: [pendingRemoval.id],
    }, {
      onSuccess: () => {
        notifySuccess(`Penugasan ${pendingRemoval.full_name} berhasil dilepas dari ${selectedCourse?.name ?? "Course ini"}.`);
        setPendingRemoval(null);
      },
      onError: (error) => {
        notifyError(getApiErrorMessage(error, `Penugasan ${pendingRemoval.full_name} pada ${selectedCourse?.name ?? "Course ini"} belum dapat dilepas.`));
        void members.refetch();
      },
    });
  }

  const placementHref = selectedCourse
    ? `/admin/users?targetClassGroupId=${encodeURIComponent(selectedCourse.class_group.id)}` as Route
    : "/admin/users" as Route;

  return (
    <section className="panel">
      <div className="space-y-4">
        {initialClassGroupId ? (
          <BackAction />
        ) : null}
        <div>
          <h2 className="section-title">Guru & peserta Course</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            Guru ditugaskan secara eksplisit. Siswa aktif mengikuti penempatan rombel pada tahun ajaran Course; jadwal mengajar tidak menentukan akses belajar.
          </p>
        </div>
      </div>

      <label className="field-label mt-5 max-w-2xl">
        Course
        <RadixSelectField
          value={courseId}
          onValueChange={(value) => {
            setCourseId(value);
            setTeacherAdds([]);
            setTeacherPage(1);
            setStudentPage(1);
            setStudentSearch("");
            setPendingAddition(null);
            setPendingRemoval(null);
          }}
          placeholder="Pilih Course untuk mengatur guru dan melihat peserta"
          options={courseOptions}
          disabled={courseOptions.length === 0 && (courses.isLoading || courses.isError)}
          emptyState={courseOptions.length === 0 && (courses.isLoading || courses.isError)
            ? null
            : courseSelectEmptyState(user?.role, "pengelolaan anggota", initialClassGroupId)}
        />
      </label>

      {courses.isLoading ? <FilterOptionsSkeleton label="Memuat pilihan Course" /> : null}
      {courses.isError ? <ErrorState label="Daftar Course belum dapat dimuat." onRetry={() => void courses.refetch()} /> : null}
      {!courseId ? (
        <div className="mt-6">
          <SelectionState description="Pilih Course untuk mengatur penugasan guru dan meninjau roster siswa dari rombel." />
        </div>
      ) : null}

      {courseId ? (
        <>
          {members.isError ? <ErrorState label="Anggota Course belum dapat dimuat." onRetry={() => void members.refetch()} /> : null}
          {teachers.isError ? <ErrorState label="Daftar guru belum dapat dimuat." onRetry={() => void teachers.refetch()} /> : null}

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <MemberSelector
              title="Guru pengelola"
              placeholder={listsAllTeachingStaff ? "Cari guru atau guru kurikulum…" : "Cari guru…"}
              search={teacherSearch}
              onSearch={(value) => {
                setTeacherSearch(value);
                setTeacherPage(1);
              }}
              users={teachers.data?.data ?? []}
              currentMembers={currentTeachers}
              currentReady={membersReady}
              selected={teacherAdds.map((item) => item.id)}
              onChange={(member, checked) => setTeacherAdds((current) => checked
                ? [...current.filter((item) => item.id !== member.id), member]
                : current.filter((item) => item.id !== member.id))}
              onRemoveCurrent={setPendingRemoval}
              page={teacherPage}
              totalPages={teachers.data?.meta.total_pages ?? 1}
              totalItems={teachers.data?.meta.total ?? 0}
              pageSize={teacherPageSize}
              onPageChange={setTeacherPage}
              onPageSizeChange={(value) => {
                setTeacherPageSize(value);
                setTeacherPage(1);
              }}
              loading={members.isLoading || teachers.isLoading}
              candidatesReady={!teachers.isError && membersReady}
              selectionDisabled={members.isLoading || members.isError}
              preventLastRemoval
            />

            <section className="space-y-3" aria-labelledby="course-students-readonly-heading">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 id="course-students-readonly-heading" className="text-sm font-bold">Siswa di Course</h3>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    {selectedCourse ? `${selectedCourse.class_group.name} · ${selectedCourse.academic_year.name}` : "Rombel dan tahun ajaran Course"}
                    {membersReady ? ` · ${currentStudents.length} siswa aktif` : ""}
                  </p>
                </div>
                {canReviewRoster ? (
                  <Link className="button-secondary inline-flex items-center gap-2" href={placementHref}>
                    <UsersRound aria-hidden="true" size={16} />
                    Atur penempatan
                  </Link>
                ) : null}
              </div>
              <p className="rounded-lg border border-border bg-background px-3 py-2.5 text-xs leading-5 text-muted">
                Siswa aktif di rombel ini otomatis mendapat akses saat Course dan tahun ajarannya aktif. Penambahan guru tetap dikelola di panel sebelah.
              </p>
              <label className="field-label">
                Cari peserta
                <input
                  className="field-input"
                  type="search"
                  placeholder="Cari nama atau username siswa"
                  value={studentSearch}
                  onChange={(event) => {
                    setStudentSearch(event.target.value);
                    setStudentPage(1);
                  }}
                  disabled={!membersReady}
                />
              </label>
              <div className="course-member-current max-h-80 space-y-2 overflow-y-auto">
                {members.isLoading ? <MemberListSkeleton label="Memuat roster kelas" rows={5} /> : null}
                {membersReady && visibleStudents.map((student) => (
                  <div className="selection-item flex items-center gap-3 p-3 text-sm" key={student.id}>
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                      <UsersRound aria-hidden="true" size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{student.full_name}</span>
                      <span className="text-xs text-muted">{student.identifier}</span>
                    </span>
                  </div>
                ))}
                {membersReady && matchingStudents.length === 0 ? (
                  <EmptyState
                    title={currentStudents.length ? "Siswa tidak ditemukan" : "Belum ada siswa aktif di rombel ini"}
                    description={currentStudents.length
                      ? "Periksa kembali nama atau username yang dicari."
                      : "Tempatkan siswa aktif ke rombel tahun ajaran ini agar mereka memperoleh akses ke Course."}
                    action={canReviewRoster && !currentStudents.length ? <Link className="button-secondary" href={placementHref}>Tempatkan siswa</Link> : undefined}
                  />
                ) : null}
              </div>
              {membersReady && matchingStudents.length > studentPageSize ? (
                <Pagination
                  page={studentPage}
                  totalPages={studentPages}
                  totalItems={matchingStudents.length}
                  pageSize={studentPageSize}
                  onPageChange={setStudentPage}
                  onPageSizeChange={(value) => {
                    setStudentPageSize(value);
                    setStudentPage(1);
                  }}
                />
              ) : null}

              {canReviewRoster && transition ? (
                <div className="space-y-3 rounded-xl border border-border bg-background p-4">
                  <div>
                    <p className="text-sm font-semibold">Pratinjau penyesuaian roster lama</p>
                    <p className="mt-1 text-xs leading-5 text-muted">Data historis Course tidak diubah. Daftar ini membandingkan keanggotaan lama dengan penempatan rombel yang berlaku sekarang.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <RosterDifference title="Akan mendapat akses" members={transition.newly_eligible} />
                    <RosterDifference title="Roster lama di luar kelas aktif" members={transition.legacy_members_without_access.map((item) => item.student)} reason={transition.legacy_members_without_access.map((item) => item.reason)} />
                  </div>
                </div>
              ) : null}
            </section>
          </div>

          <div className="mt-5 max-w-xl">
            <Button disabled={assignments.teachers.isPending || members.isLoading || members.isError || teacherAdds.length === 0} onClick={requestTeacherAddition}>
              Tinjau {teacherAdds.length} guru
            </Button>
            <AsyncFeedback
              error={assignments.teachers.error}
              isError={assignments.teachers.isError}
              isSuccess={assignments.teachers.isSuccess}
              errorMessage="Penugasan guru belum dapat disimpan."
              successMessage="Guru berhasil ditambahkan ke Course."
            />
          </div>
        </>
      ) : null}

      {pendingAddition ? (
        <ConfirmationDialog
          open
          onOpenChange={(open) => {
            if (!open && !assignments.teachers.isPending) setPendingAddition(null);
          }}
          title="Tambahkan guru ke Course?"
          description={
            <>
              <span>{pendingAddition.length} guru akan ditambahkan ke <strong>{selectedCourse?.name ?? "Course ini"}</strong>. Penugasan guru tidak mengubah penempatan siswa.</span>
              <ul className="mt-3 max-h-44 space-y-1 overflow-y-auto rounded-md border border-border p-3 text-sm">
                {pendingAddition.map((member) => <li key={member.id} className="flex flex-wrap justify-between gap-x-3"><span>{member.full_name}</span><span className="text-muted">{member.identifier}</span></li>)}
              </ul>
            </>
          }
          confirmLabel={`Tambahkan ${pendingAddition.length} guru`}
          pendingLabel="Menyimpan…"
          pending={assignments.teachers.isPending}
          onConfirm={confirmTeacherAddition}
        >
          {assignments.teachers.isError ? <p className="feedback-message feedback-message-error px-6" role="alert">Penugasan guru belum dapat disimpan. Pilihan tetap tersimpan; periksa data terbaru lalu coba lagi.</p> : null}
        </ConfirmationDialog>
      ) : null}
      {pendingRemoval ? (
        <ConfirmationDialog
          open
          onOpenChange={(open) => {
            if (!open) setPendingRemoval(null);
          }}
          title="Lepas guru dari Course?"
          description={<><strong>{pendingRemoval.full_name}</strong> akan kehilangan kewenangan mengelola Course ini. Histori pembelajaran siswa tidak akan diubah.</>}
          intent="danger"
          confirmVariant="danger"
          confirmLabel="Lepas guru"
          pendingLabel="Memproses…"
          pending={assignments.teachers.isPending}
          onConfirm={removeTeacher}
        />
      ) : null}
    </section>
  );
}

function RosterDifference({ title, members, reason }: { title: string; members: User[]; reason?: string[] }) {
  if (members.length === 0) {
    return <div className="rounded-lg border border-border px-3 py-3"><p className="text-xs font-semibold">{title}</p><p className="mt-1 text-xs text-muted">Tidak ada perbedaan.</p></div>;
  }
  return (
    <div className="rounded-lg border border-border px-3 py-3">
      <p className="text-xs font-semibold">{title} <span className="text-muted">({members.length})</span></p>
      <ul className="mt-2 max-h-32 space-y-2 overflow-y-auto">
        {members.slice(0, 10).map((member, index) => (
          <li key={member.id} className="text-xs">
            <span className="font-medium">{member.full_name}</span>
            <span className="block text-muted">{member.identifier}{reason?.[index] ? ` · ${rosterReason(reason[index])}` : ""}</span>
          </li>
        ))}
      </ul>
      {members.length > 10 ? <p className="mt-2 text-xs text-muted">Dan {members.length - 10} siswa lainnya.</p> : null}
    </div>
  );
}

function rosterReason(reason: string) {
  const labels: Record<string, string> = {
    account_inactive: "Akun nonaktif",
    academic_year_inactive: "Tahun ajaran nonaktif",
    class_year_mismatch: "Tahun ajaran rombel berbeda",
    course_inactive: "Course tidak aktif",
    different_class: "Penempatan kelas berbeda",
    no_class_placement: "Belum ditempatkan ke rombel",
    role_changed: "Bukan akun siswa",
  };
  return labels[reason] ?? "Tidak memenuhi roster aktif";
}

function MemberSelector({
  title,
  placeholder,
  search,
  onSearch,
  users,
  currentMembers,
  currentReady,
  selected,
  onChange,
  onRemoveCurrent,
  preventLastRemoval = false,
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  loading,
  candidatesReady,
  selectionDisabled,
}: {
  title: string;
  placeholder: string;
  search: string;
  onSearch: (value: string) => void;
  users: User[];
  currentMembers: User[];
  currentReady: boolean;
  selected: string[];
  onChange: (member: Member, checked: boolean) => void;
  onRemoveCurrent: (member: Member) => void;
  preventLastRemoval?: boolean;
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  loading: boolean;
  candidatesReady: boolean;
  selectionDisabled: boolean;
}) {
  const currentIDs = new Set(currentMembers.map((member) => member.id));
  const availableUsers = users.filter((member) => !currentIDs.has(member.id));
  return (
    <section aria-labelledby="course-teachers-heading">
      <div className="flex items-center justify-between gap-3">
        <h3 id="course-teachers-heading" className="text-sm font-bold">{title}</h3>
        <span className="text-xs text-muted">{selected.length} dipilih</span>
      </div>
      <div className="course-member-current mt-3 space-y-2">
        <p className="text-xs font-semibold text-muted">Penugasan saat ini{currentReady ? ` (${currentMembers.length})` : ""}</p>
        {!currentReady ? <p className="rounded-lg border border-border px-3 py-2 text-xs text-muted" role="status">Penugasan Course belum tersedia.</p> : null}
        {currentReady && currentMembers.length === 0 ? <p className="rounded-lg border border-border px-3 py-2 text-xs text-muted">Belum ada guru di Course ini.</p> : null}
        {currentReady ? currentMembers.map((member) => (
          <div className="selection-item flex items-center justify-between gap-3 p-3 text-sm" key={member.id}>
            <span className="min-w-0"><span className="block truncate font-semibold">{member.full_name}</span><span className="text-xs text-muted">{member.identifier}</span></span>
            <Button type="button" variant="secondary" disabled={preventLastRemoval && currentMembers.length <= 1} aria-label={`Lepas ${member.full_name} dari Course`} title={preventLastRemoval && currentMembers.length <= 1 ? "Course harus tetap memiliki satu guru pengelola." : undefined} onClick={() => onRemoveCurrent(member)}>Lepas</Button>
          </div>
        )) : null}
      </div>
      <input className="field-input mt-3" type="search" aria-label={placeholder} placeholder={placeholder} value={search} onChange={(event) => onSearch(event.target.value)} />
      <div className="course-member-list mt-3 max-h-72 space-y-2 overflow-y-auto border-y border-border py-2">
        {loading ? <MemberListSkeleton label="Memuat daftar guru" rows={5} /> : null}
        {!loading && candidatesReady && availableUsers.length === 0 ? <EmptyState title="Guru tidak ditemukan" description="Coba ubah kata pencarian atau tinjau penugasan yang sudah ada." /> : null}
        {availableUsers.map((member) => (
          <label className="selection-item flex items-center gap-3 p-3 text-sm" key={member.id}>
            <input type="checkbox" checked={selected.includes(member.id)} disabled={selectionDisabled || member.status !== "active"} onChange={(event) => onChange(member, event.target.checked)} />
            <span><span className="block font-semibold">{member.full_name}</span><span className="text-xs text-muted">{member.identifier}</span>{member.status !== "active" ? <span className="block text-xs text-muted">Akun nonaktif · tidak dapat ditambahkan</span> : null}</span>
          </label>
        ))}
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </section>
  );
}
