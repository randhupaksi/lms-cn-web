import { expect, test, type Page, type Request } from "@playwright/test";

type Role = "admin" | "teacher";
const ok = (data: unknown) => ({ success: true, message: "OK", data });
const paged = (data: unknown[]) => ({
  ...ok(data),
  meta: { page: 1, per_page: 100, total: data.length, total_pages: 1 },
});
const stamp = "2026-12-01T00:00:00Z";
const account = {
  id: "synthetic-teacher",
  identifier: "synthetic.teacher",
  full_name: "Guru Uji",
  role: "teacher",
  status: "active",
  must_change_password: false,
  created_at: stamp,
  updated_at: stamp,
};
const course = {
  id: "synthetic-course",
  name: "Course Matematika",
  status: "active",
  academic_year: {
    id: "synthetic-year",
    name: "2026/2027",
    starts_on: "2026-07-01T00:00:00Z",
    ends_on: "2027-06-30T00:00:00Z",
    status: "active",
  },
  class_group: {
    id: "synthetic-class",
    academic_year_id: "synthetic-year",
    name: "XII Uji",
    grade_level: 12,
  },
  subject: { id: "synthetic-subject", code: "MAT", name: "Matematika", is_active: true },
};
const courseSummary = {
  id: course.id,
  name: course.name,
  status: course.status,
  academic_year_id: course.academic_year.id,
  academic_year_name: course.academic_year.name,
  class_group_id: course.class_group.id,
  class_group_name: course.class_group.name,
  subject_id: course.subject.id,
  subject_code: course.subject.code,
  subject_name: course.subject.name,
};
const assignedTeacher = {
  id: account.id,
  identifier: account.identifier,
  full_name: account.full_name,
  role: "teacher",
  status: "active",
};
const emptyPlan = {
  id: "synthetic-plan",
  course: courseSummary,
  teacher: assignedTeacher,
  effective_from: "2026-12-14",
  effective_until: null,
  is_active: true,
  slots: [{ id: "synthetic-slot", weekday: 1, starts_at: "07:00", ends_at: "08:30" }],
  created_at: stamp,
  updated_at: stamp,
};

async function mockScheduleApi(page: Page, role: Role) {
  let plans: unknown[] = [];
  let submittedPlan: Record<string, unknown> | null = null;
  const requests: Request[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api\/v1/, "");
    requests.push(request);
    if (path === "/auth/refresh") {
      return route.fulfill({ json: ok({
        access_token: "synthetic-e2e-access-token",
        expires_in: 3600,
        user: { ...account, id: `synthetic-${role}`, identifier: `synthetic.${role}`, role },
      }) });
    }
    if (path === "/school-profile") {
      return route.fulfill({ json: ok({ school_name: "Sekolah Uji", motto: "Belajar aman.", contact_email: "", support_message: "Hubungi administrator sekolah." }) });
    }
    if (path === "/schedules/courses" && request.method() === "GET") return route.fulfill({ json: ok([course]) });
    if (path === `/schedules/courses/${course.id}/teachers`) {
      return route.fulfill({ json: ok([assignedTeacher]) });
    }
    if (path === "/users") return route.fulfill({ json: paged([account]) });
    if (path === "/schedules/plans" && request.method() === "GET") return route.fulfill({ json: ok(plans) });
    if (path === "/schedules/plans" && request.method() === "POST") {
      submittedPlan = request.postDataJSON() as Record<string, unknown>;
      plans = [emptyPlan];
      return route.fulfill({ status: 201, json: ok(emptyPlan) });
    }
    if (path === "/schedules/overrides") return route.fulfill({ json: ok([]) });
    if (path === "/schedules/holidays") return route.fulfill({ json: ok([]) });
    if (path === "/teacher/schedule") return route.fulfill({ json: ok([
      { id: "synthetic-occurrence", date: "2026-12-14", starts_at: "07:00", ends_at: "08:30", kind: "regular", is_substitute: false, course: courseSummary, teacher: assignedTeacher },
    ]) });
    return route.fulfill({ status: 404, json: { success: false, message: `Synthetic route not configured: ${path}` } });
  });
  return { requests, getSubmittedPlan: () => submittedPlan };
}

test("an academic manager can create a weekly slot using the course's assigned teacher", async ({ page }) => {
  const api = await mockScheduleApi(page, "admin");
  await page.goto("/admin/schedules");

  await expect(page.getByRole("heading", { name: "Jadwal mengajar" })).toBeVisible();
  await page.getByRole("button", { name: "Tambah jadwal", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("combobox", { name: "Pilih course aktif" }).click();
  await page.getByRole("option", { name: /MAT · XII Uji · Course Matematika/ }).click();
  await page.getByRole("combobox", { name: "Pilih guru yang ditugaskan ke course ini" }).click();
  await page.getByRole("option", { name: /Guru Uji · synthetic.teacher/ }).click();
  await page.getByRole("button", { name: "Simpan jadwal" }).click();

  await expect(page.getByText("Versi jadwal mingguan berhasil disimpan.")).toBeVisible();
  await expect(
    page.getByRole("article").filter({ hasText: "Course Matematika" }),
  ).toContainText("XII Uji");
  expect(api.getSubmittedPlan()).toMatchObject({
    course_id: course.id,
    teacher_id: account.id,
    slots: [{ weekday: 1, starts_at: "07:00", ends_at: "08:30" }],
  });
  expect(api.requests.some((request) => request.url().includes(`/schedules/courses/${course.id}/teachers`))).toBe(true);
});

test("a teacher sees only the schedule events returned for their own session", async ({ page }) => {
  await mockScheduleApi(page, "teacher");
  await page.goto("/teacher/schedule");

  await expect(page.getByRole("heading", { name: "Jadwal mengajar" })).toBeVisible();
  await expect(page.getByText("Matematika", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("XII Uji", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tambah jadwal" })).toHaveCount(0);
});
