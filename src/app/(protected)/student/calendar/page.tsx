import type { Metadata } from "next";
import { LearningCalendarWorkspace } from "@/features/learning/components/learning-calendar-workspace";

export const metadata: Metadata = { title: "Agenda belajar · Siswa" };
export default function StudentLearningCalendarPage() { return <LearningCalendarWorkspace mode="student" />; }
