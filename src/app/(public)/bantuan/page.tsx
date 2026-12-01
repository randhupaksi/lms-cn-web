import type { Metadata } from "next";
import { LandingSubpage } from "@/features/landing/components/landing-subpages";

export const metadata: Metadata = {
  title: "Pusat Bantuan",
  description:
    "Panduan masuk, akses course, pengumpulan tugas, dan hasil evaluasi di Citra Negara LMS.",
};

export default function HelpPage() {
  return <LandingSubpage kind="help" />;
}
