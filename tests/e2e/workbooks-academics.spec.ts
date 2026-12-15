import { expect, test, type Page, type Request } from "@playwright/test";

type Role = "superadmin" | "curriculum" | "admin" | "teacher";
type Reply = {
  status?: number;
  json?: unknown;
  body?: Buffer;
  contentType?: string;
};

const now = "2026-12-01T00:00:00Z";
const xlsxType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const workbookFile = {
  name: "pengguna.xlsx",
  mimeType: xlsxType,
  buffer: Buffer.from("synthetic workbook"),
};

const year = {
  id: "synthetic-year",
  name: "2026/2027",
  starts_on: "2026-07-01T00:00:00Z",
  ends_on: "2027-06-30T00:00:00Z",
  status: "active",
};
const classGroup = {
  id: "synthetic-class",
  academic_year_id: year.id,
  academic_year_name: year.name,
  name: "XII Uji",
  grade_level: 12,
};
const subject = {
  id: "synthetic-subject",
  code: "UJI",
  name: "Mata Pelajaran Uji",
};
const course = {
  id: "synthetic-course",
  name: "Course Uji",
  status: "active",
  academic_year: year,
  class_group: classGroup,
  subject,
};

function account(id: string, fullName: string, role: string) {
  return {
    id,
    identifier: `synthetic.${id}`,
    full_name: fullName,
    role,
    status: "active",
    must_change_password: false,
    created_at: now,
    updated_at: now,
  };
}

const ok = (data: unknown) => ({ success: true, message: "OK", data });
const paged = (data: unknown[]) => ({
  ...ok(data),
  meta: { page: 1, per_page: 20, total: data.length, total_pages: 1 },
});

async function mockApi(
  page: Page,
  role: Role,
  respond: (request: Request, path: string) => Reply | undefined,
) {
  const requests: Request[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api\/v1/, "");
    requests.push(request);
    if (path === "/auth/refresh") {
      return route.fulfill({
        json: ok({
          access_token: "synthetic-e2e-access-token",
          expires_in: 3600,
          user: account(`${role}-actor`, "Akun Penguji", role),
        }),
      });
    }
    if (path === "/school-profile") {
      return route.fulfill({
        json: ok({
          school_name: "Sekolah Uji Citra Negara",
          motto: "Belajar dengan aman.",
          contact_email: "",
          support_message: "Bantuan akun tersedia melalui administrator.",
        }),
      });
    }
    return route.fulfill(
      respond(request, path) ?? {
        ...(path === "/academic-years"
          ? { json: ok([year]) }
          : {
              status: 404,
              json: { success: false, message: "Rute sintetis tidak disiapkan." },
            }),
      },
    );
  });
  return requests;
}

async function expectFileUpload(upload: Request) {
  expect(await upload.headerValue("content-type")).toMatch(
    /^multipart\/form-data; boundary=/,
  );
}

test("downloads, previews, and imports accounts through the XLSX workbook", async ({
  page,
}) => {
  let previews = 0;
  const requests = await mockApi(page, "admin", (_request, path) => {
    if (path === "/users") return { json: paged([]) };
    if (path === "/users/import/template" || path === "/users/export") {
      return { body: workbookFile.buffer, contentType: xlsxType };
    }
    if (path === "/users/import/preview") {
      previews += 1;
      const rejected = previews === 1;
      return {
        json: ok({
          valid: !rejected,
          total_rows: 1,
          valid_rows: rejected ? 0 : 1,
          rows: [
            {
              row: 4,
              full_name: "Siswa Impor",
              identifier: "synthetic.import",
              role: "student",
            },
          ],
          errors: rejected
            ? [
                {
                  row: 4,
                  field: "Username",
                  message: "Username sudah digunakan.",
                },
              ]
            : [],
        }),
      };
    }
    if (path === "/users/import") {
      return { json: ok({ imported: 1, skipped: 0, errors: [] }) };
    }
  });
  await page.goto("/admin/users");

  await page.getByRole("button", { name: "Template XLSX" }).click();
  const templateDialog = page.getByRole("dialog", {
    name: "Unduh template XLSX",
  });
  await expect(
    templateDialog.getByRole("combobox", {
      name: "Tahun ajaran untuk template pengguna",
    }),
  ).toContainText("2026/2027");
  const templateDownload = page.waitForEvent("download");
  await templateDialog
    .getByRole("button", { name: "Unduh template", exact: true })
    .click();
  expect((await templateDownload).suggestedFilename()).toBe(
    "citra-negara-users-template.xlsx",
  );
  await expect(templateDialog).toHaveCount(0);

  await page.getByRole("button", { name: "Impor XLSX" }).click();
  const dialog = page.getByRole("dialog", { name: "Impor pengguna dari XLSX" });
  await dialog.getByLabel("File pengguna").setInputFiles(workbookFile);
  await dialog.getByRole("button", { name: "Periksa workbook" }).click();
  await expect(dialog).toContainText(
    "Belum ada akun yang dibuat; workbook memiliki kesalahan.",
  );
  await expect(dialog).toContainText("Username sudah digunakan.");
  await expect(
    dialog.getByRole("button", { name: "Konfirmasi impor 0 akun" }),
  ).toBeDisabled();

  await dialog.getByRole("button", { name: "Ganti file" }).click();
  await dialog.getByLabel("File pengguna").setInputFiles(workbookFile);
  await dialog.getByRole("button", { name: "Periksa workbook" }).click();
  await expect(dialog).toContainText("1 akun siap dibuat.");
  await dialog.getByRole("button", { name: "Konfirmasi impor 1 akun" }).click();

  const done = page.getByRole("dialog", { name: "Impor selesai" });
  await expect(done).toContainText("1 akun berhasil dibuat.");
  // The close icon is named after the dialog title, which also says "selesai".
  await done.getByRole("button", { name: "Selesai", exact: true }).click();
  await expect(done).toHaveCount(0);

  const workbookRequests = requests.filter((request) =>
    /\/users\/(import|export)/.test(new URL(request.url()).pathname),
  );
  for (const request of workbookRequests) {
    expect(new URL(request.url()).searchParams.get("scope")).toBe("managed");
  }
  const uploads = workbookRequests.filter(
    (request) => request.method() === "POST",
  );
  expect(uploads).toHaveLength(3);
  for (const upload of uploads) await expectFileUpload(upload);
});

test("exports the managed directory with independent modal filters and retry", async ({
  page,
}) => {
  const exportQueries: Array<{
    scope: string | null;
    search: string | null;
    role: string | null;
  }> = [];
  let exportAttempts = 0;
  const requests = await mockApi(page, "admin", (request, path) => {
    if (path === "/users") {
      return { json: paged([account("directory-student", "Siswa Direktori", "student")]) };
    }
    if (path === "/users/export") {
      const query = new URL(request.url()).searchParams;
      exportQueries.push({
        scope: query.get("scope"),
        search: query.get("search"),
        role: query.get("role"),
      });
      exportAttempts += 1;
      if (exportAttempts === 1) {
        return {
          status: 503,
          json: { success: false, message: "Ekspor sintetis gagal." },
        };
      }
      return { body: workbookFile.buffer, contentType: xlsxType };
    }
  });
  await page.goto("/admin/users");

  const directorySearch = page.getByLabel("Cari pengguna");
  await directorySearch.fill("Siswa Direktori");
  await page.getByRole("combobox", { name: "Peran" }).click();
  await page.getByRole("option", { name: "Siswa", exact: true }).click();
  await expect
    .poll(() =>
      requests.some((request) => {
        if (new URL(request.url()).pathname !== "/api/v1/users") return false;
        const query = new URL(request.url()).searchParams;
        return (
          query.get("search") === "Siswa Direktori" &&
          query.get("role") === "student"
        );
      }),
    )
    .toBe(true);
  const directoryRequestCount = requests.filter(
    (request) => new URL(request.url()).pathname === "/api/v1/users",
  ).length;

  await page.getByRole("button", { name: "Ekspor XLSX" }).click();
  const dialog = page.getByRole("dialog", { name: "Ekspor direktori ke Excel" });
  await expect(dialog.getByLabel("Cari nama atau identitas")).toHaveValue(
    "Siswa Direktori",
  );
  const exportRole = dialog.getByRole("combobox", { name: "Peran" });
  await expect(exportRole).toContainText("Siswa");

  await dialog.getByLabel("Cari nama atau identitas").fill("Guru Pilihan");
  await exportRole.click();
  await page.getByRole("option", { name: "Guru", exact: true }).click();
  await expect(directorySearch).toHaveValue("Siswa Direktori");
  await expect(
    page.locator("main").getByRole("combobox", {
      name: "Peran",
      includeHidden: true,
    }),
  ).toContainText("Siswa");
  expect(
    requests.filter(
      (request) => new URL(request.url()).pathname === "/api/v1/users",
    ),
  ).toHaveLength(directoryRequestCount);

  await dialog.getByRole("button", { name: "Unduh .xlsx" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(dialog.getByLabel("Cari nama atau identitas")).toHaveValue(
    "Guru Pilihan",
  );
  await expect(exportRole).toContainText("Guru");
  expect(exportQueries[0]).toEqual({
    scope: "managed",
    search: "Guru Pilihan",
    role: "teacher",
  });

  const retryDownload = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Unduh .xlsx" }).click();
  expect((await retryDownload).suggestedFilename()).toBe(
    "citra-negara-users-export.xlsx",
  );
  await expect(dialog).toHaveCount(0);
  expect(exportQueries[1]).toEqual(exportQueries[0]);

  await page.getByRole("button", { name: "Ekspor XLSX" }).click();
  const resetDialog = page.getByRole("dialog", {
    name: "Ekspor direktori ke Excel",
  });
  await resetDialog.getByLabel("Cari nama atau identitas").fill("Pilihan sementara");
  const resetRole = resetDialog.getByRole("combobox", { name: "Peran" });
  await resetRole.click();
  await page.getByRole("option", { name: "Guru", exact: true }).click();
  await resetDialog.getByRole("button", { name: "Gunakan filter direktori" }).click();
  await expect(resetDialog.getByLabel("Cari nama atau identitas")).toHaveValue(
    "Siswa Direktori",
  );
  await expect(resetRole).toContainText("Siswa");
  await expect(directorySearch).toHaveValue("Siswa Direktori");

  const resetDownload = page.waitForEvent("download");
  await resetDialog.getByRole("button", { name: "Unduh .xlsx" }).click();
  expect((await resetDownload).suggestedFilename()).toBe(
    "citra-negara-users-export.xlsx",
  );
  expect(exportQueries[2]).toEqual({
    scope: "managed",
    search: "Siswa Direktori",
    role: "student",
  });
});

test("uploads a course workbook as a file", async ({ page }) => {
  const importPath = `/learning/workbooks/courses/${course.id}/import`;
  const requests = await mockApi(page, "teacher", (_request, path) => {
    if (path === "/courses") return { json: paged([course]) };
    if (path === "/materials") return { json: paged([]) };
    if (path === importPath) {
      return { json: ok({ materials: 1, assignments: 1, quizzes: 0 }) };
    }
  });
  await page.goto("/teacher/materials");

  const panel = page.getByRole("region", { name: "Kelola konten lewat Excel" });
  await panel.getByRole("combobox", { name: "Pilih course" }).click();
  await page.getByRole("option", { name: course.name }).click();
  await panel.getByRole("button", { name: "Impor XLSX" }).click();
  const dialog = page.getByRole("dialog", { name: "Impor konten pembelajaran" });
  await dialog.getByLabel("File untuk diimpor").setInputFiles(workbookFile);
  await dialog.getByRole("button", { name: "Impor sebagai draft" }).click();
  await expect(panel.getByRole("status")).toContainText(
    "1 materi, 1 tugas, dan 0 kuis berhasil disimpan sebagai draft.",
  );

  const upload = requests.find(
    (request) =>
      request.method() === "POST" && request.url().endsWith(importPath),
  );
  expect(upload).toBeDefined();
  await expectFileUpload(upload!);
});

test("adds an academic record and keeps one that is still in use", async ({
  page,
}) => {
  let subjects = [subject];
  await mockApi(page, "admin", (request, path) => {
    const method = request.method();
    if (path === "/academic-years") return { json: ok([year]) };
    if (path === "/class-groups") return { json: ok([classGroup]) };
    if (path === "/subjects" && method === "GET") return { json: ok(subjects) };
    if (path === "/subjects" && method === "POST") {
      const input = request.postDataJSON() as { code: string; name: string };
      const created = { id: "synthetic-subject-new", ...input };
      subjects = [...subjects, created];
      return { json: ok(created) };
    }
    if (path === `/subjects/${subject.id}` && method === "DELETE") {
      return {
        status: 409,
        json: {
          success: false,
          code: "ACADEMIC_DELETE_BLOCKED",
          message: "Mata pelajaran masih digunakan oleh course.",
        },
      };
    }
    if (path === "/subjects/synthetic-subject-new" && method === "DELETE") {
      subjects = subjects.filter((item) => item.id === subject.id);
      return { json: ok(null) };
    }
  });
  await page.goto("/admin/academics?view=structure&category=subjects");

  await page.getByRole("button", { name: "Tambah mata pelajaran" }).click();
  const form = page.getByRole("dialog", { name: "Tambah mata pelajaran" });
  await form.getByLabel("Kode", { exact: true }).fill("BARU");
  await form.getByLabel("Nama", { exact: true }).fill("Mata Pelajaran Baru");
  await form.getByRole("button", { name: "Simpan" }).click();
  await expect(
    page.getByText("Mata pelajaran berhasil ditambahkan."),
  ).toBeVisible();

  const inUse = page.getByRole("button", { name: `Hapus ${subject.name}` });
  await inUse.click();
  const confirm = page.getByRole("dialog", { name: "Hapus mata pelajaran?" });
  await confirm.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(confirm.getByRole("alert")).toContainText(
    "masih digunakan oleh course",
  );
  await confirm.getByRole("button", { name: "Batal" }).click();
  await expect(inUse).toBeVisible();

  const unused = page.getByRole("button", {
    name: "Hapus Mata Pelajaran Baru",
  });
  await unused.click();
  await confirm.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(
    page.getByText("Mata pelajaran berhasil dihapus."),
  ).toBeVisible();
  await expect(unused).toHaveCount(0);
});

for (const scenario of [
  {
    role: "superadmin",
    teacherQuery: "teaching_staff",
    teacherSearch: "Cari guru atau guru kurikulum…",
  },
  { role: "admin", teacherQuery: "teacher", teacherSearch: "Cari guru…" },
] as const) {
  test(`${scenario.role} reads the class-derived Course roster without student membership writes`, async ({
    page,
  }) => {
    const teacher = account("teacher-member", "Guru Anggota", "teacher");
    const existingStudent = account("course-existing", "Siswa Aktif Rombel", "student");
    const secondStudent = account("course-second", "Siswa Kedua Rombel", "student");
    const studentWrites: string[] = [];
    await mockApi(page, scenario.role, (request, path) => {
      if (path === "/courses") return { json: paged([course]) };
      if (path === `/courses/${course.id}/members`) {
        return {
          json: ok({
            teachers: [teacher],
            students: [existingStudent, secondStudent],
            roster_source: "class_placement",
            roster_transition: { newly_eligible: [], legacy_members_without_access: [] },
          }),
        };
      }
      if (path === "/users") {
        const query = new URL(request.url()).searchParams;
        const wanted = query.get("role");
        if (wanted === scenario.teacherQuery) return { json: paged([teacher]) };
        if (wanted === "teacher") return { json: paged([teacher]) };
        return {
          status: 403,
          json: { success: false, message: "Akses tidak diizinkan." },
        };
      }
      if (path === `/courses/${course.id}/students` && request.method() !== "GET") {
        studentWrites.push(request.method());
        return {
          status: 409,
          json: { success: false, code: "COURSE_STUDENT_ROSTER_DERIVED" },
        };
      }
    });
    await page.goto(`/admin/academics?view=members&courseId=${course.id}`);

    await expect(
      page.getByRole("searchbox", { name: scenario.teacherSearch }),
    ).toBeVisible();
    await expect(page.getByText("Guru Anggota")).toBeVisible();
    await expect(page.getByText("Siswa Aktif Rombel")).toBeVisible();
    await expect(page.getByText("Siswa Kedua Rombel")).toBeVisible();
    await expect(page.getByRole("link", { name: "Atur penempatan" })).toHaveAttribute(
      "href",
      `/admin/users?targetClassGroupId=${classGroup.id}`,
    );
    await expect(page.getByRole("checkbox", { name: /Siswa Aktif Rombel/ })).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: /Siswa Kedua Rombel/ })).toHaveCount(0);
    expect(studentWrites).toEqual([]);
  });
}

test("curriculum can read course students but cannot manage their placement", async ({
  page,
}) => {
  const teacher = account("curriculum-teacher", "Guru Kurikulum", "teacher");
  const student = account("curriculum-course-student", "Siswa Read Only", "student");
  const mutations: string[] = [];
  await mockApi(page, "curriculum", (request, path) => {
    if (path === "/courses") return { json: paged([course]) };
    if (path === `/courses/${course.id}/members`) {
      return {
        json: ok({ teachers: [teacher], students: [student], roster_source: "class_placement" }),
      };
    }
    if (path === "/users") return { json: paged([teacher]) };
    if (path === `/courses/${course.id}/students`) {
      mutations.push(request.method());
      return { status: 403, json: { success: false, message: "Akses tidak diizinkan." } };
    }
  });
  await page.goto(`/admin/academics?view=members&courseId=${course.id}`);

  await expect(page.getByText("Siswa Read Only")).toBeVisible();
  await expect(page.getByRole("link", { name: "Atur penempatan" })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: /Siswa Read Only/ })).toHaveCount(0);
  expect(mutations).toEqual([]);
});

test("class detail separates the administrative roster from course participants", async ({
  page,
}) => {
  const administrativeStudent = { ...account("admin-roster-student", "Siswa Belum Aktif", "student"), status: "inactive" };
  const courseStudent = account("course-roster-student", "Siswa Peserta Course", "student");
  await mockApi(page, "admin", (_request, path) => {
    if (path === "/academic-years") return { json: ok([year]) };
    if (path === "/class-groups") return { json: ok([classGroup]) };
    if (path === "/subjects") return { json: ok([subject]) };
    if (path === `/class-groups/${classGroup.id}/overview`) {
      return {
        json: ok({
          class_group: classGroup,
          homeroom_teacher: null,
          students: [administrativeStudent, courseStudent],
          courses: [{ course, teachers: [], students: [courseStudent] }],
        }),
      };
    }
    if (path === "/users") return { json: paged([]) };
  });
  await page.goto("/admin/academics?view=structure&category=classes");
  await page.getByRole("button", { name: `Buka detail ${classGroup.name}` }).click();

  const roster = page.getByRole("table", {
    name: "Daftar siswa yang ditempatkan secara administratif di rombel ini",
  });
  await expect(page.getByRole("heading", { name: "Siswa di rombel" })).toBeVisible();
  await expect(roster).toContainText("Siswa Belum Aktif");
  await expect(roster).toContainText("Siswa Peserta Course");
  await expect(roster).toContainText("Nonaktif");
  const courseCard = page.getByRole("article").filter({ hasText: course.name });
  await expect(courseCard.getByText("Peserta course")).toBeVisible();
  await expect(courseCard).toContainText("1 siswa terdaftar");
});

test("admin moves a student and Course access follows the new class", async ({
  page,
}) => {
  const oldClassGroup = {
    ...classGroup,
    id: "synthetic-old-class",
    name: "XI Pindah",
    grade_level: 11,
    academic_year_name: "2025/2026",
    major_id: "synthetic-major",
    major_code: "UJI",
    major_name: "Jurusan Uji",
  };
  const targetClassGroup = {
    ...classGroup,
    id: "synthetic-target-class",
    name: "XII Pindah",
    grade_level: 12,
    academic_year_name: "2026/2027",
    major_id: "synthetic-major",
    major_code: "UJI",
    major_name: "Jurusan Uji",
  };
  const student = {
    ...account("student-to-move", "Siswa Pindah", "student"),
    nis: "000101",
    nisn: "0000000101",
    assigned_class_group_id: oldClassGroup.id,
  };
  const updates: unknown[] = [];
  const courseWrites: string[] = [];
  let currentStudent = student;

  await mockApi(page, "admin", (request, path) => {
    const method = request.method();
    if (method !== "GET" && (/^\/courses(?:\/|$)/.test(path) || /\/members(?:\/|$)/.test(path))) {
      courseWrites.push(`${method} ${path}`);
    }
    if (path === "/users" && method === "GET") {
      return { json: paged([currentStudent]) };
    }
    if (path === "/class-groups" && method === "GET") {
      return { json: ok([oldClassGroup, targetClassGroup]) };
    }
    if (path === "/class-majors" && method === "GET") {
      return {
        json: ok([
          {
            id: "synthetic-major",
            code: "UJI",
            name: "Jurusan Uji",
            is_active: true,
          },
        ]),
      };
    }
    if (path === `/users/${student.id}` && method === "PATCH") {
      const input = request.postDataJSON() as Record<string, unknown>;
      updates.push(input);
      currentStudent = {
        ...currentStudent,
        assigned_class_group_id: String(input.class_group_id),
      };
      return { json: ok(currentStudent) };
    }
  });

  await page.goto(`/admin/users?targetClassGroupId=${targetClassGroup.id}`);
  await expect(page.getByText("Kelas tujuan: XII Pindah · Tingkat 12 · 2026/2027")).toBeVisible();
  await page.getByRole("button", { name: /Pindahkan Siswa Pindah ke XII Pindah/ }).click();

  const editDialog = page.getByRole("dialog", { name: "Edit Pengguna" });
  await expect(editDialog.getByRole("combobox", { name: /Kelas siswa: XII Pindah/ })).toBeVisible();
  await editDialog.getByRole("button", { name: "Simpan perubahan" }).click();

  const impactDialog = page.getByRole("dialog", { name: "Konfirmasi perubahan kelas siswa?" });
  await expect(impactDialog).toContainText("XI Pindah · Tingkat 11 · 2025/2026");
  await expect(impactDialog).toContainText("XII Pindah · Tingkat 12 · 2026/2027");
  await expect(impactDialog).toContainText("Akses siswa ke Course aktif akan mengikuti rombel dan tahun ajaran yang dipilih");
  await expect(impactDialog).toContainText(
    "Materi, pengumpulan tugas, progres, nilai, dan attempt lama tetap tersimpan",
  );
  await impactDialog.getByRole("button", { name: "Simpan perubahan kelas" }).click();

  await expect(
    page.getByRole("status").filter({ hasText: "Penempatan kelas diperbarui. Akses ke Course kini mengikuti rombel dan tahun ajaran aktif; histori belajar tetap tersimpan." }),
  ).toBeVisible();
  const reviewLink = page.getByRole("link", { name: "Tinjau course kelas baru" });
  await expect(reviewLink).toHaveAttribute(
    "href",
    `/admin/academics?view=class&classGroupId=${targetClassGroup.id}`,
  );
  expect(updates).toEqual([
    {
      full_name: student.full_name,
      nis: student.nis,
      nisn: student.nisn,
      class_group_id: targetClassGroup.id,
      major_id: "synthetic-major",
    },
  ]);
  expect(courseWrites).toEqual([]);
});

test("curriculum academics breadcrumb names the view that opens", async ({
  page,
}) => {
  await mockApi(page, "curriculum", (_request, path) => ({
    json: path === "/courses" ? paged([course]) : ok([]),
  }));
  await page.goto("/admin/academics");

  await expect(
    page.getByRole("button", { name: "Daftar course", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page
      .getByRole("navigation", { name: "Lokasi halaman" })
      .locator('[aria-current="page"]'),
  ).toHaveText("Daftar course");
});
