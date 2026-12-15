"use client";

import { useEffect } from "react";
import type { Route } from "next";
import { useRouter, useSearchParams } from "next/navigation";
import { RoleBoundary } from "@/components/role-boundary";
import { CourseAssignments } from "@/features/academics/components/course-assignments";
import { ClassGroupDetail } from "@/features/academics/components/class-group-detail";
import { CourseTable } from "@/features/academics/components/course-table";
import {
  AcademicStructureWorkspace,
  type AcademicStructureCategory,
} from "@/features/academics/components/academic-structure-workspace";
import { PageHeader } from "@/components/ui/page-header";
import { Layers, List, School } from "lucide-react";

type AcademicsView = "courses" | "structure" | "members" | "class";
const legacyCategories: Record<string, AcademicStructureCategory | "courses"> = {
  "academic-year-form": "subjects",
  "academic-class-form": "classes",
  "academic-subject-form": "subjects",
  "academic-course-form": "courses",
};

export function AcademicsWorkspace({
  initialView = "courses",
}: {
  initialView?: AcademicsView;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedView = searchParams.get("view");
  const focus = searchParams.get("focus");
  const legacyDestination = focus ? legacyCategories[focus] : undefined;
  const view: AcademicsView =
    legacyDestination === "courses"
      ? "courses"
      : requestedView === "courses" ||
    requestedView === "structure" ||
    requestedView === "members" ||
    requestedView === "class"
      ? requestedView
      : initialView;
  const rawCategory = searchParams.get("category");
  const category: AcademicStructureCategory =
    rawCategory === "majors" || rawCategory === "classes" || rawCategory === "subjects"
      ? rawCategory
      : rawCategory === "years"
        ? "subjects"
        : legacyDestination === "classes" || legacyDestination === "subjects"
          ? legacyDestination
          : "majors";
  useEffect(() => {
    if (!legacyDestination && rawCategory !== "years") return;
    const url = new URL(window.location.href);
    if (legacyDestination) {
      url.searchParams.delete("focus");
      url.searchParams.set("view", legacyDestination === "courses" ? "courses" : "structure");
      if (legacyDestination !== "courses") url.searchParams.set("category", legacyDestination);
      else url.searchParams.delete("category");
    } else {
      url.searchParams.set("view", "structure");
      url.searchParams.set("category", "subjects");
    }
    router.replace(`${url.pathname}${url.search}` as Route, { scroll: false });
  }, [legacyDestination, rawCategory, router]);
  function selectView(
    nextView: AcademicsView,
    nextCategory: AcademicStructureCategory = category,
    courseId?: string,
    nextClassGroupId?: string,
    openCourseForm = false,
    replace = false,
  ) {
    const url = new URL(window.location.href);
    url.searchParams.set("view", nextView);
    url.searchParams.delete("focus");
    if (nextView === "structure" || nextView === "class") url.searchParams.set("category", nextCategory);
    else url.searchParams.delete("category");
    if ((nextView === "members" || nextView === "class" || nextView === "courses") && nextClassGroupId) {
      url.searchParams.set("classGroupId", nextClassGroupId);
    } else {
      url.searchParams.delete("classGroupId");
    }
    if (nextView === "members" && courseId) url.searchParams.set("courseId", courseId);
    else url.searchParams.delete("courseId");
    if (nextView === "courses" && openCourseForm) url.searchParams.set("newCourse", "1");
    else url.searchParams.delete("newCourse");
    url.hash = "";
    const destination = `${url.pathname}${url.search}` as Route;
    if (replace) router.replace(destination, { scroll: false });
    else router.push(destination, { scroll: false });
  }
  return (
    <RoleBoundary allow={["superadmin", "principal", "curriculum", "admin"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Struktur akademik"
          title="Akademik"
          description="Susun tahun ajaran, kelas, mata pelajaran, dan course sebagai fondasi seluruh aktivitas LMS."
          icon={School}
        />
        {view !== "class" ? <div
          className="view-switcher"
          role="group"
          aria-label="Tampilan akademik"
        >
          {[
            { key: "courses", label: "Daftar course", icon: List },
            { key: "structure", label: "Kelola struktur", icon: Layers },
          ].map(({ key, label, icon: Icon }) => (
            <button
              type="button"
              key={key}
              className={view === key ? "view-switcher-active" : ""}
              aria-pressed={view === key}
              onClick={() => selectView(key as AcademicsView)}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div> : null}
        {view === "courses" ? (
          <CourseTable
            initialClassGroupId={searchParams.get("classGroupId") ?? ""}
            autoOpenForClass={searchParams.get("newCourse") === "1"}
            onCloseCreateForClass={() => selectView("courses", category, undefined, searchParams.get("classGroupId") ?? undefined, false, true)}
            onManageMembers={(courseId, classGroupId) => selectView("members", category, courseId, classGroupId)}
            onManageStructure={(nextCategory) =>
              selectView("structure", nextCategory === "years" ? "subjects" : nextCategory)
            }
          />
        ) : null}
        {view === "structure" ? (
          <AcademicStructureWorkspace
            category={category}
            onCategoryChange={(nextCategory) => selectView("structure", nextCategory)}
            onOpenClassGroup={(classGroupId) => selectView("class", "classes", undefined, classGroupId)}
          />
        ) : null}
        {view === "members" ? (
          <CourseAssignments
            initialCourseId={searchParams.get("courseId") ?? ""}
            initialClassGroupId={searchParams.get("classGroupId") ?? ""}
          />
        ) : null}
        {view === "class" ? (
          <ClassGroupDetail
            classGroupId={searchParams.get("classGroupId") ?? ""}
            onCreateCourse={(classGroupId) => selectView("courses", category, undefined, classGroupId, true)}
            onReviewCourses={(classGroupId) => selectView("members", category, undefined, classGroupId)}
            onManageCourse={(courseId, classGroupId) => selectView("members", category, courseId, classGroupId)}
          />
        ) : null}
      </div>
    </RoleBoundary>
  );
}
