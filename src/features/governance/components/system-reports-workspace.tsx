"use client";

import { useMemo, useState } from "react";
import { BookOpenCheck, ChartNoAxesCombined, Download, ListChecks, UsersRound, type LucideIcon } from "lucide-react";
import { ErrorState, EmptyState } from "@/components/data-state";
import { PageHeader } from "@/components/ui/page-header";
import { RadixSelectField } from "@/components/ui/radix-select";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { useAuth } from "@/providers/auth-provider";
import { schoolTime, MutationFeedback } from "./governance-shared";
import { useExportSystemReport, useReportFilters, useSystemReport } from "../use-governance";
import { SystemReportsSkeleton } from "./governance-skeletons";
import {
  ActivityTrendChart,
  ClassComparisonChart,
  ContentPublicationChart,
  CourseActivityChart,
  ExamLifecycleChart,
  MonthlyAccountsChart,
  ResultThresholdChart,
  ScoreBandChart,
  SubmissionWorkflowChart,
  UserRoleDonut,
} from "./system-report-charts";

const numberFormat = new Intl.NumberFormat("id-ID");

function Metric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <article className="command-metric">
      <span className="command-metric-icon"><Icon size={22} aria-hidden="true" /></span>
      <div className="command-metric-copy">
        <span>{label}</span>
        <strong>{numberFormat.format(value)}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

export function SystemReportsWorkspace() {
  const user = useAuth().user;
  const [year, setYear] = useState("");
  const [classId, setClassId] = useState("");
  const [months, setMonths] = useState<6 | 12>(12);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const filters = useReportFilters();
  const params = useMemo(
    () => ({ year_id: year || undefined, class_id: classId || undefined, months, page, per_page: pageSize }),
    [classId, months, page, pageSize, year],
  );
  const report = useSystemReport(params);
  const download = useExportSystemReport();
  const canExport = user?.role === "admin" || user?.role === "superadmin";
  const classOptions = (filters.classes.data ?? [])
    .filter((item) => !year || item.academic_year_id === year)
    .map((item) => ({ value: item.id, label: item.name }));
  const scopeLabel = [
    year ? filters.years.data?.find((item) => item.id === year)?.name : "Semua tahun ajaran",
    classId ? classOptions.find((item) => item.value === classId)?.label : "Semua kelas",
  ].filter(Boolean).join(" · ");

  return (
    <div className="governance-workspace">
      <PageHeader
        eyebrow="Pengawasan · Laporan"
        title="Laporan sistem"
        description="Pantau pemakaian LMS, siklus ujian, aktivitas belajar, dan kondisi course dalam satu ringkasan."
        icon={ChartNoAxesCombined}
        actions={canExport ? (
          <Button
            variant="secondary"
            disabled={download.isPending || !report.data || report.isFetching}
            onClick={() => download.mutate({ year_id: year || undefined, class_id: classId || undefined, months })}
          >
            <Download size={17} aria-hidden="true" />
            {download.isPending ? "Menyiapkan…" : "Ekspor laporan Excel"}
          </Button>
        ) : undefined}
      />

      <div className="governance-guidance">
        <ChartNoAxesCombined size={23} aria-hidden="true" />
        <p>
          Akun pengguna dihitung untuk seluruh sistem. Filter tahun ajaran dan kelas membatasi data akademik; tren menghitung event belajar, bukan jumlah siswa unik. Ekspor Excel mengikuti rentang tren dan filter yang dipilih, termasuk seluruh course yang cocok. Dibuat pada {report.data ? schoolTime(report.data.generated_at) : "—"}.
        </p>
      </div>

      <section className="governance-section" aria-labelledby="system-report-filter-heading">
        <header className="governance-section-heading">
          <div>
            <p className="eyebrow">Ruang lingkup laporan</p>
            <h2 className="section-title" id="system-report-filter-heading">Filter dan periode</h2>
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              setYear("");
              setClassId("");
              setMonths(12);
              setPage(1);
            }}
          >
            Reset filter
          </Button>
        </header>
        <div className="governance-toolbar report-filter pb-5">
          <label className="field-label">
            Rentang tren
            <RadixSelectField
              value={String(months)}
              onValueChange={(value) => {
                setMonths(value === "6" ? 6 : 12);
                setPage(1);
              }}
              placeholder="Pilih rentang"
              options={[
                { value: "6", label: "6 bulan terakhir" },
                { value: "12", label: "12 bulan terakhir" },
              ]}
            />
          </label>
          <label className="field-label">
            Tahun ajaran
            <RadixSelectField
              value={year || "all"}
              onValueChange={(value) => {
                setYear(value === "all" ? "" : value);
                setClassId("");
                setPage(1);
              }}
              placeholder="Semua tahun ajaran"
              options={[
                { value: "all", label: "Semua tahun ajaran" },
                ...(filters.years.data ?? []).map((item) => ({ value: item.id, label: item.name })),
              ]}
              disabled={filters.years.isLoading || filters.years.isError}
            />
          </label>
          <label className="field-label">
            Kelas
            <RadixSelectField
              value={classId || "all"}
              onValueChange={(value) => {
                setClassId(value === "all" ? "" : value);
                setPage(1);
              }}
              placeholder="Semua kelas"
              options={[
                { value: "all", label: "Semua kelas" },
                ...classOptions,
              ]}
              disabled={filters.classes.isLoading || filters.classes.isError}
            />
          </label>
          <p className="text-sm text-muted" aria-live="polite">{scopeLabel}</p>
        </div>
      </section>

      {filters.years.isError ? <ErrorState label="Pilihan tahun ajaran belum dapat dimuat." onRetry={() => void filters.years.refetch()} /> : null}
      {filters.classes.isError ? <ErrorState label="Pilihan kelas belum dapat dimuat." onRetry={() => void filters.classes.refetch()} /> : null}
      {canExport ? <MutationFeedback mutation={download} success="Laporan sistem Excel siap diunduh." /> : null}

      {report.isLoading ? <SystemReportsSkeleton /> : null}
      {report.isError ? <ErrorState label="Laporan sistem belum dapat dimuat." onRetry={() => void report.refetch()} /> : null}
      {report.data ? (
        <>
          {report.isFetching ? <p className="text-xs text-muted" role="status">Memperbarui laporan…</p> : null}
          <div className="command-metrics">
            <Metric
              icon={UsersRound}
              label="Pengguna aktif"
              value={report.data.summary.active_users}
              detail={`${numberFormat.format(report.data.summary.inactive_users)} akun nonaktif · seluruh sistem`}
            />
            <Metric
              icon={ChartNoAxesCombined}
              label="Course aktif"
              value={report.data.summary.active_courses}
              detail="Sesuai filter akademik"
            />
            <Metric
              icon={BookOpenCheck}
              label="Ujian terbit"
              value={report.data.summary.published_exams}
              detail="Sesuai filter akademik"
            />
            <Metric
              icon={ListChecks}
              label="Tugas perlu dinilai"
              value={report.data.summary.pending_grading}
              detail="Submission berstatus menunggu penilaian"
            />
          </div>

          <nav className="flex flex-wrap gap-2" aria-label="Bagian laporan sistem">
            <a className="button-ghost" href="#system-report-activity">Pengguna dan aktivitas</a>
            <a className="button-ghost" href="#system-report-learning">Konten dan pengumpulan</a>
            <a className="button-ghost" href="#system-report-assessment">Ujian dan hasil</a>
            <a className="button-ghost" href="#system-report-academic">Perbandingan akademik</a>
          </nav>

          <section id="system-report-activity" className="space-y-4" aria-labelledby="system-report-activity-title">
            <div><p className="eyebrow">Jangkauan sistem</p><h2 className="section-title" id="system-report-activity-title">Pengguna dan aktivitas</h2><p className="text-sm text-muted">Perubahan jumlah akun dan event pembelajaran pada periode laporan.</p></div>
            <div className="grid gap-5 xl:grid-cols-2">
              <UserRoleDonut data={report.data.role_counts} />
              <MonthlyAccountsChart data={report.data.monthly_accounts} />
              <ActivityTrendChart data={report.data.activity_trend} />
              <CourseActivityChart data={report.data.course_activity} />
            </div>
          </section>

          <section id="system-report-learning" className="space-y-4" aria-labelledby="system-report-learning-title">
            <div><p className="eyebrow">Ruang belajar</p><h2 className="section-title" id="system-report-learning-title">Konten dan pengumpulan</h2><p className="text-sm text-muted">Status publikasi materi serta status pengerjaan kuis, ujian, dan tugas.</p></div>
            <div className="grid gap-5 xl:grid-cols-2">
              <ContentPublicationChart data={report.data.content_states} />
              <SubmissionWorkflowChart data={report.data.submission_states} />
            </div>
          </section>

          <section id="system-report-assessment" className="space-y-4" aria-labelledby="system-report-assessment-title">
            <div><p className="eyebrow">Evaluasi</p><h2 className="section-title" id="system-report-assessment-title">Ujian dan hasil</h2><p className="text-sm text-muted">Siklus ujian, distribusi hasil publik, dan pencapaian terhadap acuan sekolah.</p></div>
            <div className="grid gap-5 xl:grid-cols-2">
              <ExamLifecycleChart data={report.data.exam_states} />
              <ResultThresholdChart data={report.data.result_summary} />
              <ScoreBandChart data={report.data.score_bands} />
            </div>
          </section>

          <section id="system-report-academic" className="space-y-4" aria-labelledby="system-report-academic-title">
            <div><p className="eyebrow">Akademik</p><h2 className="section-title" id="system-report-academic-title">Perbandingan kelas dan Course</h2><p className="text-sm text-muted">Cakupan siswa, Course, ujian, hasil, dan aktivitas belajar.</p></div>
            <ClassComparisonChart data={report.data.classes} />
          </section>

          <section className="governance-section" aria-labelledby="system-course-report-heading">
            <header className="governance-section-heading">
              <div>
                <p className="eyebrow">Rekap akademik</p>
                <h2 className="section-title" id="system-course-report-heading">Laporan per Course</h2>
              </div>
              <span className="text-sm text-muted">{numberFormat.format(report.data.course_meta.total)} course</span>
            </header>
            <p className="px-5 pb-3 text-sm text-muted">
              Rerata dan hasil publik mencakup ujian yang sudah dipublikasikan. Perlu dinilai menghitung submission tugas yang masih menunggu penilaian.
            </p>
            <DataTable caption="Laporan pembelajaran per course" className="report-table system-course-report-table">
              <thead>
                <tr>
                  <th scope="col">Course / kelas</th>
                  <th scope="col">Siswa</th>
                  <th scope="col">Guru</th>
                  <th scope="col">Ujian</th>
                  <th scope="col">Attempt selesai</th>
                  <th scope="col">Hasil publik</th>
                  <th scope="col">Rerata</th>
                  <th scope="col">Di bawah referensi</th>
                  <th scope="col">Tugas</th>
                  <th scope="col">Perlu dinilai</th>
                </tr>
              </thead>
              <tbody>
                {report.data.courses.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">
                      <strong>{row.name}</strong>
                      <p className="mt-1 text-xs text-muted">{row.class_name} · {row.year_name}</p>
                    </th>
                    <td>{numberFormat.format(row.students)}</td>
                    <td>{numberFormat.format(row.teachers)}</td>
                    <td>{numberFormat.format(row.exams)}</td>
                    <td>{numberFormat.format(row.submitted_attempts)}</td>
                    <td>{numberFormat.format(row.published_results)}</td>
                    <td><span className="report-score">{row.average_score === null ? "—" : `${row.average_score.toFixed(1)}%`}</span></td>
                    <td>{numberFormat.format(row.below_reference)} <span className="text-xs text-muted">(&lt;{row.passing_reference}%)</span></td>
                    <td>{numberFormat.format(row.assignments)}</td>
                    <td>{numberFormat.format(row.pending_grading)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            {report.data.courses.length === 0 ? (
              <div className="px-5 pb-5">
                <EmptyState title="Belum ada course pada filter ini" description="Pilih tahun ajaran atau kelas lain untuk memperluas laporan." />
              </div>
            ) : null}
            <div className="px-5 pb-5">
              <Pagination
                page={report.data.course_meta.page}
                totalPages={report.data.course_meta.total_pages}
                totalItems={report.data.course_meta.total}
                pageSize={report.data.course_meta.page_size}
                onPageChange={setPage}
                onPageSizeChange={(value) => {
                  setPageSize(value);
                  setPage(1);
                }}
                disabled={report.isFetching}
              />
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
