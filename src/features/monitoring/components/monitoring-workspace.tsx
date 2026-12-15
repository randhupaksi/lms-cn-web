"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import {
  Activity,
  CalendarClock,
  ChartNoAxesCombined,
  Radar,
} from "lucide-react";
import { EmptyState, ErrorState } from "@/components/data-state";
import { MetricGrid } from "@/components/metric-grid";
import { BackAction } from "@/components/ui/back-action";
import { ActionButton } from "@/components/ui/action-button";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { RadixSelectField } from "@/components/ui/radix-select";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import {
  FilterOptionsSkeleton,
  MetricStripSkeleton,
} from "@/components/ui/skeleton-patterns";
import { useAllCourses } from "@/features/academics";
import { useExam, useExams } from "@/features/exams";
import { TeacherResultsWorkspace } from "@/features/results/components/teacher-results-workspace";
import { useExamMonitoring } from "@/features/monitoring/use-monitoring";
import { usePageBreadcrumbTitle } from "@/components/app-shell";
import { formatWibDateTime } from "@/lib/date-time";
import { useAuth } from "@/providers/auth-provider";

const PAGE_SIZE = 25;
const statusLabels: Record<string, string> = {
  not_started: "Belum mulai",
  in_progress: "Mengerjakan",
  submitted: "Dikumpulkan",
  expired: "Kedaluwarsa",
};
const statusTones = {
  not_started: "neutral",
  in_progress: "warning",
  submitted: "success",
  expired: "danger",
} as const;

type MonitoringBasePath = "/admin/monitoring" | "/teacher/monitoring";

export function MonitoringWorkspace({
  basePath,
  examId,
}: {
  basePath: MonitoringBasePath;
  examId?: string;
}) {
  const { user } = useAuth();
  const canOpenUnifiedAdminResults =
    basePath === "/admin/monitoring" &&
    ["admin", "superadmin", "principal"].includes(user?.role ?? "");

  return examId ? (
    <MonitoringDetail
      examId={examId}
      showResultsAction={canOpenUnifiedAdminResults}
    />
  ) : canOpenUnifiedAdminResults ? (
    <AdminMonitoringOverview />
  ) : (
    <MonitoringExamList basePath={basePath} />
  );
}

function AdminMonitoringOverview() {
  const searchParams = useSearchParams();
  const showResults = searchParams.get("view") === "results";
  const resultsParams = new URLSearchParams();
  resultsParams.set("view", "results");
  for (const key of ["exam_id", "course_id", "search"]) {
    const value = searchParams.get(key);
    if (value) resultsParams.set(key, value);
  }

  return (
    <div className="space-y-6">
      <nav
        className="flex flex-wrap gap-2"
        aria-label="Bagian monitoring ujian"
      >
        <Link
          className={showResults ? "button-secondary" : "button-primary"}
          href="/admin/monitoring"
          aria-current={showResults ? undefined : "page"}
        >
          Monitoring
        </Link>
        <Link
          className={showResults ? "button-primary" : "button-secondary"}
          href={`/admin/monitoring?${resultsParams.toString()}` as Route}
          aria-current={showResults ? "page" : undefined}
        >
          Hasil ujian
        </Link>
      </nav>
      {showResults ? (
        <TeacherResultsWorkspace
          audience="admin"
          initialFilters={{
            courseId: searchParams.get("course_id") ?? undefined,
            examId: searchParams.get("exam_id") ?? undefined,
            search: searchParams.get("search") ?? undefined,
          }}
        />
      ) : (
        <MonitoringExamList basePath="/admin/monitoring" />
      )}
    </div>
  );
}

function MonitoringExamList({ basePath }: { basePath: MonitoringBasePath }) {
  const router = useRouter();
  const courses = useAllCourses();
  const [courseFilter, setCourseFilter] = useState("all");
  const [examSearch, setExamSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [examPage, setExamPage] = useState(1);
  const [examPageSize, setExamPageSize] = useState(PAGE_SIZE);
  const courseId = courseFilter === "all" ? undefined : courseFilter;
  const exams = useExams(courseId, {
    search: examSearch,
    status: statusFilter === "all" ? undefined : statusFilter,
    page: examPage,
    per_page: examPageSize,
  });
  const courseOptions =
    courses.data?.map((item) => ({ value: item.id, label: item.name })) ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Operasional · Monitoring"
        title="Monitoring ujian"
        description="Pantau progres dan status peserta dengan pembaruan otomatis setiap 10 detik."
        icon={Activity}
      />
      <section className="space-y-4" aria-label="Daftar ujian">
        <FilterBar
          search={
            <FilterSearch
              label="Cari ujian"
              placeholder="Cari judul ujian…"
              value={examSearch}
              onValueChange={(value) => {
                setExamSearch(value);
                setExamPage(1);
              }}
            />
          }
          filters={[
            <label className="field-label" key="course">
              Course
              <RadixSelectField
                value={courseFilter}
                onValueChange={(value) => {
                  setCourseFilter(value);
                  setExamPage(1);
                }}
                placeholder="Semua course"
                options={[
                  { value: "all", label: "Semua course" },
                  ...courseOptions,
                ]}
              />
            </label>,
            <label className="field-label" key="status">
              Status ujian
              <RadixSelectField
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setExamPage(1);
                }}
                placeholder="Semua status"
                options={[
                  { value: "all", label: "Semua status" },
                  { value: "draft", label: "Draft" },
                  { value: "published", label: "Dipublikasikan" },
                ]}
              />
            </label>,
          ] as const}
        />

        {courses.isLoading ? (
          <FilterOptionsSkeleton label="Memuat pilihan course" />
        ) : null}
        {exams.isLoading ? (
          <DataTableShell>
            <DataTableSkeleton
              label="Memuat daftar ujian untuk monitoring"
              className="monitoring-table"
              rows={5}
              columns={[
                { label: "Ujian", kind: "stack" },
                { label: "Course", kind: "text" },
                { label: "Status", kind: "badge" },
                { label: "Jadwal", kind: "text" },
                { label: "Aksi", kind: "actions", align: "center" },
              ]}
            />
          </DataTableShell>
        ) : null}
        {exams.isError ? (
          <ErrorState
            label="Daftar ujian belum dapat dimuat."
            onRetry={() => void exams.refetch()}
          />
        ) : null}
        {!exams.isLoading && !exams.isError && exams.data?.data.length === 0 ? (
          <EmptyState
            title="Belum ada ujian"
            description="Belum ada ujian yang sesuai dengan filter ini."
          />
        ) : null}
        {exams.data?.data.length ? (
          <DataTableShell>
            <DataTable caption="Ujian yang dipantau" className="monitoring-table">
              <thead>
                <tr>
                  <th>Ujian</th>
                  <th>Course</th>
                  <th>Status</th>
                  <th>Jadwal</th>
                  <th className="action-column">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {exams.data.data.map((exam) => (
                  <tr key={exam.id}>
                    <td className="font-semibold">{exam.title}</td>
                    <td>
                      {exam.course_name ??
                        courses.data?.find((item) => item.id === exam.course_id)
                          ?.name}
                    </td>
                    <td>
                      <StatusBadge
                        tone={exam.status === "published" ? "success" : "neutral"}
                      >
                        {exam.status}
                      </StatusBadge>
                    </td>
                    <td>{formatWibDateTime(exam.starts_at)}</td>
                    <td className="action-column">
                      <ActionButton
                        icon={Radar}
                        label={`Lihat monitoring ${exam.title}`}
                        tone="success"
                        onClick={() =>
                          router.push(`${basePath}/${exam.id}` as Route)
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination
              page={examPage}
              totalPages={exams.data.meta.total_pages}
              totalItems={exams.data.meta.total}
              pageSize={examPageSize}
              onPageChange={setExamPage}
              onPageSizeChange={(value) => {
                setExamPageSize(value);
                setExamPage(1);
              }}
            />
          </DataTableShell>
        ) : null}
      </section>
    </div>
  );
}

function MonitoringDetail({
  examId,
  showResultsAction,
}: {
  examId: string;
  showResultsAction: boolean;
}) {
  const exam = useExam(examId);
  const [participantSearch, setParticipantSearch] = useState("");
  const [participantPage, setParticipantPage] = useState(1);
  const [participantPageSize, setParticipantPageSize] = useState(PAGE_SIZE);
  const monitoring = useExamMonitoring(examId, {
    search: participantSearch,
    page: participantPage,
    per_page: participantPageSize,
  });
  const participants = monitoring.data?.data.participants ?? [];
  usePageBreadcrumbTitle(exam.data?.title);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <BackAction />
        <PageHeader
          eyebrow="Operasional · Monitoring ujian"
          title={exam.data?.title ?? "Detail monitoring"}
          description={
            exam.data?.course_name
              ? `Pantau progres peserta ${exam.data.course_name} dengan pembaruan tiap 10 detik.`
              : "Pantau progres dan status peserta dengan pembaruan otomatis setiap 10 detik."
          }
          icon={Activity}
        />
      </div>

      {exam.isLoading ? (
        <div className="space-y-5">
          <MetricStripSkeleton label="Memuat ringkasan peserta" />
          <DataTableShell>
            <DataTableSkeleton
              label="Memuat status peserta ujian"
              rows={6}
              columns={[
                { label: "Peserta", kind: "stack" },
                { label: "Identitas", kind: "text" },
                { label: "Status", kind: "badge" },
                { label: "Terjawab", kind: "progress", align: "right" },
                { label: "Aktivitas terakhir", kind: "text" },
              ]}
            />
          </DataTableShell>
        </div>
      ) : null}
      {exam.isError ? (
        <ErrorState
          label="Detail ujian belum dapat dimuat."
          onRetry={() => void exam.refetch()}
        />
      ) : null}
      {!exam.isLoading && !exam.isError && exam.data ? (
        <>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-2">
              <CalendarClock size={16} aria-hidden="true" />
              Mulai {formatWibDateTime(exam.data.starts_at)}
            </span>
            <StatusBadge
              tone={exam.data.status === "published" ? "success" : "neutral"}
            >
              {exam.data.status}
            </StatusBadge>
            {showResultsAction ? (
              <Link
                className="button-secondary inline-flex items-center gap-2"
                href={`/admin/monitoring?view=results&exam_id=${encodeURIComponent(examId)}&course_id=${encodeURIComponent(exam.data.course_id)}` as Route}
              >
                <ChartNoAxesCombined size={16} aria-hidden="true" />
                Lihat hasil
              </Link>
            ) : null}
          </div>

          {monitoring.isLoading ? (
            <div className="space-y-5">
              <MetricStripSkeleton label="Memuat ringkasan peserta" />
              <DataTableShell>
                <DataTableSkeleton
                  label="Memuat status peserta ujian"
                  rows={6}
                  columns={[
                    { label: "Peserta", kind: "stack" },
                    { label: "Identitas", kind: "text" },
                    { label: "Status", kind: "badge" },
                    { label: "Terjawab", kind: "progress", align: "right" },
                    { label: "Aktivitas terakhir", kind: "text" },
                  ]}
                />
              </DataTableShell>
            </div>
          ) : null}
          {monitoring.isError ? (
            <ErrorState
              label="Monitoring peserta belum dapat dimuat."
              onRetry={() => void monitoring.refetch()}
            />
          ) : null}
          {monitoring.data ? (
            <div className="space-y-5">
              <MetricGrid
                layout="strip"
                metrics={[
                  {
                    key: "total",
                    label: "Total peserta",
                    value: monitoring.data.data.total,
                  },
                  {
                    key: "not_started",
                    label: "Belum mulai",
                    value: monitoring.data.data.not_started,
                  },
                  {
                    key: "in_progress",
                    label: "Mengerjakan",
                    value: monitoring.data.data.in_progress,
                  },
                  {
                    key: "submitted",
                    label: "Dikumpulkan",
                    value: monitoring.data.data.submitted,
                  },
                ]}
              />
              <FilterBar>
                <FilterSearch
                  label="Cari peserta"
                  placeholder="Cari nama atau identitas siswa…"
                  value={participantSearch}
                  onValueChange={(value) => {
                    setParticipantSearch(value);
                    setParticipantPage(1);
                  }}
                />
              </FilterBar>
              {participants.length === 0 ? (
                <EmptyState
                  title="Belum ada peserta"
                  description="Tidak ada peserta yang sesuai dengan pencarian saat ini."
                />
              ) : (
                <DataTableShell>
                  <DataTable caption="Status peserta ujian">
                    <thead>
                      <tr>
                        <th>Peserta</th>
                        <th>Identitas</th>
                        <th>Status</th>
                        <th className="numeric-cell">Terjawab</th>
                        <th>Aktivitas terakhir</th>
                      </tr>
                    </thead>
                    <tbody>
                      {participants.map((participant) => (
                        <tr key={participant.student_id}>
                          <td className="font-semibold">
                            <span className="inline-flex min-w-0 items-center gap-3">
                              <ProfileInitials name={participant.student_name} />
                              <span>{participant.student_name}</span>
                            </span>
                          </td>
                          <td>{participant.identifier}</td>
                          <td>
                            <StatusBadge tone={statusTones[participant.status]}>
                              {statusLabels[participant.status] ??
                                participant.status}
                            </StatusBadge>
                          </td>
                          <td className="numeric-cell">
                            {participant.answered_count}
                          </td>
                          <td>
                            {participant.last_activity_at
                              ? formatWibDateTime(participant.last_activity_at)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </DataTable>
                  <Pagination
                    page={participantPage}
                    totalPages={monitoring.data.meta.total_pages}
                    totalItems={monitoring.data.meta.total}
                    pageSize={participantPageSize}
                    onPageChange={setParticipantPage}
                    onPageSizeChange={(value) => {
                      setParticipantPageSize(value);
                      setParticipantPage(1);
                    }}
                  />
                </DataTableShell>
              )}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
