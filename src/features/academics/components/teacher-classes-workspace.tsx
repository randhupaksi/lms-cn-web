"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  School,
} from "lucide-react";
import { EmptyState, ErrorState } from "@/components/data-state";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { RadixSelectField } from "@/components/ui/radix-select";
import { StatusBadge } from "@/components/ui/status-badge";
import { RecordListSkeleton } from "@/components/ui/skeleton-patterns";
import { RoleBoundary } from "@/components/role-boundary";
import { useAllCourses } from "@/features/academics";
import { groupTeachingCourses } from "@/features/academics/lib/teacher-class-grouping";

type CourseAction = {
  resource: "materials" | "assignments" | "exams";
  label: string;
  icon: typeof BookOpen;
};

const courseActions: CourseAction[] = [
  { resource: "materials", label: "Materi", icon: BookOpen },
  { resource: "assignments", label: "Tugas", icon: ClipboardList },
  { resource: "exams", label: "Ujian", icon: GraduationCap },
];

function courseActionHref(resource: CourseAction["resource"], courseId: string): Route {
  return `/teacher/classes/${encodeURIComponent(courseId)}/${resource}` as Route;
}

export function TeacherClassesWorkspace() {
  const courses = useAllCourses();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [academicYearFilter, setAcademicYearFilter] = useState("all");
  const searchValue = search.trim().toLocaleLowerCase("id-ID");
  const academicYearOptions = useMemo(() => {
    const years = new Map<string, { id: string; name: string; startsOn: string }>();
    for (const course of courses.data ?? []) {
      years.set(course.academic_year.id, {
        id: course.academic_year.id,
        name: course.academic_year.name,
        startsOn: course.academic_year.starts_on,
      });
    }
    return [...years.values()]
      .sort((left, right) => right.startsOn.localeCompare(left.startsOn))
      .map((year) => ({ value: year.id, label: year.name }));
  }, [courses.data]);

  const groups = useMemo(() => {
    const filtered = (courses.data ?? []).filter((course) => {
      if (statusFilter !== "all" && course.status !== statusFilter) return false;
      if (academicYearFilter !== "all" && course.academic_year.id !== academicYearFilter) return false;
      if (!searchValue) return true;
      return [
        course.name,
        course.subject.code,
        course.subject.name,
        course.class_group.name,
        course.academic_year.name,
      ].some((value) => value.toLocaleLowerCase("id-ID").includes(searchValue));
    });
    return groupTeachingCourses(filtered);
  }, [academicYearFilter, courses.data, searchValue, statusFilter]);

  return (
    <RoleBoundary allow={["teacher"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Ruang mengajar"
          title="Kelas yang diajar"
          description="Course dan mata pelajaran yang ditugaskan kepada Anda, dikelompokkan menurut kelas dan tahun ajaran."
          icon={School}
          actions={
            <Link
              className="button-secondary inline-flex items-center gap-2"
              href="/teacher/schedule"
            >
              <CalendarDays size={17} aria-hidden="true" />
              Jadwal mengajar
            </Link>
          }
        />

        <FilterBar
          search={
            <FilterSearch
              label="Cari kelas atau mata pelajaran"
              placeholder="Cari nama kelas, tahun, atau mapel…"
              value={search}
              onValueChange={setSearch}
            />
          }
          filters={[
            <label className="field-label" key="status">
              Status Course
              <RadixSelectField
                value={statusFilter}
                onValueChange={setStatusFilter}
                placeholder="Semua status"
                options={[
                  { value: "all", label: "Semua status" },
                  { value: "active", label: "Aktif" },
                  { value: "archived", label: "Diarsipkan" },
                ]}
              />
            </label>,
            <label className="field-label" key="academic-year">
              Tahun ajaran
              <RadixSelectField
                value={academicYearFilter}
                onValueChange={setAcademicYearFilter}
                placeholder="Semua tahun ajaran"
                options={[
                  { value: "all", label: "Semua tahun ajaran" },
                  ...academicYearOptions,
                ]}
              />
            </label>,
          ]}
        />

        {courses.isLoading && !courses.data ? (
          <RecordListSkeleton label="Memuat kelas dan mata pelajaran" rows={4} />
        ) : null}
        {courses.isError ? (
          <ErrorState
            label="Daftar kelas yang diajar belum dapat dimuat."
            onRetry={() => void courses.refetch()}
          />
        ) : null}
        {!courses.isLoading && !courses.isError && courses.data?.length === 0 ? (
          <EmptyState
            title="Belum ada Course yang ditugaskan"
            description="Kelas akan tampil setelah Course ditugaskan kepada akun Guru ini."
          />
        ) : null}
        {!courses.isLoading && !courses.isError && (courses.data?.length ?? 0) > 0 && groups.length === 0 ? (
          <EmptyState
            title="Tidak ada kelas yang cocok"
            description="Ubah kata pencarian atau status Course untuk melihat kelas lain."
          />
        ) : null}

        {groups.length > 0 ? (
          <div className="grid gap-5 xl:grid-cols-2">
            {groups.map((group) => (
              <section
                className="panel space-y-5 rounded-3xl border border-border p-5 sm:p-6"
                key={group.key}
                aria-label={`${group.className}, ${group.schoolYearName}`}
              >
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">{group.schoolYearName}</p>
                    <h2 className="mt-1 text-xl font-bold text-foreground">
                      {group.className}
                    </h2>
                  </div>
                  <span className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted">
                    {group.courses.length} Course
                  </span>
                </header>

                <ul className="divide-y divide-border">
                  {group.courses.map((course) => (
                    <li className="space-y-3 py-4 first:pt-0 last:pb-0" key={course.id}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold uppercase tracking-wide text-accent">
                            {course.subject.code}
                          </p>
                          <h3 className="mt-1 font-semibold text-foreground">
                            {course.subject.name}
                          </h3>
                          <p className="mt-1 text-sm text-muted">{course.name}</p>
                        </div>
                        <StatusBadge tone={course.status === "active" ? "success" : "neutral"}>
                          {course.status === "active" ? "Aktif" : "Diarsipkan"}
                        </StatusBadge>
                      </div>
                      <nav
                        className="flex flex-wrap gap-2"
                        aria-label={`Aksi ${course.subject.name} di ${group.className}`}
                      >
                        {courseActions.map(({ resource, label, icon: Icon }) => (
                          <Link
                            className="button-secondary inline-flex min-h-10 items-center gap-2"
                            href={courseActionHref(resource, course.id)}
                            key={resource}
                            aria-label={`${label} ${course.subject.name} · ${group.className}`}
                          >
                            <Icon size={15} aria-hidden="true" />
                            {label}
                          </Link>
                        ))}
                      </nav>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : null}
      </div>
    </RoleBoundary>
  );
}
