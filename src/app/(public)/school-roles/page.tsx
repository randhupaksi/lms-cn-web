import type { Metadata } from "next";
import { LandingSubpage } from "@/features/landing/components/landing-subpages";

export const metadata: Metadata = {
  title: "Akses Peran",
  description:
    "Kenali enam peran Citra Negara LMS dan ruang kerja yang mengikuti tanggung jawab tiap akun sekolah.",
};

export default function RolesPage() {
  return <LandingSubpage kind="roles" />;
}
