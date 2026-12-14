"use client";

import { useParams } from "next/navigation";
import { RoleBoundary } from "@/components/role-boundary";
import { MonitoringWorkspace } from "@/features/monitoring/components/monitoring-workspace";

export default function TeacherMonitoringDetailPage() {
  const examId = useParams<{ examId: string }>().examId;

  return (
    <RoleBoundary allow={["teacher", "curriculum"]}>
      <MonitoringWorkspace basePath="/teacher/monitoring" examId={examId} />
    </RoleBoundary>
  );
}
