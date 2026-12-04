import type { Metadata } from "next";
import { PracticeWorkspace } from "@/features/practice/components/practice-workspace";

export const metadata: Metadata = { title: "Kuis latihan · Siswa" };
export default function StudentPracticePage() { return <PracticeWorkspace mode="student" />; }
