import type { Route } from "next";
import {
  Activity,
  BookOpenCheck,
  BookOpenText,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  CircleHelp,
  Database,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  School,
  Settings2,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import type { UserRole } from "@/types/api";

export type NavigationItem = {
  href: Route;
  label: string;
  icon: typeof LayoutDashboard;
  group: string;
  hiddenFromNavigation?: boolean;
};

export type BreadcrumbItem = {
  label: string;
  href?: Route;
  current?: boolean;
};

export const navigation: Record<UserRole, NavigationItem[]> = {
  superadmin: [
    {
      href: "/dashboard",
      label: "Pusat kendali",
      icon: LayoutDashboard,
      group: "Pengawasan sekolah",
    },
    {
      href: "/superadmin/exams",
      label: "Kesiapan ujian",
      icon: BookOpenCheck,
      group: "Pengawasan sekolah",
    },
    {
      href: "/superadmin/calendar",
      label: "Jadwal ujian",
      icon: CalendarDays,
      group: "Akademik & mutu",
    },
    {
      href: "/admin/academics",
      label: "Data akademik",
      icon: School,
      group: "Akademik & mutu",
    },
    { href: "/admin/schedules", label: "Jadwal mengajar", icon: CalendarDays, group: "Akademik & mutu" },
    {
      href: "/superadmin/quality",
      label: "Kualitas data",
      icon: Database,
      group: "Akademik & mutu",
    },
    {
      href: "/superadmin/reports",
      label: "Laporan sistem",
      icon: ChartNoAxesCombined,
      group: "Akademik & mutu",
    },
    {
      href: "/superadmin/users",
      label: "Pengguna & akses",
      icon: UsersRound,
      group: "Tata kelola",
    },
    {
      href: "/admin/monitoring",
      label: "Monitoring ujian",
      icon: Activity,
      group: "Tata kelola",
    },
    {
      href: "/teacher/results",
      label: "Hasil ujian",
      icon: GraduationCap,
      group: "Tata kelola",
      hiddenFromNavigation: true,
    },
    {
      href: "/admin/audit",
      label: "Audit aktivitas",
      icon: ShieldCheck,
      group: "Tata kelola",
    },
    {
      href: "/superadmin/settings",
      label: "Pengaturan sekolah",
      icon: Settings2,
      group: "Tata kelola",
    },
  ],
  admin: [
    {
      href: "/dashboard",
      label: "Ringkasan",
      icon: LayoutDashboard,
      group: "Workspace",
    },
    {
      href: "/admin/users",
      label: "Pengguna",
      icon: UsersRound,
      group: "Data akademik",
    },
    {
      href: "/admin/academics",
      label: "Akademik",
      icon: School,
      group: "Data akademik",
    },
    { href: "/admin/schedules", label: "Jadwal mengajar", icon: CalendarDays, group: "Data akademik" },
    {
      href: "/admin/monitoring",
      label: "Monitoring ujian",
      icon: Activity,
      group: "Operasional",
    },
    {
      href: "/admin/reports",
      label: "Laporan sistem",
      icon: ChartNoAxesCombined,
      group: "Operasional",
    },
    {
      href: "/teacher/results",
      label: "Hasil ujian",
      icon: GraduationCap,
      group: "Operasional",
      hiddenFromNavigation: true,
    },
    {
      href: "/admin/audit",
      label: "Audit aktivitas",
      icon: ShieldCheck,
      group: "Operasional",
    },
  ],
  principal: [
    {
      href: "/dashboard",
      label: "Pusat kendali",
      icon: LayoutDashboard,
      group: "Kepemimpinan sekolah",
    },
    {
      href: "/principal/exams",
      label: "Kesiapan ujian",
      icon: BookOpenCheck,
      group: "Kepemimpinan sekolah",
    },
    {
      href: "/principal/calendar",
      label: "Jadwal ujian",
      icon: CalendarDays,
      group: "Akademik & mutu",
    },
    {
      href: "/admin/academics",
      label: "Data akademik",
      icon: School,
      group: "Akademik & mutu",
    },
    { href: "/admin/schedules", label: "Jadwal mengajar", icon: CalendarDays, group: "Akademik & mutu" },
    {
      href: "/principal/quality",
      label: "Kualitas data",
      icon: Database,
      group: "Akademik & mutu",
    },
    {
      href: "/principal/reports",
      label: "Laporan sekolah",
      icon: ChartNoAxesCombined,
      group: "Akademik & mutu",
    },
    {
      href: "/principal/users",
      label: "Pengguna sekolah",
      icon: UsersRound,
      group: "Tata kelola",
    },
    {
      href: "/admin/monitoring",
      label: "Monitoring ujian",
      icon: Activity,
      group: "Tata kelola",
    },
    {
      href: "/teacher/results",
      label: "Hasil ujian",
      icon: GraduationCap,
      group: "Tata kelola",
      hiddenFromNavigation: true,
    },
    {
      href: "/admin/audit",
      label: "Audit aktivitas",
      icon: ShieldCheck,
      group: "Tata kelola",
    },
    {
      href: "/principal/settings",
      label: "Pengaturan sekolah",
      icon: Settings2,
      group: "Tata kelola",
    },
  ],
  curriculum: [
    { href: "/dashboard", label: "Ringkasan kurikulum", icon: LayoutDashboard, group: "Koordinasi akademik" },
    { href: "/admin/academics", label: "Akademik", icon: School, group: "Koordinasi akademik" },
    { href: "/admin/schedules", label: "Jadwal mengajar", icon: CalendarDays, group: "Koordinasi akademik" },
    { href: "/curriculum/exams", label: "Kesiapan ujian", icon: BookOpenCheck, group: "Koordinasi akademik" },
    { href: "/curriculum/calendar", label: "Jadwal ujian", icon: CalendarDays, group: "Koordinasi akademik" },
    { href: "/curriculum/quality", label: "Kualitas data", icon: Database, group: "Koordinasi akademik" },
    { href: "/curriculum/reports", label: "Laporan akademik", icon: ChartNoAxesCombined, group: "Koordinasi akademik" },

    { href: "/teacher/materials", label: "Materi", icon: BookOpenText, group: "Pengajaran saya" },
    { href: "/teacher/assignments", label: "Tugas", icon: ClipboardList, group: "Pengajaran saya" },
    { href: "/teacher/exams", label: "Ujian", icon: GraduationCap, group: "Pengajaran saya" },
    { href: "/teacher/results", label: "Hasil", icon: School, group: "Pengajaran saya" },
    { href: "/teacher/monitoring", label: "Monitoring", icon: Activity, group: "Pengajaran saya" },
  ],
  teacher: [
    {
      href: "/dashboard",
      label: "Ringkasan",
      icon: LayoutDashboard,
      group: "Workspace",
    },
    {
      href: "/teacher/homeroom",
      label: "Kelas binaan",
      icon: UsersRound,
      group: "Akademik",
      hiddenFromNavigation: true,
    },
    { href: "/teacher/schedule", label: "Jadwal mengajar", icon: CalendarDays, group: "Workspace" },
    { href: "/teacher/classes" as Route, label: "Kelas yang diajar", icon: BookOpenCheck, group: "Workspace" },

    {
      href: "/teacher/materials",
      label: "Materi",
      icon: BookOpenText,
      group: "Pembelajaran",
    },
    {
      href: "/teacher/assignments",
      label: "Tugas",
      icon: ClipboardList,
      group: "Pembelajaran",
    },
    { href: "/teacher/practice" as Route, label: "Kuis latihan", icon: CircleHelp, group: "Pembelajaran" },
    { href: "/teacher/announcements" as Route, label: "Pengumuman", icon: Megaphone, group: "Pembelajaran" },
    {
      href: "/teacher/exams",
      label: "Ujian",
      icon: GraduationCap,
      group: "Pembelajaran",
    },
    { href: "/teacher/learning-insights" as Route, label: "Progres course", icon: ChartNoAxesCombined, group: "Evaluasi" },
    {
      href: "/teacher/monitoring",
      label: "Monitoring",
      icon: Activity,
      group: "Evaluasi",
    },
    {
      href: "/teacher/results",
      label: "Hasil",
      icon: School,
      group: "Evaluasi",
    },
  ],
  student: [
    {
      href: "/dashboard",
      label: "Ringkasan",
      icon: LayoutDashboard,
      group: "Workspace",
    },
    {
      href: "/student/materials",
      label: "Materi",
      icon: BookOpenText,
      group: "Pembelajaran",
    },
    {
      href: "/student/assignments",
      label: "Tugas",
      icon: ClipboardList,
      group: "Pembelajaran",
    },
    { href: "/student/practice" as Route, label: "Kuis latihan", icon: CircleHelp, group: "Pembelajaran" },
    { href: "/student/announcements" as Route, label: "Pengumuman", icon: Megaphone, group: "Ruang belajar" },
    { href: "/student/calendar" as Route, label: "Agenda belajar", icon: CalendarDays, group: "Ruang belajar" },
    {
      href: "/student/exams",
      label: "Ujian saya",
      icon: GraduationCap,
      group: "Pembelajaran",
    },
    {
      href: "/student/results",
      label: "Hasil belajar",
      icon: School,
      group: "Pembelajaran",
    },
  ],
};

export const roleLabels: Record<UserRole, string> = {
  superadmin: "Superadmin Sekolah",
  principal: "Kepala Sekolah",
  curriculum: "Guru Kurikulum",
  admin: "Administrator",
  teacher: "Guru",
  student: "Siswa",
};

const detailRoutes: {
  matches: (role: UserRole, pathname: string) => boolean;
  parentHref: Route;
  fallback: string;
}[] = [
  {
    matches: (role, pathname) =>
      ["superadmin", "principal", "curriculum", "admin"].includes(role) &&
      /^\/admin\/monitoring\/[^/]+$/.test(pathname),
    parentHref: "/admin/monitoring",
    fallback: "Detail monitoring ujian",
  },
  {
    matches: (role, pathname) =>
      ["teacher", "curriculum"].includes(role) &&
      /^\/teacher\/monitoring\/[^/]+$/.test(pathname),
    parentHref: "/teacher/monitoring",
    fallback: "Detail monitoring ujian",
  },
  {
    matches: (role, pathname) =>
      (role === "teacher" || role === "curriculum") &&
      /^\/teacher\/exams\/[^/]+$/.test(pathname),
    parentHref: "/teacher/exams",
    fallback: "Detail ujian",
  },
  {
    matches: (role, pathname) =>
      role === "teacher" &&
      /^\/teacher\/classes\/[^/]+\/(materials|assignments|exams)$/.test(pathname),
    parentHref: "/teacher/classes" as Route,
    fallback: "Detail course",
  },
  {
    matches: (role, pathname) =>
      role === "student" && /^\/student\/receipts\/[^/]+$/.test(pathname),
    parentHref: "/student/exams",
    fallback: "Bukti pengumpulan",
  },
];

export function resolveBreadcrumbs(
  role: UserRole,
  pathname: string,
  detailTitle?: string,
  context?: { view?: string | null; category?: string | null },
): BreadcrumbItem[] {
  const items = navigation[role];
  const dashboard = items.find(({ href }) => href === "/dashboard");
  const dashboardLink = dashboard
    ? { label: dashboard.label, href: dashboard.href }
    : null;

  if (pathname === "/admin/academics") {
    const academic = items.find(({ href }) => href === pathname);
    const academicTitle = academic?.label ?? "Akademik";
    const dashboardCrumb = dashboard ? [dashboardLink!] : [];
    const academicHref = "/admin/academics?view=courses" as Route;
    // Mirrors the academics page, which opens the course list for every role.
    const view = context?.view ?? "courses";
    if (view === "class") {
      return [
        ...dashboardCrumb,
        { label: academicTitle, href: academicHref },
        { label: "Kelola struktur", href: "/admin/academics?view=structure&category=classes" as Route },
        { label: "Kelas", href: "/admin/academics?view=structure&category=classes" as Route },
        { label: "Detail rombel", current: true },
      ];
    }
    if (view === "structure") {
      const categoryLabels: Record<string, string> = {
        years: "Tahun ajaran",
        classes: "Kelas",
        subjects: "Mata pelajaran",
      };
      const requestedCategory = context?.category ?? "";
      const category = categoryLabels[requestedCategory] ? requestedCategory : "years";
      const categoryLabel = categoryLabels[category];
      if (category === "years") {
        return [...dashboardCrumb, { label: academicTitle, href: academicHref }, { label: categoryLabel, current: true }];
      }
      return [
        ...dashboardCrumb,
        { label: academicTitle, href: academicHref },
        { label: "Kelola struktur", href: "/admin/academics?view=structure&category=years" as Route },
        { label: categoryLabel, current: true },
      ];
    }
    if (view === "members") {
      return [...dashboardCrumb, { label: academicTitle, href: academicHref }, { label: "Guru & siswa course", current: true }];
    }
    return [...dashboardCrumb, { label: "Daftar course", current: true }];
  }

  if (
    pathname === "/admin/monitoring" &&
    context?.view === "results" &&
    ["admin", "superadmin", "principal"].includes(role)
  ) {
    const monitoring = items.find(({ href }) => href === pathname);
    if (monitoring) {
      return [
        ...(dashboard ? [dashboardLink!] : []),
        { label: monitoring.label, href: monitoring.href },
        { label: "Hasil ujian", current: true },
      ];
    }
  }

  const detailRoute = detailRoutes.find(({ matches }) =>
    matches(role, pathname),
  );
  if (detailRoute) {
    const parent = items.find(({ href }) => href === detailRoute.parentHref);
    if (parent) {
      return [
        ...(dashboard && dashboard.href !== parent.href ? [dashboardLink!] : []),
        { label: parent.label, href: parent.href },
        {
          label: detailTitle?.trim() || detailRoute.fallback,
          current: true,
        },
      ];
    }
    return [{ label: detailRoute.fallback, current: true }];
  }

  const current = items.find(({ href }) => href === pathname);
  if (!current) return [{ label: "Akun", current: true }];
  if (current.href === "/dashboard")
    return [{ label: current.label, current: true }];

  return [
    ...(dashboard ? [dashboardLink!] : []),
    { label: current.label, current: true },
  ];
}
