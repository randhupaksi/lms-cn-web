"use client";
import { useState } from "react";
import {
  useAllCourses,
  useAssignCourseMembers,
  useClassGroups,
  useCourseMembers,
} from "@/features/academics/use-academics";
import { courseSelectEmptyState } from "@/features/academics";
import { useUsers } from "@/features/users";
import { RadixSelectField } from "@/components/ui/radix-select";
import { AsyncFeedback } from "@/components/async-feedback";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import {
  EmptyState,
  ErrorState,
  SelectionState,
} from "@/components/data-state";
import {
  FilterOptionsSkeleton,
  MemberListSkeleton,
} from "@/components/ui/skeleton-patterns";
import { useAuth } from "@/providers/auth-provider";
import type { User } from "@/types/api";
const PAGE_SIZE = 20;
export function CourseAssignments({ initialCourseId = "" }: { initialCourseId?: string }) {
  const { user } = useAuth();
  const courses = useAllCourses();
  const classGroups = useClassGroups();
  const courseOptions =
    courses.data?.map((item) => ({
      value: item.id,
      label: item.name,
    })) ?? [];
  const [courseId, setCourseId] = useState(initialCourseId);
  const members = useCourseMembers(courseId);
  const assignments = useAssignCourseMembers(courseId);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [teacherPage, setTeacherPage] = useState(1);
  const [studentPage, setStudentPage] = useState(1);
  const [studentClassGroupFilter, setStudentClassGroupFilter] = useState("all");
  // Curriculum staff can teach a course too, but the user directory only lets
  // superadmin ask for both teaching roles at once.
  const listsAllTeachingStaff = user?.role === "superadmin";
  const teachers = useUsers({
    role: listsAllTeachingStaff ? "teaching_staff" : "teacher",
    search: teacherSearch,
    page: teacherPage,
    per_page: PAGE_SIZE,
  });
  const students = useUsers({
    role: "student",
    class_group_id:
      studentClassGroupFilter === "all" ? undefined : studentClassGroupFilter,
    include_class_groups: true,
    search: studentSearch,
    page: studentPage,
    per_page: PAGE_SIZE,
  });
  const [teacherChanges, setTeacherChanges] = useState<string[] | null>(null);
  const [studentChanges, setStudentChanges] = useState<string[] | null>(null);
  const selectedTeachers =
    teacherChanges ?? members.data?.teachers.map((item) => item.id) ?? [];
  const selectedStudents =
    studentChanges ?? members.data?.students.map((item) => item.id) ?? [];
  const classGroupOptions = [
    { value: "all", label: "Semua kelas" },
    ...(classGroups.data ?? []).map((classGroup) => {
      const course = courses.data?.find(
        (item) => item.class_group.id === classGroup.id,
      );
      return {
        value: classGroup.id,
        label: course
          ? `${classGroup.name} · ${course.academic_year.name}`
          : `${classGroup.name} · Tingkat ${classGroup.grade_level}`,
      };
    }),
  ];
  return (
    <section className="panel">
      <h2 className="section-title">Guru & siswa course</h2>
      <p className="mt-2 text-sm text-muted">
        Tetapkan guru pengelola dan siswa peserta sebelum membuat soal atau
        ujian.
      </p>
      <label className="field-label mt-5 max-w-lg">
        Course
        <RadixSelectField
          value={courseId}
          onValueChange={(value) => {
            setCourseId(value);
            setTeacherChanges(null);
            setStudentChanges(null);
          }}
          placeholder="Pilih course untuk mengatur peserta"
          options={courseOptions}
          disabled={
            courseOptions.length === 0 &&
            (courses.isLoading || courses.isError)
          }
          emptyState={
            courseOptions.length === 0 &&
            (courses.isLoading || courses.isError)
              ? null
              : courseSelectEmptyState(user?.role, "penetapan peserta")
          }
        />
      </label>
      {courses.isLoading ? (
        <FilterOptionsSkeleton label="Memuat pilihan course" />
      ) : null}
      {courses.isError ? (
        <ErrorState
          label="Daftar course belum dapat dimuat."
          onRetry={() => void courses.refetch()}
        />
      ) : null}
      {!courseId ? (
        <div className="mt-6">
          <SelectionState description="Pilih course untuk mengatur guru pengelola dan siswa peserta." />
        </div>
      ) : null}
      {courseId ? (
        <>
          {members.isError ? (
            <ErrorState
              label="Keanggotaan course belum dapat dimuat."
              onRetry={() => void members.refetch()}
            />
          ) : null}
          {teachers.isError ? (
            <ErrorState
              label="Daftar guru belum dapat dimuat."
              onRetry={() => void teachers.refetch()}
            />
          ) : null}
          {students.isError ? (
            <ErrorState
              label="Daftar siswa belum dapat dimuat."
              onRetry={() => void students.refetch()}
            />
          ) : null}
          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <MemberSelector
              title="Guru pengelola"
              placeholder={
                listsAllTeachingStaff
                  ? "Cari guru atau guru kurikulum…"
                  : "Cari guru…"
              }
              search={teacherSearch}
              onSearch={(v) => {
                setTeacherSearch(v);
                setTeacherPage(1);
              }}
              users={teachers.data?.data ?? []}
              selected={selectedTeachers}
              onChange={setTeacherChanges}
              page={teacherPage}
              totalPages={teachers.data?.meta.total_pages ?? 1}
              onPageChange={setTeacherPage}
              loading={members.isLoading || teachers.isLoading}
            />
            <MemberSelector
              title="Siswa peserta"
              placeholder="Cari siswa…"
              search={studentSearch}
              onSearch={(v) => {
                setStudentSearch(v);
                setStudentPage(1);
              }}
              users={students.data?.data ?? []}
              selected={selectedStudents}
              onChange={setStudentChanges}
              page={studentPage}
              totalPages={students.data?.meta.total_pages ?? 1}
              onPageChange={setStudentPage}
              loading={members.isLoading || students.isLoading}
              classFilter={{
                value: studentClassGroupFilter,
                onChange: (value) => {
                  setStudentClassGroupFilter(value);
                  setStudentPage(1);
                },
                options: classGroupOptions,
                disabled: classGroups.isLoading || classGroups.isError,
              }}
            />
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <Button
                disabled={
                  assignments.teachers.isPending ||
                  members.isLoading ||
                  members.isError ||
                  selectedTeachers.length === 0
                }
                onClick={() => assignments.teachers.mutate(selectedTeachers)}
              >
                {assignments.teachers.isPending ? "Menyimpan…" : "Simpan guru"}
              </Button>
              <AsyncFeedback
                error={assignments.teachers.error}
                isError={assignments.teachers.isError}
                isSuccess={assignments.teachers.isSuccess}
                errorMessage="Penugasan guru belum dapat disimpan."
                successMessage="Guru pengelola berhasil diperbarui."
              />
            </div>
            <div>
              <Button
                disabled={
                  assignments.students.isPending ||
                  members.isLoading ||
                  members.isError ||
                  selectedStudents.length === 0
                }
                onClick={() => assignments.students.mutate(selectedStudents)}
              >
                {assignments.students.isPending ? "Menyimpan…" : "Simpan siswa"}
              </Button>
              <AsyncFeedback
                error={assignments.students.error}
                isError={assignments.students.isError}
                isSuccess={assignments.students.isSuccess}
                errorMessage="Keanggotaan siswa belum dapat disimpan."
                successMessage="Daftar siswa berhasil diperbarui."
              />
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
type Member = Pick<User, "id" | "full_name" | "identifier" | "class_groups">;
type MemberClassFilter = {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
};
function MemberSelector({
  title,
  placeholder,
  search,
  onSearch,
  users,
  selected,
  onChange,
  page,
  totalPages,
  onPageChange,
  loading,
  classFilter,
}: {
  title: string;
  placeholder: string;
  search: string;
  onSearch: (value: string) => void;
  users: Member[];
  selected: string[];
  onChange: (ids: string[]) => void;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  loading: boolean;
  classFilter?: MemberClassFilter;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold">{title}</h3>
        <span className="text-xs text-muted">{selected.length} dipilih</span>
      </div>
      <div
        className={
          classFilter
            ? "mt-3 grid grid-cols-[minmax(0,1fr)_minmax(9rem,0.72fr)] gap-2"
            : "mt-3"
        }
      >
        <input
          className="field-input min-w-0"
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
        {classFilter ? (
          <RadixSelectField
            value={classFilter.value}
            onValueChange={classFilter.onChange}
            placeholder="Filter kelas"
            ariaLabel="Filter kelas siswa"
            options={classFilter.options}
            disabled={classFilter.disabled}
          />
        ) : null}
      </div>
      <div className="course-member-list mt-3 max-h-72 space-y-2 overflow-y-auto border-y border-border py-2">
        {loading ? (
          <MemberListSkeleton label="Memuat daftar pengguna" rows={5} />
        ) : null}
        {!loading && !users.length ? (
          <EmptyState
            title="Tidak ada pengguna"
            description={
              classFilter
                ? "Coba ubah pencarian atau filter kelas."
                : "Coba ubah pencarian untuk menemukan pengguna yang tersedia."
            }
          />
        ) : null}
        {users.map((user) => (
          <label
            className="selection-item flex items-center gap-3 p-3 text-sm"
            key={user.id}
          >
            <input
              type="checkbox"
              checked={selected.includes(user.id)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...selected, user.id]
                    : selected.filter((id) => id !== user.id),
                )
              }
            />
            <span>
              <span className="block font-semibold">{user.full_name}</span>
              <span className="text-xs text-muted">{user.identifier}</span>
              {classFilter ? (
                <span className="block text-xs text-muted">
                  Kelas: {user.class_groups?.length
                    ? user.class_groups
                        .map(
                          (classGroup) =>
                            `${classGroup.name} · ${classGroup.academic_year_name}`,
                        )
                        .join(", ")
                    : "Belum tercatat"}
                </span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}
