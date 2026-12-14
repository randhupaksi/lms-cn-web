import type { Metadata } from "next";
import { TeacherHomeroomWorkspace } from "@/features/academics/components/teacher-homeroom-workspace";

export const metadata: Metadata = { title: "Kelas binaan · Guru" };

export default function TeacherHomeroomPage() {
  return <TeacherHomeroomWorkspace />;
}
