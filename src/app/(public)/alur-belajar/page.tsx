import type { Metadata } from "next";
import { LandingSubpage } from "@/features/landing/components/landing-subpages";

export const metadata: Metadata = {
  title: "Alur Belajar",
  description:
    "Lihat alur belajar Citra Negara LMS dari course dan materi hingga tugas serta evaluasi.",
};

export default function LearningPage() {
  return <LandingSubpage kind="learning" />;
}
