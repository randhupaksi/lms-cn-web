import type { Metadata } from "next";
import { AcademicsWorkspace } from "@/features/academics/components/academics-workspace";

export const metadata: Metadata = { title: "Akademik · Admin" };

export default async function AcademicsPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string | string[];
  }>;
}) {
  const { view } = await searchParams;
  const initialView =
    view === "structure" || view === "members" || view === "class" ? view : "courses";
  return (
    <AcademicsWorkspace
      initialView={initialView}
    />
  );
}
