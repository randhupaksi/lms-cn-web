import type { Metadata } from "next";
import { LearningCalendarWorkspace } from "@/features/learning/components/learning-calendar-workspace";

export const metadata: Metadata = { title: "Kalender belajar · Guru" };
export default function TeacherLearningCalendarPage() { return <LearningCalendarWorkspace mode="teacher" />; }
