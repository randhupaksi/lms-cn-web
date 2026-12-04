import { BookOpenCheck } from "lucide-react";
import type { RadixSelectEmptyState } from "@/components/ui/radix-select";
import type { UserRole } from "@/types/api";

const courseSetupHref = {
  pathname: "/admin/academics",
  query: { view: "structure", focus: "academic-course-form" },
} as const;

export function courseSelectEmptyState(
  role: UserRole | null | undefined,
  purpose: string,
): RadixSelectEmptyState {
  const canManageCourses =
    role === "curriculum" ||
    role === "principal" ||
    role === "admin" ||
    role === "superadmin";

  if (!canManageCourses) {
    return {
      icon: BookOpenCheck,
      title: `Course belum tersedia untuk ${purpose}`,
      description:
        "Akun Anda belum terhubung ke course. Minta bagian kurikulum menetapkan course agar pilihan ini tersedia.",
    };
  }

  return {
    icon: BookOpenCheck,
    title: `Belum ada course untuk ${purpose}`,
    description:
      "Tambahkan course terlebih dahulu. Setelah tersimpan, course akan muncul di pilihan ini.",
    action: {
      label: "Tambah atau kelola course",
      href: courseSetupHref,
    },
  };
}
