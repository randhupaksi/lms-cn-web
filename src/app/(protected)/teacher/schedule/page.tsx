import type { Metadata } from "next";
import { TeacherScheduleWorkspace } from "@/features/schedules/components/teacher-schedule-workspace";

export const metadata: Metadata = { title: "Jadwal mengajar · Guru" };

export default function TeacherTeachingSchedulePage() {
  return <TeacherScheduleWorkspace />;
}
