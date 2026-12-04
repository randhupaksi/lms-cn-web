import type { Metadata } from "next";
import { TeacherLearningInsights } from "@/features/analytics/components/teacher-learning-insights";

export const metadata: Metadata = { title: "Progres belajar course · Guru" };
export default function TeacherLearningInsightsPage() { return <TeacherLearningInsights />; }
