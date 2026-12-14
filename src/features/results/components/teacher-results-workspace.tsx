"use client";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { AsyncFeedback } from "@/components/async-feedback";
import { EmptyState, ErrorState } from "@/components/data-state";
import { MetricGrid } from "@/components/metric-grid";
import { RoleBoundary } from "@/components/role-boundary";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/action-button";
import { FormDialog } from "@/components/ui/form-dialog";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import {
  FilterOptionsSkeleton,
  MetricStripSkeleton,
} from "@/components/ui/skeleton-patterns";
import { PageHeader } from "@/components/ui/page-header";
import { RadixSelectField } from "@/components/ui/radix-select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Pagination } from "@/components/ui/pagination";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { useAllCourses } from "@/features/academics";
import { useExamAnalytics } from "@/features/analytics";
import { useExams } from "@/features/exams";
import { usePublishResults, useResults } from "@/features/results/use-results";
import { exportExamResults } from "@/services/results.service";
const PAGE_SIZE = 25;
const resultStatus = {
  draft: { label: "Draft", tone: "neutral" as const },
  reviewed: { label: "Sudah ditinjau", tone: "warning" as const },
  published: { label: "Dipublikasikan", tone: "success" as const },
};
export function TeacherResultsWorkspace() {
  const canPublish = ["teacher", "curriculum"].includes(useAuth().user?.role ?? "");
  const courses = useAllCourses();
  const [courseFilter, setCourseFilter] = useState("all");
  const [examFilter, setExamFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [summaryExam, setSummaryExam] = useState<{
    value: string;
    label: string;
  } | null>(null);
  const selectedCourse = courseFilter === "all" ? undefined : courseFilter;
  const selectedExam = examFilter === "all" ? undefined : examFilter;
  const exams = useExams(selectedCourse, { page: 1, per_page: 100 });
  const results = useResults({
    course_id: selectedCourse,
    exam_id: selectedExam,
    search,
    page,
    per_page: pageSize,
  });
  const analytics = useExamAnalytics(summaryExam?.value ?? "");
  const publish = usePublishResults(selectedExam ?? "");
  const [exportState, setExportState] = useState<{
    error: unknown;
    isError: boolean;
    isSuccess: boolean;
    isPending: boolean;
  }>({ error: null, isError: false, isSuccess: false, isPending: false });
  async function downloadExport() {
    if (!selectedExam) return;
    setExportState({
      error: null,
      isError: false,
      isSuccess: false,
      isPending: true,
    });
    try {
      const blob = await exportExamResults(selectedExam);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "hasil-ujian.csv";
      anchor.click();
      URL.revokeObjectURL(url);
      setExportState({
        error: null,
        isError: false,
        isSuccess: true,
        isPending: false,
      });
    } catch (error) {
      setExportState({
        error,
        isError: true,
        isSuccess: false,
        isPending: false,
      });
    }
  }
  const courseOptions =
    courses.data?.map((item) => ({ value: item.id, label: item.name })) ?? [];
  const examOptions = (exams.data?.data ?? []).map((item) => ({
    value: item.id,
    label: item.title,
  }));
  const availableExamOptions =
    summaryExam &&
    !examOptions.some((option) => option.value === summaryExam.value)
      ? [summaryExam, ...examOptions]
      : examOptions;
  function openExamSummary(examId: string, examTitle: string) {
    setSummaryExam({ value: examId, label: examTitle });
    setExamFilter(examId);
    setPage(1);
  }
  return (
    <RoleBoundary allow={["superadmin", "principal", "curriculum", "teacher", "admin"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Evaluasi · Hasil ujian"
          title="Hasil ujian"
          description="Tinjau nilai dan analisis jawaban siswa, lalu publikasikan hasil yang siap."
          icon={ChartNoAxesCombined}
        />
        <section className="space-y-4">
          <FilterBar
            search={
              <FilterSearch
                label="Cari siswa atau ujian"
                placeholder="Cari nama atau identitas siswa, atau judul ujian…"
                value={search}
                onValueChange={(value) => {
                  setSearch(value);
                  setPage(1);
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
                    setExamFilter("all");
                    setSummaryExam(null);
                    setPage(1);
                  }}
                  placeholder="Semua course"
                  options={[
                    { value: "all", label: "Semua course" },
                    ...courseOptions,
                  ]}
                />
              </label>,
              <label className="field-label" key="exam">
                Ujian
                <RadixSelectField
                  value={examFilter}
                  onValueChange={(value) => {
                    setExamFilter(value);
                    if (value !== summaryExam?.value) setSummaryExam(null);
                    setPage(1);
                  }}
                  placeholder="Semua ujian"
                  options={[
                    { value: "all", label: "Semua ujian" },
                    ...availableExamOptions,
                  ]}
                />
              </label>,
            ] as const}
          />
          {courses.isLoading ? (
            <FilterOptionsSkeleton label="Memuat pilihan course" />
          ) : null}
          {exams.isLoading ? (
            <FilterOptionsSkeleton label="Memuat pilihan ujian" />
          ) : null}
          {results.isLoading ? (
            <DataTableShell>
              <DataTableSkeleton
                label="Memuat hasil ujian"
                rows={6}
                columns={[
                  { label: "Ujian", kind: "stack" },
                  { label: "Siswa", kind: "stack" },
                  { label: "Identitas", kind: "text" },
                  { label: "Nilai", kind: "numeric", align: "right" },
                  { label: "Persentase", kind: "numeric", align: "right" },
                  { label: "Status", kind: "badge" },
                  { label: "Aksi", kind: "actions", align: "center" },
                ]}
              />
            </DataTableShell>
          ) : null}
          {results.isError ? (
            <ErrorState
              label="Hasil ujian belum dapat dimuat."
              onRetry={() => void results.refetch()}
            />
          ) : null}
          {results.data && results.data.data.length === 0 ? (
            <EmptyState
              title="Belum ada hasil"
              description="Belum ada hasil yang sesuai dengan filter ini."
            />
          ) : null}
          {results.data ? (
            <>
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="ghost"
                  onClick={() => void downloadExport()}
                  disabled={
                    !selectedExam ||
                    exportState.isPending ||
                    !results.data.data.length
                  }
                >
                  {exportState.isPending
                    ? "Menyiapkan…"
                    : "Unduh CSV ujian terpilih"}
                </Button>
                {canPublish && (
                  <Button
                    disabled={
                      !selectedExam ||
                      publish.isPending ||
                      !results.data.data.length
                    }
                    onClick={() => publish.mutate()}
                  >
                    {publish.isPending
                      ? "Mempublikasikan…"
                      : "Publikasikan hasil ujian terpilih"}
                  </Button>
                )}
              </div>
              <DataTableShell>
                <AsyncFeedback
                  error={publish.error}
                  isError={publish.isError}
                  isSuccess={publish.isSuccess}
                  errorMessage="Hasil belum dapat dipublikasikan."
                  successMessage="Hasil berhasil dipublikasikan kepada siswa."
                />
                <AsyncFeedback
                  error={exportState.error}
                  isError={exportState.isError}
                  isSuccess={exportState.isSuccess}
                  errorMessage="File hasil belum dapat diunduh."
                  successMessage="File hasil berhasil disiapkan."
                />
                <DataTable
                  caption="Nilai siswa untuk ujian yang dipilih"
                  className="gradebook-table"
                >
                  <thead>
                    <tr>
                      <th>Ujian</th>
                      <th>Siswa</th>
                      <th>Identitas</th>
                      <th className="numeric-cell">Nilai</th>
                      <th className="numeric-cell">Persentase</th>
                      <th>Status</th>
                      <th className="action-column">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.data.data.map((item) => {
                      const state = resultStatus[
                        item.status as keyof typeof resultStatus
                      ] ?? { label: item.status, tone: "neutral" as const };
                      return (
                        <tr key={item.id}>
                          <td>
                            {item.exam_title}
                            <span className="block text-xs text-muted">
                              {item.course_name ??
                                courses.data?.find(
                                  (c) => c.id === item.course_id,
                                )?.name}
                            </span>
                          </td>
                          <td className="font-semibold">
                            <span className="inline-flex min-w-0 items-center gap-3">
                              <ProfileInitials name={item.student_name ?? ""} />
                              <span>{item.student_name}</span>
                            </span>
                          </td>
                          <td>{item.identifier}</td>
                          <td className="numeric-cell">
                            {item.score} / {item.max_score}
                          </td>
                          <td className="numeric-cell">
                            {item.percentage.toFixed(1)}%
                          </td>
                          <td>
                            <StatusBadge tone={state.tone}>
                              {state.label}
                            </StatusBadge>
                          </td>
                          <td className="action-column">
                            <ActionButton
                              label="Lihat ringkasan ujian"
                              icon={ChartNoAxesCombined}
                              tone="info"
                              onClick={() =>
                                openExamSummary(item.exam_id, item.exam_title)
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </DataTable>
                <Pagination
                  page={page}
                  totalPages={results.data.meta.total_pages}
                  totalItems={results.data.meta.total}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  onPageSizeChange={(value) => {
                    setPageSize(value);
                    setPage(1);
                  }}
                />
              </DataTableShell>
            </>
          ) : null}
        </section>
        {summaryExam ? (
          <FormDialog
            id="exam-results-summary"
            icon={ChartNoAxesCombined}
            eyebrow="Evaluasi · Hasil ujian"
            title={summaryExam.label}
            description="Ringkasan capaian peserta dan analisis jawaban per soal."
            onClose={() => setSummaryExam(null)}
            footer={
              <Button variant="secondary" onClick={() => setSummaryExam(null)}>
                Tutup ringkasan
              </Button>
            }
          >
            <div className="space-y-5">
              {analytics.isLoading ? (
                <div className="space-y-4">
                  <MetricStripSkeleton label="Menghitung ringkasan ujian" />
                  <DataTableShell>
                    <DataTableSkeleton
                      label="Menghitung analisis butir soal"
                      rows={5}
                      columns={[
                        { label: "Soal", kind: "stack" },
                        { label: "Dijawab", kind: "numeric", align: "right" },
                        { label: "Benar", kind: "numeric", align: "right" },
                        { label: "Akurasi", kind: "progress", align: "right" },
                      ]}
                    />
                  </DataTableShell>
                </div>
              ) : null}
              {analytics.isError ? (
                <ErrorState
                  label="Analisis ujian belum dapat dimuat."
                  onRetry={() => void analytics.refetch()}
                />
              ) : null}
              {analytics.data ? (
                <>
                  <MetricGrid
                    layout="strip"
                    metrics={[
                      {
                        key: "participants",
                        label: "Peserta",
                        value: analytics.data.participant_count,
                      },
                      {
                        key: "submitted",
                        label: "Dikumpulkan",
                        value: analytics.data.submitted_count,
                      },
                      {
                        key: "average",
                        label: "Rata-rata nilai",
                        value: Number(analytics.data.average_score.toFixed(2)),
                      },
                      {
                        key: "average_percent",
                        label: "Rata-rata (%)",
                        value: Number(analytics.data.average_percent.toFixed(2)),
                      },
                    ]}
                  />
                  {analytics.data.items.length > 0 ? (
                    <DataTableShell>
                      <DataTable caption="Analisis butir soal">
                        <thead>
                          <tr>
                            <th>Soal</th>
                            <th className="numeric-cell">Dijawab</th>
                            <th className="numeric-cell">Benar</th>
                            <th className="numeric-cell">Akurasi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analytics.data.items.map((item) => (
                            <tr key={item.question_id}>
                              <td className="max-w-xl whitespace-normal font-semibold">
                                {item.stem}
                              </td>
                              <td className="numeric-cell">
                                {item.answered_count}
                              </td>
                              <td className="numeric-cell">
                                {item.correct_count}
                              </td>
                              <td className="numeric-cell">
                                {item.accuracy.toFixed(1)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </DataTable>
                    </DataTableShell>
                  ) : (
                    <EmptyState
                      title="Belum ada analisis soal"
                      description="Analisis per soal akan tampil setelah jawaban peserta tersedia."
                    />
                  )}
                </>
              ) : null}
            </div>
          </FormDialog>
        ) : null}
      </div>
    </RoleBoundary>
  );
}
