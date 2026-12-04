import type { Metadata } from "next";
import { PracticeWorkspace } from "@/features/practice/components/practice-workspace";

export const metadata: Metadata = { title: "Kuis latihan · Guru" };
export default function TeacherPracticePage() { return <PracticeWorkspace mode="teacher" />; }
