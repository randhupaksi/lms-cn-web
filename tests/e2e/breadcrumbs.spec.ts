import { expect, test, type Page } from "@playwright/test";

const schoolProfile = {
  success: true,
  message: "OK",
  data: {
    school_name: "Sekolah Uji Citra Negara",
    motto: "Belajar dengan aman.",
    contact_email: "",
    support_message: "Bantuan akun tersedia melalui administrator.",
  },
};

const exam = {
  id: "synthetic-exam-01",
  course_id: "synthetic-course-01",
  course_name: "Course Uji",
  author_id: "synthetic-teacher",
  title: "Ujian Sintetis",
  description: "Data ujian fiktif untuk cek breadcrumb.",
  status: "draft",
  starts_at: "2027-01-15T02:00:00Z",
  ends_at: "2027-01-15T04:00:00Z",
  duration_minutes: 120,
  max_attempts: 1,
  allow_back_navigation: true,
  randomize_questions: false,
  randomize_options: false,
  result_policy: "after_publish",
  published_at: null,
  question_count: 0,
  participant_count: 0,
  participant_ids: [],
  total_points: 0,
  questions: [],
};

function session(role: "teacher" | "student") {
  return {
    success: true,
    message: "OK",
    data: {
      access_token: "synthetic-breadcrumb-access-token",
      expires_in: 3600,
      user: {
        id: `synthetic-${role}`,
        identifier: `synthetic.${role}`,
        full_name: role === "teacher" ? "Guru Uji" : "Siswa Uji",
        role,
        status: "active",
        must_change_password: false,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
    },
  };
}

async function preparePage(page: Page, role: "teacher" | "student") {
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data: unknown = [];

    if (path.endsWith("/auth/refresh")) {
      return route.fulfill({ json: session(role) });
    }
    if (path.endsWith("/school-profile")) {
      return route.fulfill({ json: schoolProfile });
    }
    if (path.endsWith("/exams/synthetic-exam-01")) {
      data = exam;
    } else if (path.endsWith("/student/attempts/synthetic-attempt-01")) {
      data = {
        attempt_id: "synthetic-attempt-01",
        status: "submitted",
        started_at: "2026-12-01T00:00:00Z",
        deadline_at: "2026-12-01T01:00:00Z",
        server_time: "2026-12-01T01:00:00Z",
        allow_back_navigation: false,
        questions: [],
        answers: [],
        submission_receipt: "SYNTHETIC-RECEIPT",
      };
    }

    return route.fulfill({
      json: {
        success: true,
        message: "OK",
        data,
        meta: { page: 1, per_page: 20, total: 0, total_pages: 0 },
      },
    });
  });
}

test("deep-linked exam detail has role-aware parents that navigate after reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparePage(page, "teacher");
  await page.goto("/teacher/exams/synthetic-exam-01");

  const breadcrumb = page.getByRole("navigation", { name: "Lokasi halaman" });
  await expect(breadcrumb.getByRole("link", { name: "Ringkasan" })).toHaveAttribute(
    "href",
    "/dashboard",
  );
  await expect(breadcrumb.getByRole("link", { name: "Ujian", exact: true })).toHaveAttribute(
    "href",
    "/teacher/exams",
  );
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
    "Ujian Sintetis",
  );

  await page.reload();
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
    "Ujian Sintetis",
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true);

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Langsung ke konten utama" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Tampilkan navigasi" })).toBeFocused();
  await page.keyboard.press("Tab");
  const dashboardLink = breadcrumb.getByRole("link", { name: "Ringkasan" });
  await expect(dashboardLink).toBeFocused();
  await expect(dashboardLink).toHaveCSS("outline-style", "solid");

  await breadcrumb.getByRole("link", { name: "Ujian", exact: true }).click();
  await expect(page).toHaveURL(/\/teacher\/exams$/);
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText("Ujian");
});

test("student receipt uses the allowed exam list as its parent and blocks teacher detail routes", async ({
  page,
}) => {
  await preparePage(page, "student");
  await page.goto("/student/receipts/synthetic-attempt-01");

  const breadcrumb = page.getByRole("navigation", { name: "Lokasi halaman" });
  await expect(breadcrumb.getByRole("link", { name: "Ujian saya" })).toHaveAttribute(
    "href",
    "/student/exams",
  );
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
    "Bukti pengumpulan",
  );
  await breadcrumb.getByRole("link", { name: "Ujian saya" }).click();
  await expect(page).toHaveURL(/\/student\/exams$/);
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText("Ujian saya");

  await page.goto("/teacher/exams/synthetic-exam-01");
  await expect(
    page.getByRole("heading", { name: "Akses tidak tersedia" }),
  ).toBeVisible();
});
