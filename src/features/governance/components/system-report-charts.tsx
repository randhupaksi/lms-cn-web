"use client";

import { EmptyState } from "@/components/data-state";
import { DataTable } from "@/components/ui/data-table";
import { GovernanceSection, stateLabels } from "./governance-shared";
import type {
  SystemReportActivityPoint,
  SystemReportClass,
  SystemReportContentState,
  SystemReportCourseActivity,
  SystemReportMonthlyAccount,
  SystemReportSubmissionState,
} from "@/services/governance.service";

const numberFormat = new Intl.NumberFormat("id-ID");
const lifecycle = ["draft", "scheduled", "running", "ended"] as const;
const roleLabels: Record<string, string> = {
  superadmin: "Superadmin",
  principal: "Kepala sekolah",
  admin: "Admin",
  curriculum: "Kurikulum",
  teacher: "Guru",
  student: "Siswa",
};
const roleTones: Record<string, string> = {
  superadmin: "primary",
  principal: "info",
  admin: "warning",
  curriculum: "danger",
  teacher: "neutral",
  student: "subtle",
};
const contentLabels: Record<string, string> = {
  materials: "Materi",
  assignments: "Tugas",
  practice_quizzes: "Kuis latihan",
};
const contentStatuses = ["draft", "published", "closed", "archived"] as const;
const contentStatusLabels: Record<string, string> = {
  draft: "Draft",
  published: "Terbit",
  closed: "Ditutup",
  archived: "Arsip",
};
const flowDefinitions = [
  { key: "exam", label: "Ujian", statuses: ["in_progress", "submitted", "expired"] },
  { key: "practice", label: "Kuis latihan", statuses: ["in_progress", "submitted"] },
  { key: "assignment", label: "Tugas", statuses: ["submitted", "graded", "returned"] },
] as const;
const flowStatusLabels: Record<string, Record<string, string>> = {
  exam: { in_progress: "Dikerjakan", submitted: "Dikumpulkan", expired: "Kedaluwarsa" },
  practice: { in_progress: "Berlangsung", submitted: "Selesai" },
  assignment: { submitted: "Menunggu nilai", graded: "Dinilai", returned: "Dikembalikan" },
};
const statusColors: Record<string, string> = {
  draft: "hsl(var(--chart-subtle))",
  published: "hsl(var(--chart-primary))",
  closed: "hsl(var(--warning))",
  archived: "hsl(var(--chart-neutral))",
  in_progress: "hsl(var(--chart-info))",
  submitted: "hsl(var(--chart-primary))",
  expired: "hsl(var(--danger))",
  graded: "hsl(var(--chart-neutral))",
  returned: "hsl(var(--warning))",
};

const series = [
  { key: "exam_attempts", label: "Ujian dimulai", color: "hsl(var(--chart-primary))" },
  { key: "practice_attempts", label: "Kuis dimulai", color: "hsl(var(--chart-info))" },
  { key: "assignment_submissions", label: "Tugas dikumpulkan", color: "hsl(var(--warning))" },
  { key: "material_completions", label: "Materi diselesaikan", color: "hsl(var(--danger))" },
] as const;

function monthLabel(month: string, includeYear = false) {
  const date = new Date(`${month}-01T12:00:00+07:00`);
  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function ActivityTrendChart({ data }: { data: SystemReportActivityPoint[] }) {
  const left = 54;
  const right = 780;
  const top = 18;
  const bottom = 224;
  const values = data.flatMap((point) => series.map(({ key }) => point[key]));
  const max = Math.max(1, ...values);
  const ticks = [...new Set([max, Math.round(max / 2), 0])];
  const xFor = (index: number) =>
    data.length <= 1 ? (left + right) / 2 : left + (index / (data.length - 1)) * (right - left);
  const yFor = (value: number) => bottom - (value / max) * (bottom - top);
  const hasActivity = values.some((value) => value > 0);
  const labels = data
    .map((point, index) => ({ point, index }))
    .filter(({ index }) => index % (data.length > 6 ? 2 : 1) === 0 || index === data.length - 1);
  const ariaSummary = `Tren aktivitas ${data.length} bulan: ${series
    .map(({ key, label }) => `${label.toLowerCase()} ${numberFormat.format(data.reduce((total, point) => total + point[key], 0))}`)
    .join(", ")}.`;

  return (
    <GovernanceSection
      eyebrow="Aktivitas belajar"
      title="Tren aktivitas bulanan"
      action={<span className="text-xs text-muted">{data.length} bulan · jumlah event</span>}
    >
      {data.length ? (
        <div className="space-y-4 pb-5">
          <div role="img" aria-label={ariaSummary}>
            <svg className="h-auto w-full" viewBox="0 0 800 270" aria-hidden="true">
              {ticks.map((tick) => {
                const y = yFor(tick);
                return (
                  <g key={tick}>
                    <line x1={left} x2={right} y1={y} y2={y} stroke="hsl(var(--border))" strokeDasharray="4 4" />
                    <text x={left - 10} y={y + 4} textAnchor="end" fill="hsl(var(--muted))" fontSize="11">
                      {numberFormat.format(tick)}
                    </text>
                  </g>
                );
              })}
              <line x1={left} x2={right} y1={bottom} y2={bottom} stroke="hsl(var(--border-strong))" />
              {labels.map(({ point, index }) => (
                <text key={point.month} x={xFor(index)} y={bottom + 24} textAnchor="middle" fill="hsl(var(--muted))" fontSize="11">
                  {monthLabel(point.month, data.length > 6)}
                </text>
              ))}
              {series.map(({ key, color }) => {
                const points = data.map((point, index) => `${xFor(index)},${yFor(point[key])}`).join(" ");
                return (
                  <g key={key}>
                    <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                    {data.map((point, index) => (
                      <circle key={point.month} cx={xFor(index)} cy={yFor(point[key])} r="3" fill={color} />
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>
          <ul className="chart-summary flex flex-wrap gap-x-4 gap-y-2" aria-label="Legenda aktivitas">
            {series.map(({ key, label, color }) => (
              <li key={key} className="flex items-center gap-2 text-xs text-muted">
                <span className="chart-dot" style={{ backgroundColor: color }} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
          {!hasActivity ? <p className="chart-footnote">Belum ada aktivitas pada periode dan cakupan yang dipilih.</p> : null}
          <details className="chart-data">
            <summary>Lihat jumlah per bulan</summary>
            <DataTable caption="Jumlah aktivitas LMS per bulan">
              <thead>
                <tr><th scope="col">Bulan</th><th scope="col">Ujian dimulai</th><th scope="col">Kuis dimulai</th><th scope="col">Tugas dikumpulkan</th><th scope="col">Materi diselesaikan</th></tr>
              </thead>
              <tbody>
                {data.map((point) => (
                  <tr key={point.month}>
                    <th scope="row">{monthLabel(point.month, true)}</th>
                    <td>{numberFormat.format(point.exam_attempts)}</td>
                    <td>{numberFormat.format(point.practice_attempts)}</td>
                    <td>{numberFormat.format(point.assignment_submissions)}</td>
                    <td>{numberFormat.format(point.material_completions)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </details>
        </div>
      ) : (
        <EmptyState title="Tren belum tersedia" description="Ubah cakupan laporan untuk melihat aktivitas pembelajaran." />
      )}
    </GovernanceSection>
  );
}

export function UserRoleDonut({ data }: { data: Array<{ role: string; active: number; inactive: number }> }) {
  const segments = data.map((item, index) => ({
    ...item,
    label: roleLabels[item.role] ?? item.role,
    value: item.active + item.inactive,
    tone: roleTones[item.role] ?? ["primary", "info", "warning", "danger", "neutral", "subtle"][index % 6],
  }));
  const total = segments.reduce((sum, item) => sum + item.value, 0);

  return (
    <GovernanceSection
      eyebrow="Akun pengguna"
      title="Komposisi per peran"
      action={<span className="text-xs text-muted">Seluruh sistem</span>}
    >
      {total ? (
        <div className="grid gap-5 pb-5 sm:grid-cols-[minmax(9rem,0.8fr)_minmax(0,1fr)] sm:items-center">
          <div className="donut-chart" role="img" aria-label={`Distribusi ${numberFormat.format(total)} akun berdasarkan peran`}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="48" pathLength="100" className="donut-track" />
              {segments.map((item, index) => {
                const share = (item.value / total) * 100;
                const offset = segments
                  .slice(0, index)
                  .reduce((sum, previous) => sum + (previous.value / total) * 100, 0);
                return (
                  <circle
                    key={item.role}
                    cx="60"
                    cy="60"
                    r="48"
                    pathLength="100"
                    fill="none"
                    className={`donut-segment chart-tone-${item.tone}`}
                    strokeDasharray={`${share} ${100 - share}`}
                    strokeDashoffset={-offset}
                  />
                );
              })}
            </svg>
            <div className="donut-center" aria-hidden="true">
              <strong>{numberFormat.format(total)}</strong>
              <span>akun</span>
            </div>
          </div>
          <dl className="distribution-legend">
            {segments.map((item) => (
              <div key={item.role}>
                <dt><span className={`chart-dot chart-tone-${item.tone}`} />{item.label}</dt>
                <dd>
                  {numberFormat.format(item.value)}
                  <span>{numberFormat.format(item.active)} aktif · {numberFormat.format(item.inactive)} nonaktif</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <EmptyState title="Belum ada akun" description="Distribusi peran muncul setelah akun LMS tersedia." />
      )}
    </GovernanceSection>
  );
}

export function ExamLifecycleChart({ data }: { data: Array<{ key: string; count: number }> }) {
  const counts = new Map(data.map((item) => [item.key, item.count]));
  const total = lifecycle.reduce((sum, key) => sum + (counts.get(key) ?? 0), 0);

  return (
    <GovernanceSection
      eyebrow="Asesmen resmi"
      title="Ujian menurut siklus"
      action={<span className="text-xs text-muted">{numberFormat.format(total)} ujian</span>}
    >
      {total ? (
        <div className="space-y-4 pb-5">
          <div className="exam-cycle-bar" role="img" aria-label={`Ujian menurut siklus: ${lifecycle.map((key) => `${stateLabels[key]} ${numberFormat.format(counts.get(key) ?? 0)}`).join(", ")}`}>
            {lifecycle.map((key) => {
              const count = counts.get(key) ?? 0;
              return count ? <span key={key} className={`cycle-${key}`} style={{ width: `${(count / total) * 100}%` }} /> : null;
            })}
          </div>
          <dl className="exam-cycle-legend">
            {lifecycle.map((key) => (
              <div key={key}>
                <dt><span className={`cycle-dot cycle-${key}`} />{stateLabels[key]}</dt>
                <dd>{numberFormat.format(counts.get(key) ?? 0)}</dd>
              </div>
            ))}
          </dl>
          <p className="chart-footnote">Siklus dihitung dari status dan waktu ujian saat laporan dibuat.</p>
        </div>
      ) : (
        <EmptyState title="Belum ada data ujian" description="Ubah tahun ajaran atau kelas untuk melihat siklus ujian." />
      )}
    </GovernanceSection>
  );
}

export function MonthlyAccountsChart({ data }: { data: SystemReportMonthlyAccount[] }) {
  const max = Math.max(1, ...data.map((item) => item.created));
  const ticks = [...new Set([max, Math.round(max / 2), 0])];
  const left = 54;
  const right = 780;
  const top = 18;
  const bottom = 204;
  const slot = data.length ? (right - left) / data.length : right - left;
  const barWidth = Math.min(34, slot * 0.58);

  return (
    <GovernanceSection
      eyebrow="Pengguna"
      title="Akun baru per bulan"
      action={<span className="text-xs text-muted">Seluruh sistem</span>}
    >
      {data.length ? (
        <div className="space-y-4 pb-5">
          <div role="img" aria-label={`Akun baru per bulan: ${data.map((item) => `${monthLabel(item.month, true)} ${numberFormat.format(item.created)}`).join(", ")}`}>
            <svg className="h-auto w-full" viewBox="0 0 800 250" aria-hidden="true">
              {ticks.map((tick) => {
                const y = bottom - (tick / max) * (bottom - top);
                return (
                  <g key={tick}>
                    <line x1={left} x2={right} y1={y} y2={y} stroke="hsl(var(--border))" strokeDasharray="4 4" />
                    <text x={left - 10} y={y + 4} textAnchor="end" fill="hsl(var(--muted))" fontSize="11">{numberFormat.format(tick)}</text>
                  </g>
                );
              })}
              {data.map((item, index) => {
                const height = (item.created / max) * (bottom - top);
                const x = left + index * slot + (slot - barWidth) / 2;
                return (
                  <g key={item.month}>
                    <rect x={x} y={bottom - height} width={barWidth} height={height} rx="4" fill="hsl(var(--chart-primary))" />
                    <text x={x + barWidth / 2} y={bottom + 22} textAnchor="middle" fill="hsl(var(--muted))" fontSize="11">{monthLabel(item.month, data.length > 6)}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <details className="chart-data">
            <summary>Lihat jumlah akun baru</summary>
            <DataTable caption="Akun baru per bulan">
              <thead><tr><th scope="col">Bulan</th><th scope="col">Akun baru</th></tr></thead>
              <tbody>{data.map((item) => <tr key={item.month}><th scope="row">{monthLabel(item.month, true)}</th><td>{numberFormat.format(item.created)}</td></tr>)}</tbody>
            </DataTable>
          </details>
          <p className="chart-footnote">Menghitung waktu pembuatan akun; tidak memfilter tahun ajaran atau kelas.</p>
        </div>
      ) : <EmptyState title="Belum ada data pembuatan akun" description="Data bulanan akan muncul pada periode yang memiliki akun baru." />}
    </GovernanceSection>
  );
}

export function ContentPublicationChart({ data }: { data: SystemReportContentState[] }) {
  const kinds = ["materials", "assignments", "practice_quizzes"];
  const maximum = Math.max(1, ...kinds.map((kind) => data.filter((item) => item.kind === kind).reduce((sum, item) => sum + item.count, 0)));
  const activeStatuses = contentStatuses.filter((status) => data.some((item) => item.status === status && item.count > 0));

  return (
    <GovernanceSection eyebrow="Materi dan aktivitas" title="Status konten pembelajaran">
      {data.length ? <div className="space-y-5 pb-5">
        <ul className="chart-summary flex flex-wrap gap-x-4 gap-y-2 px-5" aria-label="Legenda status konten">
          {activeStatuses.map((status) => <li key={status} className="flex items-center gap-2 text-xs text-muted"><span className="chart-dot" style={{ backgroundColor: statusColors[status] }} aria-hidden="true" />{contentStatusLabels[status]}</li>)}
        </ul>
        {kinds.map((kind) => {
          const values = contentStatuses.map((status) => ({ status, count: data.find((item) => item.kind === kind && item.status === status)?.count ?? 0 }));
          const total = values.reduce((sum, item) => sum + item.count, 0);
          return (
            <div key={kind} className="grid grid-cols-[minmax(6rem,0.35fr)_minmax(0,1fr)_3.5rem] items-center gap-3 px-5" role="img" aria-label={`${contentLabels[kind]}: ${values.map((item) => `${contentStatusLabels[item.status]} ${numberFormat.format(item.count)}`).join(", ")}`}>
              <strong className="text-sm">{contentLabels[kind]}</strong>
              <div className="flex h-4 overflow-hidden rounded-full bg-surface">
                {values.map((item) => item.count > 0 ? <span key={item.status} style={{ width: `${(item.count / maximum) * 100}%`, backgroundColor: statusColors[item.status] }} /> : null)}
              </div>
              <span className="text-right text-sm font-semibold tabular-nums">{numberFormat.format(total)}</span>
            </div>
          );
        })}
        <details className="chart-data">
          <summary>Lihat rincian status konten</summary>
          <DataTable caption="Status konten pembelajaran per jenis">
            <thead><tr><th scope="col">Jenis</th>{contentStatuses.map((status) => <th scope="col" key={status}>{contentStatusLabels[status]}</th>)}<th scope="col">Total</th></tr></thead>
            <tbody>{kinds.map((kind) => {
              const values = contentStatuses.map((status) => data.find((item) => item.kind === kind && item.status === status)?.count ?? 0);
              return <tr key={kind}><th scope="row">{contentLabels[kind]}</th>{values.map((value, index) => <td key={contentStatuses[index]}>{numberFormat.format(value)}</td>)}<td>{numberFormat.format(values.reduce((sum, value) => sum + value, 0))}</td></tr>;
            })}</tbody>
          </DataTable>
        </details>
        <p className="chart-footnote">Jumlah konten mengikuti filter akademik yang dipilih; ujian ditampilkan pada grafik siklus tersendiri.</p>
      </div> : <EmptyState title="Belum ada konten pada filter ini" description="Status materi, tugas, dan kuis latihan akan muncul setelah Course memiliki konten." />}
    </GovernanceSection>
  );
}

export function SubmissionWorkflowChart({ data }: { data: SystemReportSubmissionState[] }) {
  const maximum = Math.max(1, ...flowDefinitions.map((flow) => data.filter((item) => item.kind === flow.key).reduce((sum, item) => sum + item.count, 0)));
  const activeStatuses = [...new Set(data.filter((item) => item.count > 0).map((item) => item.status))];
  const generalStatusLabels: Record<string, string> = {
    in_progress: "Sedang berlangsung",
    submitted: "Terkirim / selesai",
    expired: "Kedaluwarsa",
    graded: "Dinilai",
    returned: "Dikembalikan",
  };

  return (
    <GovernanceSection eyebrow="Penyelesaian belajar" title="Status pengerjaan dan pengumpulan">
      {data.length ? <div className="space-y-5 pb-5">
        <ul className="chart-summary flex flex-wrap gap-x-4 gap-y-2 px-5" aria-label="Legenda status pengerjaan">
          {activeStatuses.map((status) => <li key={status} className="flex items-center gap-2 text-xs text-muted"><span className="chart-dot" style={{ backgroundColor: statusColors[status] }} aria-hidden="true" />{generalStatusLabels[status] ?? status}</li>)}
        </ul>
        {flowDefinitions.map((flow) => {
          const values = flow.statuses.map((status) => ({ status, count: data.find((item) => item.kind === flow.key && item.status === status)?.count ?? 0 }));
          const total = values.reduce((sum, item) => sum + item.count, 0);
          return (
            <div key={flow.key} className="grid grid-cols-[minmax(6rem,0.35fr)_minmax(0,1fr)_3.5rem] items-center gap-3 px-5" role="img" aria-label={`${flow.label}: ${values.map((item) => `${flowStatusLabels[flow.key][item.status]} ${numberFormat.format(item.count)}`).join(", ")}`}>
              <strong className="text-sm">{flow.label}</strong>
              <div className="flex h-4 overflow-hidden rounded-full bg-surface">
                {values.map((item) => item.count > 0 ? <span key={item.status} style={{ width: `${(item.count / maximum) * 100}%`, backgroundColor: statusColors[item.status] }} /> : null)}
              </div>
              <span className="text-right text-sm font-semibold tabular-nums">{numberFormat.format(total)}</span>
              <p className="col-start-2 col-span-2 -mt-2 text-xs text-muted">{values.map((item) => `${flowStatusLabels[flow.key][item.status]} ${numberFormat.format(item.count)}`).join(" · ")}</p>
            </div>
          );
        })}
        <details className="chart-data">
          <summary>Lihat tabel status pengerjaan</summary>
          <DataTable caption="Status attempt dan pengumpulan">
            <thead><tr><th scope="col">Alur</th><th scope="col">Status</th><th scope="col">Jumlah</th></tr></thead>
            <tbody>{flowDefinitions.flatMap((flow) => flow.statuses.map((status) => <tr key={`${flow.key}-${status}`}><th scope="row">{flow.label}</th><td>{flowStatusLabels[flow.key][status]}</td><td>{numberFormat.format(data.find((item) => item.kind === flow.key && item.status === status)?.count ?? 0)}</td></tr>))}</tbody>
          </DataTable>
        </details>
        <p className="chart-footnote">Attempt ujian/kuis dan submission tugas dihitung sebagai catatan terpisah sesuai statusnya.</p>
      </div> : <EmptyState title="Belum ada data pengerjaan" description="Statistik muncul setelah ada attempt ujian/kuis atau pengumpulan tugas." />}
    </GovernanceSection>
  );
}

export function ResultThresholdChart({ data }: { data: { total: number; below_reference: number; meets_reference: number; passing_reference: number; average_score: number | null } }) {
  const total = data.below_reference + data.meets_reference;
  const belowShare = total ? (data.below_reference / total) * 100 : 0;

  return (
    <GovernanceSection eyebrow="Hasil yang dipublikasikan" title="Pencapaian terhadap acuan sekolah" action={<span className="text-xs text-muted">Acuan {data.passing_reference}%</span>}>
      {total ? (
        <div className="grid gap-4 pb-5 sm:grid-cols-[minmax(9rem,0.75fr)_minmax(0,1fr)] sm:items-center">
          <div className="donut-chart" role="img" aria-label={`${numberFormat.format(data.meets_reference)} hasil mencapai acuan dan ${numberFormat.format(data.below_reference)} di bawah acuan ${data.passing_reference} persen`}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="48" pathLength="100" className="donut-track" />
              {data.meets_reference > 0 ? <circle cx="60" cy="60" r="48" pathLength="100" fill="none" className="donut-segment chart-tone-primary" strokeDasharray={`${100 - belowShare} ${belowShare}`} strokeDashoffset="0" /> : null}
              {data.below_reference > 0 ? <circle cx="60" cy="60" r="48" pathLength="100" fill="none" className="donut-segment chart-tone-danger" strokeDasharray={`${belowShare} ${100 - belowShare}`} strokeDashoffset={-(100 - belowShare)} /> : null}
            </svg>
            <div className="donut-center" aria-hidden="true"><strong>{numberFormat.format(total)}</strong><span>hasil publik</span></div>
          </div>
          <dl className="distribution-legend">
            <div><dt><span className="chart-dot chart-tone-primary" />Mencapai acuan</dt><dd>{numberFormat.format(data.meets_reference)}<span>{total ? `${((data.meets_reference / total) * 100).toFixed(1)}%` : "0%"}</span></dd></div>
            <div><dt><span className="chart-dot chart-tone-danger" />Di bawah acuan</dt><dd>{numberFormat.format(data.below_reference)}<span>{total ? `${((data.below_reference / total) * 100).toFixed(1)}%` : "0%"}</span></dd></div>
            <div><dt>Nilai rata-rata</dt><dd>{data.average_score === null ? "—" : `${data.average_score.toFixed(1)}%`}<span>publikasi</span></dd></div>
          </dl>
        </div>
      ) : <EmptyState title="Belum ada hasil terpublikasi" description="Distribusi muncul setelah hasil ujian dipublikasikan." />}
    </GovernanceSection>
  );
}

export function ScoreBandChart({ data }: { data: Array<{ band: string; count: number }> }) {
  const bands = ["0–59", "60–69", "70–79", "80–89", "90–100"];
  const max = Math.max(1, ...data.map((item) => item.count));
  return (
    <GovernanceSection eyebrow="Sebaran nilai" title="Distribusi nilai hasil publik">
      {data.some((item) => item.count > 0) ? (
        <div className="space-y-4 pb-5">
          {bands.map((band, index) => {
            const count = data.find((item) => item.band === band)?.count ?? 0;
            return (
              <div key={band} className="grid grid-cols-[4.5rem_minmax(0,1fr)_3rem] items-center gap-3 px-5" role="img" aria-label={`${band} persen: ${numberFormat.format(count)} hasil`}>
                <span className="text-sm text-muted">{band}%</span>
                <div className="h-3 overflow-hidden rounded-full bg-surface"><span className="block h-full rounded-full" style={{ width: `${(count / max) * 100}%`, backgroundColor: ["hsl(var(--danger))", "hsl(var(--warning))", "hsl(var(--chart-info))", "hsl(var(--chart-primary))", "hsl(var(--chart-primary))"][index] }} /></div>
                <strong className="text-right text-sm tabular-nums">{numberFormat.format(count)}</strong>
              </div>
            );
          })}
          <p className="chart-footnote">Kelompok nilai memakai rentang tetap; acuan kelulusan sekolah ditampilkan pada grafik pencapaian di samping.</p>
        </div>
      ) : <EmptyState title="Belum ada nilai untuk dianalisis" description="Grafik menggunakan hasil ujian yang sudah dipublikasikan." />}
    </GovernanceSection>
  );
}

export function ClassComparisonChart({ data }: { data: SystemReportClass[] }) {
  const max = Math.max(1, ...data.map((item) => item.active_students));
  return (
    <GovernanceSection eyebrow="Sebaran akademik" title="Siswa aktif per kelas">
      {data.length ? (
        <div className="space-y-4 pb-5">
          {data.map((item) => (
            <div key={item.id} className="grid grid-cols-[minmax(7rem,0.7fr)_minmax(0,1fr)_2.5rem] items-center gap-3 px-5" role="img" aria-label={`${item.name}, ${item.year_name}: ${numberFormat.format(item.active_students)} siswa aktif`}>
              <div className="min-w-0"><strong className="block truncate text-sm">{item.name}</strong><span className="block truncate text-xs text-muted">{item.year_name}</span></div>
              <div className="h-3 overflow-hidden rounded-full bg-surface"><span className="block h-full rounded-full bg-[hsl(var(--chart-info))]" style={{ width: `${(item.active_students / max) * 100}%` }} /></div>
              <strong className="text-right text-sm tabular-nums">{numberFormat.format(item.active_students)}</strong>
            </div>
          ))}
          <details className="chart-data">
            <summary>Lihat ringkasan kelas</summary>
            <DataTable caption="Ringkasan aktivitas akademik per kelas">
              <thead><tr><th scope="col">Kelas</th><th scope="col">Siswa aktif</th><th scope="col">Course aktif</th><th scope="col">Ujian terbit</th><th scope="col">Attempt</th><th scope="col">Rerata hasil</th></tr></thead>
              <tbody>{data.map((item) => <tr key={item.id}><th scope="row">{item.name}<span className="block text-xs text-muted">{item.year_name}</span></th><td>{numberFormat.format(item.active_students)}</td><td>{numberFormat.format(item.active_courses)}</td><td>{numberFormat.format(item.published_exams)}</td><td>{numberFormat.format(item.exam_attempts)}</td><td>{item.average_score === null ? "—" : `${item.average_score.toFixed(1)}%`}</td></tr>)}</tbody>
            </DataTable>
          </details>
          <p className="chart-footnote">Siswa dihitung dari penempatan kelas aktif saat ini. Rerata hanya memakai hasil ujian yang telah dipublikasikan.</p>
        </div>
      ) : <EmptyState title="Belum ada kelas pada filter ini" description="Pilih cakupan akademik lain untuk membandingkan kelas." />}
    </GovernanceSection>
  );
}

export function CourseActivityChart({ data }: { data: SystemReportCourseActivity[] }) {
  const max = Math.max(1, ...data.map((item) => item.activity_count));
  return (
    <GovernanceSection eyebrow="Pemakaian Course" title="Course dengan aktivitas terbanyak" action={<span className="text-xs text-muted">{data.length} teratas · periode tren</span>}>
      {data.length ? (
        <div className="space-y-4 pb-5">
          {data.map((item) => (
            <div key={item.id} className="grid grid-cols-[minmax(8rem,0.85fr)_minmax(0,1fr)_3rem] items-center gap-3 px-5" role="img" aria-label={`${item.name}, ${item.class_name}: ${numberFormat.format(item.activity_count)} event`}>
              <div className="min-w-0"><strong className="block truncate text-sm">{item.name}</strong><span className="block truncate text-xs text-muted">{item.class_name}</span></div>
              <div className="h-3 overflow-hidden rounded-full bg-surface"><span className="block h-full rounded-full bg-[hsl(var(--chart-primary))]" style={{ width: `${(item.activity_count / max) * 100}%` }} /></div>
              <strong className="text-right text-sm tabular-nums">{numberFormat.format(item.activity_count)}</strong>
            </div>
          ))}
          <details className="chart-data">
            <summary>Lihat rincian aktivitas Course</summary>
            <DataTable caption="Course dengan aktivitas terbanyak">
              <thead><tr><th scope="col">Course</th><th scope="col">Kelas</th><th scope="col">Event</th></tr></thead>
              <tbody>{data.map((item) => <tr key={item.id}><th scope="row">{item.name}</th><td>{item.class_name}</td><td>{numberFormat.format(item.activity_count)}</td></tr>)}</tbody>
            </DataTable>
          </details>
          <p className="chart-footnote">Event mencakup mulai ujian/kuis, pengumpulan tugas, dan penyelesaian materi; bukan jumlah siswa unik.</p>
        </div>
      ) : <EmptyState title="Belum ada aktivitas Course" description="Aktivitas akan muncul setelah siswa mulai belajar pada periode ini." />}
    </GovernanceSection>
  );
}
