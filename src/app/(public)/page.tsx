import type { Metadata } from "next";
import { LandingPage } from "@/features/landing/components/landing-page";

export const metadata: Metadata = {
  title: "Learning Portal",
  description:
    "The Citra Negara learning space for course materials, assignments, and assessments shaped around your school role.",
};

export default function HomePage() {
  return <LandingPage />;
}
