import { notFound } from "next/navigation";
import { TeacherAssignmentsWorkspace } from "@/features/assignments/components/teacher-assignments-workspace";
import { TeacherMaterialsWorkspace } from "@/features/materials/components/teacher-materials-workspace";
import { ExamAuthoringWorkspace } from "@/features/exams/components/exam-authoring-workspace";

export default async function TeacherCourseResourcePage({
  params,
}: {
  params: Promise<{ courseId: string; resource: string }>;
}) {
  const { courseId, resource } = await params;

  if (resource === "materials") {
    return <TeacherMaterialsWorkspace key={courseId} courseId={courseId} />;
  }
  if (resource === "assignments") {
    return <TeacherAssignmentsWorkspace key={courseId} courseId={courseId} />;
  }
  if (resource === "exams") {
    return <ExamAuthoringWorkspace key={courseId} courseId={courseId} />;
  }

  notFound();
}
