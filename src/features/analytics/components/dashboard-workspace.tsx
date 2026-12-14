import type { Route } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  BookOpenText,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  Radar,
  UsersRound,
} from "lucide-react";
import { EmptyState } from "@/components/data-state";
import { DashboardInsightsWorkspace } from "./dashboard-insights";
import { MetricGrid } from "@/components/metric-grid";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatWibDateTime } from "@/lib/date-time";
import type {
  DashboardInsights,
  DashboardMetric,
  DashboardTask,
} from "@/types/lms";
import type { UserRole } from "@/types/api";

const dashboardMetricIcons = {
  active_users: UsersRound,
  active_courses: BookOpenCheck,
  published_exams: GraduationCap,
  active_attempts: Activity,
  courses: BookOpenText,
  questions: ClipboardList,
  exams: ClipboardCheck,
  unpublished_results: ChartNoAxesCombined,
  available_exams: GraduationCap,
  published_results: ChartNoAxesCombined,
  completed_materials: CheckCircle2,
  pending_assignments: ClipboardList,
  available_practice_quizzes: BookOpenCheck,
};

type Action = {
  href: Route;
  label: string;
  description: string;
};

const actionByRole: Record<
  Exclude<UserRole, "superadmin" | "principal">,
  Action[]
> = {
  student: [
    {
      href: "/student/materials",
      label: "Lanjutkan materi",
      description: "Baca materi course dan tandai progres belajar Anda.",
    },
    {
      href: "/student/assignments",
      label: "Selesaikan tugas",
      description: "Lihat instruksi, tenggat, dan feedback guru.",
    },
    {
      href: "/student/practice" as Route,
      label: "Coba kuis latihan",
      description: "Cek pemahaman tanpa mengubah nilai ujian resmi.",
    },
    {
      href: "/student/calendar" as Route,
      label: "Buka agenda belajar",
      description: "Satukan tenggat, ujian, dan pengumuman course.",
    },
    {
      href: "/student/announcements" as Route,
      label: "Baca kabar guru",
      description: "Temukan arahan kelas dan informasi dari course Anda.",
    },
    {
      href: "/student/results",
      label: "Lihat hasil ujian",
      description: "Tinjau hasil resmi yang sudah dipublikasikan.",
    },
  ],
  teacher: [
    {
      href: "/teacher/materials",
      label: "Susun materi",
      description: "Bangun bacaan multimedia dengan editor terstruktur.",
    },
    {
      href: "/teacher/assignments",
      label: "Kelola tugas",
      description: "Buat tugas, gunakan rubrik, dan tinjau pekerjaan siswa.",
    },
    {
      href: "/teacher/practice" as Route,
      label: "Buat kuis latihan",
      description: "Cek pemahaman formatif setelah materi dipelajari.",
    },
    {
      href: "/teacher/announcements" as Route,
      label: "Kirim pengumuman",
      description: "Bagikan arahan dan jadwalkan pengingat course.",
    },
    {
      href: "/teacher/learning-insights" as Route,
      label: "Pantau progres course",
      description: "Lihat ringkasan keterlibatan belajar tanpa identitas siswa.",
    },
  ],
  admin: [
    {
      href: "/admin/users",
      label: "Kelola pengguna",
      description: "Atur akun dan akses guru maupun siswa.",
    },
    {
      href: "/admin/academics",
      label: "Perbarui akademik",
      description: "Kelola struktur tahun ajaran, kelas, dan course.",
    },
    {
      href: "/admin/monitoring",
      label: "Pantau ujian",
      description: "Tinjau status peserta pada ujian yang sedang berjalan.",
    },
    {
      href: "/admin/audit",
      label: "Tinjau audit aktivitas",
      description: "Telusuri catatan tindakan penting yang tersimpan.",
    },
    {
      href: "/admin/academics?view=structure" as Route,
      label: "Atur struktur akademik",
      description: "Buka daftar tahun ajaran, kelas, dan mata pelajaran.",
    },
    {
      href: "/admin/academics?view=members" as Route,
      label: "Kelola anggota course",
      description: "Atur guru dan siswa pada course yang dipilih.",
    },
  ],
  curriculum: [
    {
      href: "/admin/academics",
      label: "Kelola struktur akademik",
      description: "Atur tahun ajaran, kelas, mata pelajaran, dan course.",
    },
    {
      href: "/curriculum/exams",
      label: "Periksa kesiapan ujian",
      description: "Tinjau kelengkapan ujian dan koordinasikan persiapan berikutnya.",
    },
    {
      href: "/curriculum/quality",
      label: "Tinjau kualitas data",
      description: "Temukan data akademik yang memerlukan perbaikan.",
    },
  ],
};

const taskConfig: Record<
  DashboardTask["kind"],
  { href: Route; label: string; icon: typeof ClipboardList }
> = {
  assignment: {
    href: "/student/assignments",
    label: "Tugas",
    icon: ClipboardList,
  },
  practice: { href: "/student/practice" as Route, label: "Kuis latihan", icon: BookOpenCheck },
  exam: { href: "/student/exams", label: "Ujian", icon: GraduationCap },
  grading: {
    href: "/teacher/assignments",
    label: "Penilaian",
    icon: ClipboardCheck,
  },
  results: {
    href: "/teacher/results",
    label: "Hasil ujian",
    icon: CheckCircle2,
  },
  monitoring: {
    href: "/admin/monitoring",
    label: "Monitoring",
    icon: Radar,
  },
};

const statusConfig: Record<
  DashboardTask["status"],
  { label: string; tone: "neutral" | "success" | "warning" | "danger" }
> = {
  pending: { label: "Belum dikumpulkan", tone: "warning" },
  overdue: { label: "Terlambat", tone: "danger" },
  upcoming: { label: "Akan datang", tone: "neutral" },
  available: { label: "Tersedia", tone: "success" },
  in_progress: { label: "Berlangsung", tone: "success" },
  needs_grading: { label: "Perlu dinilai", tone: "warning" },
  needs_publish: { label: "Perlu dipublikasikan", tone: "warning" },
};

function taskTimeLabel(task: DashboardTask) {
  if (task.kind === "practice") return null;
  if (!task.attention_at) return null;
  const prefix =
    task.status === "upcoming"
      ? "Mulai"
      : task.status === "overdue"
        ? "Tenggat"
        : task.kind === "grading" || task.kind === "results"
          ? "Aktivitas terakhir"
          : "Berakhir";
  return `${prefix} ${formatWibDateTime(task.attention_at)}`;
}

function taskCountLabel(task: DashboardTask) {
  if (!task.count) return null;
  if (task.kind === "grading") return `${task.count} pengumpulan`;
  if (task.kind === "results") return `${task.count} hasil`;
  return `${task.count} sesi aktif`;
}

function PriorityQueue({
  tasks,
  role,
}: {
  tasks: DashboardTask[];
  role: Exclude<UserRole, "superadmin" | "principal">;
}) {
  const hasResponsivePriorityQueue = role === "admin" || role === "curriculum";
  const taskLimit = hasResponsivePriorityQueue ? 6 : 3;
  const formatTaskCount = (limit: number) =>
    tasks.length > limit
      ? limit + " dari " + tasks.length + " prioritas"
      : tasks.length + " prioritas";
  return (
    <section
      className="workspace-section"
      aria-labelledby="priority-work-title"
    >
      <div className="workspace-section-header">
        <div>
          <h2 id="priority-work-title" className="section-title">
            {role === "student"
              ? "Langkah belajar berikutnya"
              : role === "teacher"
                ? "Perlu ditindaklanjuti"
                : "Antrean operasional"}
          </h2>
          <p className="section-description">
            {role === "student"
              ? "Tugas, materi, dan latihan yang bisa Anda lanjutkan dari sini."
              : "Diurutkan berdasarkan waktu dan pekerjaan yang memerlukan perhatian."}
          </p>
        </div>
        {hasResponsivePriorityQueue ? (
          <>
            <span className="count-label shrink-0 priority-count-mobile">
              {formatTaskCount(3)}
            </span>
            <span className="count-label shrink-0 priority-count-desktop">
              {formatTaskCount(6)}
            </span>
          </>
        ) : (
          <span className="count-label shrink-0">{formatTaskCount(3)}</span>
        )}
      </div>
      <div
        className={
          hasResponsivePriorityQueue
            ? "workspace-section-body task-list priority-queue-list"
            : "workspace-section-body task-list"
        }
      >
        {tasks.length ? (
          tasks.slice(0, taskLimit).map((task) => {
            const config = taskConfig[task.kind];
            const status = statusConfig[task.status];
            const Icon = config.icon;
            const href =
              task.kind === "monitoring" && role === "teacher"
                ? "/teacher/monitoring"
                : config.href;
            return (
              <Link
                key={task.kind + "-" + task.id}
                href={href}
                className="task-list-item group"
              >
                <span className="metric-icon shrink-0">
                  <Icon aria-hidden="true" size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="task-category">
                    {config.label} · {task.context}
                  </span>
                  <span className="mt-1 block text-sm font-semibold leading-6 text-foreground">
                    {task.title}
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    <span className="text-xs leading-5 text-muted">
                      {[taskCountLabel(task), taskTimeLabel(task)]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </span>
                <ArrowRight
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                  size={17}
                />
              </Link>
            );
          })
        ) : (
          <EmptyState
            title={
              role === "student"
                ? "Tidak ada tenggat yang perlu dikejar"
                : "Tidak ada pekerjaan mendesak"
            }
            description={
              role === "student"
                ? "Belum ada tugas atau ujian yang memerlukan perhatian. Lanjutkan belajar melalui akses cepat."
                : role === "teacher"
                  ? "Belum ada penilaian atau hasil yang memerlukan tindak lanjut."
                  : "Belum ada kegiatan operasional yang memerlukan perhatian."
            }
          />
        )}
      </div>
    </section>
  );
}

function QuickActions({
  role,
}: {
  role: Exclude<UserRole, "superadmin" | "principal">;
}) {
  return (
    <nav
      className="quick-action-grid"
      aria-label={
        role === "student"
          ? "Akses cepat pembelajaran"
          : "Akses cepat area kerja"
      }
    >
      {actionByRole[role].map(({ href, label, description }, index) => (
        <Link key={`${href}-${label}`} href={href} className="quick-action-card">
          <span className="quick-action-index" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="quick-action-copy">
            <span className="quick-action-title">{label}</span>
            <span className="quick-action-description">{description}</span>
          </span>
          <ArrowRight
            size={18}
            aria-hidden="true"
            className="quick-action-arrow"
          />
        </Link>
      ))}
    </nav>
  );
}

function QuickActionPanel({
  role,
}: {
  role: Exclude<UserRole, "superadmin" | "principal" | "student">;
}) {
  const copy = {
    admin: {
      title: "Kelola sekolah",
      description: "Akses area utama untuk menjaga operasi sekolah tetap rapi.",
    },
    curriculum: {
      title: "Koordinasi akademik",
      description: "Buka ruang kerja kurikulum dan kesiapan asesmen.",
    },
    teacher: {
      title: "Akses cepat mengajar",
      description: "Lanjutkan persiapan materi, tugas, dan penilaian.",
    },
  }[role];

  return (
    <section className="dashboard-quick-panel">
      <div>
        <h2 className="section-title">{copy.title}</h2>
        <p className="section-description">{copy.description}</p>
      </div>
      <QuickActions role={role} />
    </section>
  );
}

export function DashboardWorkspace({
  role,
  metrics,
  tasks,
  insightsData,
  insightsError,
  onRetryInsights,
}: {
  role: Exclude<UserRole, "superadmin" | "principal">;
  metrics: DashboardMetric[];
  tasks: DashboardTask[];
  insightsData?: DashboardInsights;
  insightsError: boolean;
  onRetryInsights: () => void;
}) {
  const overview = {
    admin: {
      title: "Ringkasan akademik",
      description: "Gambaran pengguna, course, dan pelaksanaan ujian sekolah.",
    },
    curriculum: {
      title: "Ringkasan kurikulum",
      description:
        "Gambaran struktur akademik dan pelaksanaan ujian di seluruh sekolah.",
    },
    teacher: {
      title: "Ringkasan pengajaran",
      description:
        "Pantau course, kesiapan soal, dan hasil yang perlu Anda publikasikan.",
    },
    student: {
      title: "Ringkasan belajar",
      description:
        "Lihat pembelajaran yang diikuti, ujian tersedia, dan progres Anda.",
    },
  }[role];
  const summary = (
    <section className="dashboard-kpis" aria-labelledby="dashboard-kpi-heading">
      <div className="dashboard-overview-heading">
        <h2 id="dashboard-kpi-heading" className="section-title">
          {overview.title}
        </h2>
        <p className="section-description">{overview.description}</p>
      </div>
      {metrics.length ? (
        <div className="dashboard-kpi-surface">
          <MetricGrid metrics={metrics} iconByKey={dashboardMetricIcons} />
        </div>
      ) : (
        <EmptyState
          title="Ringkasan belum tersedia"
          description="Belum ada metrik yang dapat ditampilkan untuk akun ini."
        />
      )}
    </section>
  );
  return (
    <div className="dashboard-composition" data-role={role}>
      {summary}
      <DashboardInsightsWorkspace
        role={role}
        data={insightsData}
        hasError={insightsError}
        onRetry={onRetryInsights}
      />
      {role === "student" ? (
        <div className="dashboard-student-focus">
          <PriorityQueue tasks={tasks} role={role} />
          <div className="dashboard-student-links">
            <div>
              <h2 className="section-title">Jelajahi pembelajaran</h2>
              <p className="section-description">
                Pilih tempat untuk melanjutkan kegiatan Anda.
              </p>
            </div>
            <QuickActions role={role} />
          </div>
        </div>
      ) : role === "teacher" ? (
        <div className="dashboard-teacher-focus">
          <PriorityQueue tasks={tasks} role={role} />
          <QuickActionPanel role={role} />
        </div>
      ) : (
        <>
          <PriorityQueue tasks={tasks} role={role} />
          <QuickActionPanel role={role} />
        </>
      )}
    </div>
  );
}
