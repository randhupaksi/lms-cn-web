import type { Metadata } from "next";
import { ScheduleManagementWorkspace } from "@/features/schedules/components/schedule-management-workspace";

export const metadata: Metadata = { title: "Jadwal mengajar · LMS Citra Negara" };

export default function TeachingScheduleManagementPage() {
  return <ScheduleManagementWorkspace />;
}
