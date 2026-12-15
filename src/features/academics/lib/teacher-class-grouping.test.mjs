import assert from "node:assert/strict";
import test from "node:test";
import { groupTeachingCourses } from "./teacher-class-grouping.ts";

function course({ id, yearId, yearName, startsOn, classId, className, code }) {
  return {
    id,
    name: `${code} · ${className}`,
    status: "active",
    academic_year: {
      id: yearId,
      name: yearName,
      starts_on: startsOn,
      ends_on: `${Number(startsOn.slice(0, 4)) + 1}-06-30`,
      status: "active",
    },
    class_group: {
      id: classId,
      academic_year_id: yearId,
      name: className,
      grade_level: 11,
    },
    subject: { id: `subject-${code}`, code, name: `Mapel ${code}` },
  };
}

test("groups a teacher's assigned courses by class and academic year", () => {
  const groups = groupTeachingCourses([
    course({ id: "course-1", yearId: "year-2025", yearName: "2025/2026", startsOn: "2025-07-01", classId: "class-dkv", className: "XI DKV 1", code: "DKV" }),
    course({ id: "course-2", yearId: "year-2025", yearName: "2025/2026", startsOn: "2025-07-01", classId: "class-dkv", className: "XI DKV 1", code: "ENG" }),
    course({ id: "course-3", yearId: "year-2025", yearName: "2025/2026", startsOn: "2025-07-01", classId: "class-pplg", className: "XI PPLG 1", code: "PPLG" }),
    course({ id: "course-4", yearId: "year-2026", yearName: "2026/2027", startsOn: "2026-07-01", classId: "class-dkv-next", className: "XI DKV 1", code: "DKV" }),
  ]);

  assert.equal(groups.length, 3);
  assert.equal(groups[0].schoolYearName, "2026/2027");
  assert.equal(groups[0].className, "XI DKV 1");
  assert.equal(groups[0].courses.length, 1);
  assert.deepEqual(
    groups.find((group) => group.key === "year-2025:class-dkv").courses.map(({ id }) => id),
    ["course-1", "course-2"],
  );
  assert.ok(groups.some((group) => group.className === "XI PPLG 1"));
});

test("shows an empty class list when the teacher has no course assignments", () => {
  assert.deepEqual(groupTeachingCourses([]), []);
});
