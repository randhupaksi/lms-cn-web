import { BookOpenCheck } from "lucide-react";
import type { RadixSelectEmptyState } from "@/components/ui/radix-select";
import type { UserRole } from "@/types/api";

export function courseSelectEmptyState(
  role: UserRole | null | undefined,
  purpose: string,
  classGroupId?: string,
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
      label: classGroupId ? "Buat course untuk rombel ini" : "Tambah atau kelola course",
      href: classGroupId
        ? {
            pathname: "/admin/academics",
            query: { view: "courses", classGroupId, newCourse: "1" },
          }
        : {
            pathname: "/admin/academics",
            query: { view: "courses" },
          },
    },
  };
}
