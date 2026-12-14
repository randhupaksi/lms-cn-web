import type { ReactNode } from "react";
import {
  DataTableSkeleton,
  SkeletonBlock,
  SkeletonRegion,
} from "@/components/ui/skeleton";

function SectionHeadingSkeleton() {
  return (
    <header className="governance-section-heading">
      <div className="governance-skeleton-heading-copy">
        <SkeletonBlock className="governance-skeleton-eyebrow" />
        <SkeletonBlock className="governance-skeleton-title" />
      </div>
      <SkeletonBlock className="governance-skeleton-action" />
    </header>
  );
}

function CommandMetricSkeleton() {
  return (
    <div className="command-metric">
      <SkeletonBlock className="command-metric-icon governance-skeleton-icon" />
      <div className="command-metric-copy governance-skeleton-metric-copy">
        <SkeletonBlock className="governance-skeleton-line" />
        <SkeletonBlock className="governance-skeleton-metric-value" />
        <SkeletonBlock className="governance-skeleton-meta" />
      </div>
    </div>
  );
}

function PrioritySkeleton() {
  return (
    <div className="command-priority">
      <SkeletonBlock className="command-priority-number governance-skeleton-number" />
      <div className="governance-skeleton-priority-copy">
        <SkeletonBlock className="governance-skeleton-title" />
        <SkeletonBlock className="governance-skeleton-line" />
      </div>
      <SkeletonBlock className="governance-skeleton-arrow" />
    </div>
  );
}

export function ControlCenterSkeleton() {
  return (
    <SkeletonRegion label="Memuat ringkasan tata kelola sekolah">
      <div className="governance-control-skeleton">
        <div className="command-metrics">
          {[0, 1, 2].map((item) => (
            <CommandMetricSkeleton key={item} />
          ))}
        </div>
        <section className="governance-section">
          <SectionHeadingSkeleton />
          <div className="governance-skeleton-section-body">
            <SkeletonBlock className="governance-skeleton-cycle" />
            <div className="governance-skeleton-legend">
              {[0, 1, 2, 3].map((item) => (
                <span key={item}>
                  <SkeletonBlock className="governance-skeleton-meta" />
                  <SkeletonBlock className="governance-skeleton-number-small" />
                </span>
              ))}
            </div>
          </div>
        </section>
        <section className="governance-section">
          <SectionHeadingSkeleton />
          <div className="governance-skeleton-section-body governance-skeleton-priorities">
            {[0, 1].map((item) => (
              <PrioritySkeleton key={item} />
            ))}
            <div className="governance-skeleton-footer">
              <SkeletonBlock className="governance-skeleton-line" />
              <SkeletonBlock className="governance-skeleton-action" />
            </div>
          </div>
        </section>
        <div className="command-main-grid">
          {[0, 1].map((section) => (
            <section className="governance-section" key={section}>
              <SectionHeadingSkeleton />
              <div className="governance-skeleton-section-body governance-skeleton-agenda">
                {[0, 1, 2].map((item) => (
                  <div className="governance-skeleton-agenda-item" key={item}>
                    <SkeletonBlock className="governance-skeleton-icon" />
                    <span>
                      <SkeletonBlock className="governance-skeleton-title" />
                      <SkeletonBlock className="governance-skeleton-meta" />
                    </span>
                    <SkeletonBlock className="skeleton-cell-badge" />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
        <section className="governance-section">
          <SectionHeadingSkeleton />
          <div className="governance-skeleton-ledger">
            {[0, 1, 2, 3, 4].map((item) => (
              <div className="governance-skeleton-ledger-row" key={item}>
                <span>
                  <SkeletonBlock className="governance-skeleton-line" />
                  <SkeletonBlock className="governance-skeleton-meta" />
                </span>
                <SkeletonBlock className="governance-skeleton-track" />
                <SkeletonBlock className="governance-skeleton-number-small" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </SkeletonRegion>
  );
}

export function QualityWorkspaceSkeleton() {
  return (
    <SkeletonRegion label="Memuat ringkasan kualitas data">
      <div className="governance-quality-skeleton">
        <div className="quality-summary">
          <SkeletonBlock className="governance-skeleton-summary-number" />
          <span>
            <SkeletonBlock className="governance-skeleton-title" />
            <SkeletonBlock className="governance-skeleton-line" />
            <SkeletonBlock className="governance-skeleton-meta" />
          </span>
        </div>
        <div className="quality-grid">
          {[0, 1, 2, 3].map((item) => (
            <section className="quality-group" key={item}>
              <div className="quality-group-heading">
                <SkeletonBlock className="governance-skeleton-number-small" />
                <SkeletonBlock className="governance-skeleton-icon" />
              </div>
              <SkeletonBlock className="governance-skeleton-title" />
              <SkeletonBlock className="governance-skeleton-line" />
              <div className="governance-skeleton-sample-list">
                {[0, 1, 2].map((sample) => (
                  <SkeletonBlock
                    className="governance-skeleton-meta"
                    key={sample}
                  />
                ))}
              </div>
              <SkeletonBlock className="governance-skeleton-action" />
            </section>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

function SettingsFieldSkeleton({ wide = false }: { wide?: boolean }) {
  return (
    <div
      className={`governance-skeleton-field ${wide ? "governance-form-wide" : ""}`}
    >
      <SkeletonBlock className="governance-skeleton-meta" />
      <SkeletonBlock className="governance-skeleton-control" />
    </div>
  );
}

export function SettingsFormSkeleton() {
  return (
    <SkeletonRegion label="Memuat formulir pengaturan sekolah">
      <div className="settings-layout">
        <section className="governance-section">
          <SectionHeadingSkeleton />
          <div className="governance-form-grid governance-skeleton-form p-6">
            <SettingsFieldSkeleton wide />
            <SettingsFieldSkeleton wide />
            <SettingsFieldSkeleton />
            <SettingsFieldSkeleton />
            <SettingsFieldSkeleton wide />
            <div className="governance-form-wide governance-skeleton-form-actions">
              <SkeletonBlock className="governance-skeleton-action" />
            </div>
          </div>
        </section>
        <aside className="settings-aside settings-skeleton-aside">
          <SkeletonBlock className="governance-skeleton-title" />
          <SkeletonBlock className="governance-skeleton-line" />
          <SkeletonBlock className="governance-skeleton-line-short" />
          <hr />
          <SkeletonBlock className="governance-skeleton-title" />
          <SkeletonBlock className="governance-skeleton-line" />
          <SkeletonBlock className="governance-skeleton-line-short" />
          <hr />
          <div className="settings-skeleton-meta-list">
            {[0, 1, 2].map((item) => (
              <span key={item}>
                <SkeletonBlock className="governance-skeleton-meta" />
                <SkeletonBlock className="governance-skeleton-number-small" />
              </span>
            ))}
          </div>
          <SkeletonBlock className="governance-skeleton-meta" />
          <SkeletonBlock className="governance-skeleton-meta" />
        </aside>
      </div>
    </SkeletonRegion>
  );
}

export function SettingsHistorySkeleton() {
  return (
    <SkeletonRegion label="Memuat riwayat pengaturan sekolah">
      <div className="settings-history">
        {[0, 1, 2].map((item) => (
          <div className="settings-history-skeleton-row" key={item}>
            <SkeletonBlock className="governance-skeleton-icon" />
            <span>
              <SkeletonBlock className="governance-skeleton-title" />
              <SkeletonBlock className="governance-skeleton-meta" />
            </span>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

export function CalendarWorkspaceSkeleton() {
  return (
    <SkeletonRegion label="Memuat kalender ujian">
      <div className="calendar-layout governance-calendar-skeleton">
        <section
          className="governance-section school-calendar"
          aria-label="Kalender bulanan"
        >
          <div className="calendar-skeleton-heading">
            <SkeletonBlock className="governance-skeleton-title" />
            <div className="calendar-skeleton-controls">
              <SkeletonBlock />
              <SkeletonBlock />
              <SkeletonBlock />
            </div>
          </div>
          <div
            className="school-calendar-week calendar-skeleton-week"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4, 5, 6].map((item) => (
              <SkeletonBlock className="calendar-skeleton-weekday" key={item} />
            ))}
          </div>
          <div
            className="school-calendar-grid calendar-skeleton-grid"
            aria-hidden="true"
          >
            {Array.from({ length: 42 }, (_, item) => (
              <SkeletonBlock key={item} />
            ))}
          </div>
          <div className="calendar-key">
            <SkeletonBlock className="governance-skeleton-line" />
          </div>
        </section>
        <section
          className="governance-section calendar-agenda"
          aria-label="Jadwal ujian"
        >
          <header className="governance-section-heading">
            <div className="governance-skeleton-heading-copy">
              <SkeletonBlock className="governance-skeleton-eyebrow" />
              <SkeletonBlock className="governance-skeleton-title" />
            </div>
          </header>
          <div className="calendar-skeleton-agenda">
            {[0, 1, 2].map((item) => (
              <div className="calendar-skeleton-agenda-item" key={item}>
                <SkeletonBlock className="governance-skeleton-icon" />
                <span>
                  <SkeletonBlock className="governance-skeleton-title" />
                  <SkeletonBlock className="governance-skeleton-meta" />
                  <SkeletonBlock className="governance-skeleton-line" />
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </SkeletonRegion>
  );
}

export function ReportsTableSkeleton() {
  return (
    <DataTableSkeleton
      label="Memuat laporan pembelajaran"
      className="report-table"
      rows={6}
      columns={[
        { label: "Course / kelas", kind: "stack" },
        { label: "Siswa", kind: "numeric", align: "right" },
        { label: "Guru", kind: "numeric", align: "right" },
        { label: "Ujian", kind: "numeric", align: "right" },
        { label: "Attempt selesai", kind: "numeric", align: "right" },
        { label: "Hasil publik", kind: "numeric", align: "right" },
        { label: "Rerata", kind: "numeric", align: "right" },
        { label: "Di bawah referensi", kind: "numeric", align: "right" },
        { label: "Tugas", kind: "numeric", align: "right" },
        { label: "Perlu dinilai", kind: "numeric", align: "right" },
      ]}
    />
  );
}

export function SystemReportsSkeleton() {
  return (
    <SkeletonRegion label="Memuat laporan sistem">
      <SystemReportsContentSkeleton />
    </SkeletonRegion>
  );
}

export function SystemReportsFilterSkeleton() {
  return (
    <section className="governance-section system-report-filter-skeleton" aria-hidden="true">
      <header className="governance-section-heading">
        <div className="governance-skeleton-heading-copy">
          <SkeletonBlock className="governance-skeleton-eyebrow" />
          <SkeletonBlock className="governance-skeleton-title" />
        </div>
        <SkeletonBlock className="governance-skeleton-action" />
      </header>
      <div className="system-report-filter-skeleton-fields">
        {[0, 1, 2].map((item) => (
          <div className="governance-skeleton-field" key={item}>
            <SkeletonBlock className="governance-skeleton-meta" />
            <SkeletonBlock className="governance-skeleton-control" />
          </div>
        ))}
      </div>
      <SkeletonBlock className="system-report-filter-skeleton-scope" />
    </section>
  );
}

export function SystemReportsGuidanceSkeleton() {
  return (
    <div className="governance-guidance system-report-guidance-skeleton" aria-hidden="true">
      <SkeletonBlock className="system-report-guidance-skeleton-icon" />
      <span>
        <SkeletonBlock className="governance-skeleton-line" />
        <SkeletonBlock className="governance-skeleton-line-short" />
      </span>
    </div>
  );
}

type SystemReportChartKind =
  | "roles"
  | "monthly-accounts"
  | "activity-trend"
  | "course-activity"
  | "content-states"
  | "submission-states"
  | "exam-lifecycle"
  | "result-threshold"
  | "score-bands"
  | "class-comparison";

function SystemReportChartHeadingSkeleton({ action = false }: { action?: boolean }) {
  return (
    <header className="governance-section-heading">
      <div className="governance-skeleton-heading-copy">
        <SkeletonBlock className="governance-skeleton-eyebrow" />
        <SkeletonBlock className="governance-skeleton-title" />
      </div>
      {action ? <SkeletonBlock className="governance-skeleton-meta system-report-skeleton-chart-action" /> : null}
    </header>
  );
}

function SystemReportDonutSkeleton({ rows, plainLast = false }: { rows: number; plainLast?: boolean }) {
  return (
    <div className="system-report-skeleton-donut-layout">
      <div className="system-report-skeleton-donut">
        <span className="system-report-skeleton-donut-center">
          <SkeletonBlock className="governance-skeleton-number-small" />
          <SkeletonBlock className="governance-skeleton-meta" />
        </span>
      </div>
      <div className="system-report-skeleton-legend">
        {Array.from({ length: rows }, (_, item) => (
          <div key={item}>
            <span>
              {plainLast && item === rows - 1 ? null : <SkeletonBlock className="system-report-skeleton-dot" />}
              <SkeletonBlock className="governance-skeleton-line" />
            </span>
            <span className="system-report-skeleton-legend-values">
              <SkeletonBlock className="governance-skeleton-number-small" />
              <SkeletonBlock className="governance-skeleton-meta" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SystemReportMonthlyChartSkeleton() {
  return (
    <div className="system-report-skeleton-monthly-chart">
      <div className="system-report-skeleton-axis">
        {[0, 1, 2].map((item) => <SkeletonBlock className="governance-skeleton-meta" key={item} />)}
      </div>
      <div className="system-report-skeleton-monthly-plot">
        <div className="system-report-skeleton-gridlines">
          {[0, 1, 2].map((item) => <span key={item} />)}
        </div>
        <div className="system-report-skeleton-bars">
          {Array.from({ length: 12 }, (_, item) => <SkeletonBlock className="system-report-skeleton-bar" key={item} />)}
        </div>
        <div className="system-report-skeleton-month-labels">
          {Array.from({ length: 6 }, (_, item) => <SkeletonBlock className="governance-skeleton-meta" key={item} />)}
        </div>
      </div>
    </div>
  );
}

function SystemReportActivityTrendSkeleton() {
  return (
    <div className="system-report-skeleton-trend">
      <div className="system-report-skeleton-axis">
        {[0, 1, 2].map((item) => <SkeletonBlock className="governance-skeleton-meta" key={item} />)}
      </div>
      <div className="system-report-skeleton-trend-plot">
        {[0, 1, 2].map((item) => <span className="system-report-skeleton-trend-gridline" key={item} />)}
        <svg viewBox="0 0 100 56" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="0,43 16,36 32,39 48,20 64,29 80,15 100,18" />
          <polyline points="0,35 16,40 32,27 48,34 64,18 80,24 100,10" />
          <polyline points="0,49 16,44 32,47 48,38 64,42 80,32 100,36" />
          <polyline points="0,27 16,20 32,31 48,24 64,30 80,18 100,25" />
        </svg>
        <div className="system-report-skeleton-month-labels">
          {Array.from({ length: 6 }, (_, item) => <SkeletonBlock className="governance-skeleton-meta" key={item} />)}
        </div>
      </div>
    </div>
  );
}

function SystemReportRankedRowsSkeleton({ rows, secondary = false }: { rows: number; secondary?: boolean }) {
  return (
    <div className="system-report-skeleton-ranked-rows">
      {Array.from({ length: rows }, (_, item) => (
        <div className="system-report-skeleton-ranked-row" key={item}>
          <span>
            <SkeletonBlock className="governance-skeleton-line" />
            {secondary ? <SkeletonBlock className="governance-skeleton-meta" /> : null}
          </span>
          <div className="system-report-skeleton-track"><SkeletonBlock className="system-report-skeleton-track-fill" /></div>
          <SkeletonBlock className="governance-skeleton-number-small" />
        </div>
      ))}
    </div>
  );
}

function SystemReportStackedRowsSkeleton({ rows, secondary = false }: { rows: number; secondary?: boolean }) {
  return (
    <div className="system-report-skeleton-stacked-rows">
      <div className="system-report-skeleton-summary-legend">
        {Array.from({ length: secondary ? 5 : 4 }, (_, item) => (
          <span key={item}>
            <SkeletonBlock className="system-report-skeleton-dot" />
            <SkeletonBlock className="governance-skeleton-meta" />
          </span>
        ))}
      </div>
      {Array.from({ length: rows }, (_, item) => (
        <div className="system-report-skeleton-stacked-row" key={item}>
          <SkeletonBlock className="governance-skeleton-line" />
          <div className="system-report-skeleton-segments">
            {[0, 1, 2, 3].map((segment) => <SkeletonBlock key={segment} />)}
          </div>
          <SkeletonBlock className="governance-skeleton-number-small" />
          {secondary ? <SkeletonBlock className="governance-skeleton-meta system-report-skeleton-row-detail" /> : null}
        </div>
      ))}
    </div>
  );
}

function SystemReportLifecycleSkeleton() {
  return (
    <div className="system-report-skeleton-lifecycle">
      <div className="system-report-skeleton-segments">
        {[0, 1, 2, 3].map((item) => <SkeletonBlock key={item} />)}
      </div>
      <div className="system-report-skeleton-lifecycle-legend">
        {[0, 1, 2, 3].map((item) => (
          <span key={item}>
            <SkeletonBlock className="system-report-skeleton-dot" />
            <SkeletonBlock className="governance-skeleton-meta" />
            <SkeletonBlock className="governance-skeleton-number-small" />
          </span>
        ))}
      </div>
      <SkeletonBlock className="governance-skeleton-line system-report-skeleton-footnote" />
    </div>
  );
}

function SystemReportScoreBandsSkeleton() {
  return (
    <div className="system-report-skeleton-score-bands">
      {Array.from({ length: 5 }, (_, item) => (
        <div key={item}>
          <SkeletonBlock className="governance-skeleton-meta" />
          <div className="system-report-skeleton-track"><SkeletonBlock className="system-report-skeleton-track-fill" /></div>
          <SkeletonBlock className="governance-skeleton-number-small" />
        </div>
      ))}
      <SkeletonBlock className="governance-skeleton-line system-report-skeleton-footnote" />
    </div>
  );
}

function SystemReportChartSkeleton({ kind }: { kind: SystemReportChartKind }) {
  const hasAction = kind === "roles" || kind === "monthly-accounts" || kind === "course-activity" || kind === "exam-lifecycle" || kind === "result-threshold";
  let visualization: ReactNode = null;

  switch (kind) {
    case "roles":
      visualization = <SystemReportDonutSkeleton rows={6} />;
      break;
    case "monthly-accounts":
      visualization = <SystemReportMonthlyChartSkeleton />;
      break;
    case "activity-trend":
      visualization = <SystemReportActivityTrendSkeleton />;
      break;
    case "course-activity":
      visualization = <SystemReportRankedRowsSkeleton rows={5} secondary />;
      break;
    case "content-states":
      visualization = <SystemReportStackedRowsSkeleton rows={3} />;
      break;
    case "submission-states":
      visualization = <SystemReportStackedRowsSkeleton rows={3} secondary />;
      break;
    case "exam-lifecycle":
      visualization = <SystemReportLifecycleSkeleton />;
      break;
    case "result-threshold":
      visualization = <SystemReportDonutSkeleton rows={3} plainLast />;
      break;
    case "score-bands":
      visualization = <SystemReportScoreBandsSkeleton />;
      break;
    case "class-comparison":
      visualization = <SystemReportRankedRowsSkeleton rows={5} secondary />;
      break;
  }

  return (
    <section className="governance-section system-report-chart-skeleton" aria-hidden="true">
      <SystemReportChartHeadingSkeleton action={hasAction} />
      {visualization}
    </section>
  );
}

function SystemReportGroupHeadingSkeleton() {
  return (
    <header className="system-report-skeleton-section-heading">
      <SkeletonBlock className="governance-skeleton-eyebrow" />
      <SkeletonBlock className="governance-skeleton-title" />
      <SkeletonBlock className="governance-skeleton-line" />
    </header>
  );
}

function SystemReportCourseTableSkeleton() {
  const columns = ["Course / kelas", "Siswa", "Guru", "Ujian", "Attempt selesai", "Hasil publik", "Rerata", "Di bawah referensi", "Tugas", "Perlu dinilai"];
  return (
    <section className="governance-section system-report-table-skeleton" aria-hidden="true">
      <header className="governance-section-heading">
        <div className="governance-skeleton-heading-copy">
          <SkeletonBlock className="governance-skeleton-eyebrow" />
          <SkeletonBlock className="governance-skeleton-title" />
        </div>
        <SkeletonBlock className="governance-skeleton-meta" />
      </header>
      <div className="system-report-table-skeleton-copy">
        <SkeletonBlock className="governance-skeleton-line" />
        <SkeletonBlock className="governance-skeleton-line-short" />
      </div>
      <div className="min-w-0">
        <div className="table-scroll">
          <table className="data-table skeleton-data-table report-table">
            <thead>
              <tr>
                {columns.map((column, index) => (
                  <th className={index > 0 ? "numeric-cell" : undefined} key={column} scope="col">
                    <SkeletonBlock className="skeleton-table-heading" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }, (_, row) => (
                <tr key={row}>
                  {columns.map((column, index) => (
                    index === 0 ? (
                      <th key={`${row}-${column}`} scope="row">
                        <span className="skeleton-cell-stack">
                          <SkeletonBlock className="skeleton-cell-text" />
                          <SkeletonBlock className="skeleton-cell-text-short" />
                        </span>
                      </th>
                    ) : (
                      <td className="numeric-cell" key={`${row}-${column}`}>
                        <SkeletonBlock className="skeleton-cell-numeric" />
                      </td>
                    )
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="system-report-skeleton-pagination">
        <SkeletonBlock className="governance-skeleton-meta" />
        <span>
          <SkeletonBlock className="governance-skeleton-control" />
          <SkeletonBlock className="governance-skeleton-action" />
          <SkeletonBlock className="governance-skeleton-action" />
        </span>
      </div>
    </section>
  );
}

export function SystemReportsContentSkeleton() {
  return (
    <div className="system-report-skeleton">
      <div className="command-metrics">
        {[0, 1, 2, 3].map((item) => <CommandMetricSkeleton key={item} />)}
      </div>
      <div className="system-report-skeleton-nav" aria-hidden="true">
        {[0, 1, 2, 3].map((item) => <SkeletonBlock className="system-report-skeleton-nav-item" key={item} />)}
      </div>

      <section className="system-report-skeleton-group">
        <SystemReportGroupHeadingSkeleton />
        <div className="system-report-skeleton-chart-grid">
          <SystemReportChartSkeleton kind="roles" />
          <SystemReportChartSkeleton kind="monthly-accounts" />
          <SystemReportChartSkeleton kind="activity-trend" />
          <SystemReportChartSkeleton kind="course-activity" />
        </div>
      </section>

      <section className="system-report-skeleton-group">
        <SystemReportGroupHeadingSkeleton />
        <div className="system-report-skeleton-chart-grid">
          <SystemReportChartSkeleton kind="content-states" />
          <SystemReportChartSkeleton kind="submission-states" />
        </div>
      </section>

      <section className="system-report-skeleton-group">
        <SystemReportGroupHeadingSkeleton />
        <div className="system-report-skeleton-chart-grid">
          <SystemReportChartSkeleton kind="exam-lifecycle" />
          <SystemReportChartSkeleton kind="result-threshold" />
          <SystemReportChartSkeleton kind="score-bands" />
        </div>
      </section>

      <section className="system-report-skeleton-group">
        <SystemReportGroupHeadingSkeleton />
        <div className="system-report-skeleton-chart-grid">
          <SystemReportChartSkeleton kind="class-comparison" />
        </div>
      </section>

      <SystemReportCourseTableSkeleton />
    </div>
  );
}

export function FieldOptionsSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label} className="governance-options-skeleton">
      <SkeletonBlock className="governance-skeleton-control" />
    </SkeletonRegion>
  );
}
