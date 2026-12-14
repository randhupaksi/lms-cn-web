"use client";

import { useParams } from "next/navigation";
import { RoleBoundary } from "@/components/role-boundary";
import { MonitoringWorkspace } from "@/features/monitoring/components/monitoring-workspace";

export default function AdminMonitoringDetailPage() {
  const examId = useParams<{ examId: string }>().examId;

  return (
    <RoleBoundary allow={["superadmin", "principal", "curriculum", "admin"]}>
      <MonitoringWorkspace basePath="/admin/monitoring" examId={examId} />
    </RoleBoundary>
  );
}
