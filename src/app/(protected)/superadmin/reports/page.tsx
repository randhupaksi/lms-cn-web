import type { Metadata } from "next";
import { RoleBoundary } from "@/components/role-boundary";
import { SystemReportsWorkspace } from "@/features/governance";

export const metadata: Metadata = { title: "Laporan sistem · Superadmin" };

export default function Page() {
  return (
    <RoleBoundary allow={["superadmin"]}>
      <SystemReportsWorkspace />
    </RoleBoundary>
  );
}
