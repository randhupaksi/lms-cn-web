import type { Metadata } from "next";
import { LandingSubpage } from "@/features/landing/components/landing-subpages";

export const metadata: Metadata = {
  title: "Tentang LMS",
  description:
    "Kenali Citra Negara LMS, portal sekolah yang menghubungkan course, materi, tugas, dan evaluasi.",
};

export default function AboutPage() {
  return <LandingSubpage kind="about" />;
}
