import type { Metadata } from "next";
import { TeacherClassesWorkspace } from "@/features/academics/components/teacher-classes-workspace";

export const metadata: Metadata = { title: "Kelas yang diajar · Guru" };

export default function TeacherClassesPage() {
  return <TeacherClassesWorkspace />;
}
