import type { Course } from "@/types/lms";

export type TeachingClassGroup = {
  key: string;
  className: string;
  schoolYearName: string;
  startsOn: string;
  courses: Course[];
};

export function groupTeachingCourses(courses: Course[]): TeachingClassGroup[] {
  const groups = new Map<string, TeachingClassGroup>();

  for (const course of courses) {
    const key = `${course.academic_year.id}:${course.class_group.id}`;
    const group = groups.get(key);
    if (group) {
      group.courses.push(course);
      continue;
    }

    groups.set(key, {
      key,
      className: course.class_group.name,
      schoolYearName: course.academic_year.name,
      startsOn: course.academic_year.starts_on,
      courses: [course],
    });
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      courses: group.courses.toSorted((left, right) =>
        left.subject.code.localeCompare(right.subject.code, "id"),
      ),
    }))
    .sort(
      (left, right) =>
        right.startsOn.localeCompare(left.startsOn) ||
        left.className.localeCompare(right.className, "id", { numeric: true }),
    );
}
