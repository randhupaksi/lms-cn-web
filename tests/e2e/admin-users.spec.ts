import { expect, test, type Page } from "@playwright/test";

const now = "2026-12-01T00:00:00Z";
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

type SyntheticUser = {
  id: string;
  identifier: string;
  full_name: string;
  nis?: string;
  nisn?: string;
  role: "teacher" | "student";
  status: "active" | "inactive";
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
};

function syntheticUser(
  id: string,
  identifier: string,
  full_name: string,
  role: SyntheticUser["role"],
): SyntheticUser {
  return {
    id,
    identifier,
    full_name,
    role,
    status: "active",
    must_change_password: false,
    created_at: now,
    updated_at: now,
  };
}

function adminSession() {
  return {
    success: true,
    message: "OK",
    data: {
      access_token: "synthetic-e2e-access-token",
      expires_in: 3600,
      user: {
        id: "synthetic-admin",
        identifier: "synthetic.admin",
        full_name: "Administrator Uji",
        role: "admin",
        status: "active",
        must_change_password: false,
        created_at: now,
        updated_at: now,
      },
    },
  };
}

async function openAdminUsers(
  page: Page,
  initialUsers: SyntheticUser[],
  delayedDeleteId?: string,
) {
  let rows = [...initialUsers];
  const updates: Record<string, unknown>[] = [];
  let deleteCalls = 0;
  let releaseDelete: () => void = () => undefined;
  const deleteGate = new Promise<void>((resolve) => {
    releaseDelete = resolve;
  });

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (path.endsWith("/auth/refresh")) {
      return route.fulfill({ json: adminSession() });
    }
    if (path.endsWith("/school-profile")) {
      return route.fulfill({ json: schoolProfile });
    }
    if (path.endsWith("/academic-years") && request.method() === "GET") {
      return route.fulfill({
        json: {
          success: true,
          message: "OK",
          data: [
            {
              id: "synthetic-year",
              name: "2026/2027",
              starts_on: "2026-07-01T00:00:00Z",
              ends_on: "2027-06-30T00:00:00Z",
              status: "active",
            },
          ],
        },
      });
    }
    if (path.endsWith("/users") && request.method() === "GET") {
      return route.fulfill({
        json: {
          success: true,
          message: "OK",
          data: rows,
          meta: { page: 1, per_page: 15, total: rows.length, total_pages: 1 },
        },
      });
    }
    const userRoute = path.match(/\/users\/([^/]+)$/);
    if (userRoute && request.method() === "PATCH") {
      const id = userRoute[1];
      const body = request.postDataJSON() as Record<string, unknown>;
      updates.push(body);
      if (body.identifier === "taken.username") {
        return route.fulfill({
          status: 409,
          json: {
            success: false,
            message: "Username sudah digunakan.",
            code: "IDENTIFIER_EXISTS",
            errors: { identifier: ["Username ini sudah digunakan."] },
          },
        });
      }
      const displayFields = { ...body };
      delete displayFields.new_password;
      rows = rows.map((user) =>
        user.id === id
          ? { ...user, ...displayFields, updated_at: now }
          : user,
      );
      const updated = rows.find((user) => user.id === id);
      return route.fulfill({
        json: { success: true, message: "Pengguna berhasil diperbarui", data: updated },
      });
    }
    if (userRoute && request.method() === "DELETE") {
      const id = userRoute[1];
      deleteCalls += 1;
      if (id === "synthetic-linked-student") {
        return route.fulfill({
          status: 409,
          json: {
            success: false,
            code: "USER_HAS_LINKED_RECORDS",
            message:
              "Pengguna masih memiliki relasi atau riwayat akademik sehingga tidak dapat dihapus. Nonaktifkan akun agar riwayat tetap tersimpan.",
          },
        });
      }
      if (id === delayedDeleteId) await deleteGate;
      rows = rows.filter((user) => user.id !== id);
      return route.fulfill({
        json: { success: true, message: "Pengguna berhasil dihapus", data: null },
      });
    }
    return route.fulfill({
      status: 404,
      json: { success: false, message: "Rute sintetis tidak disiapkan." },
    });
  });

  await page.goto("/admin/users");
  await expect(page.getByRole("heading", { name: "Pengguna" })).toBeVisible();
  return {
    updates,
    deleteCount: () => deleteCalls,
    releaseDelete: () => releaseDelete(),
  };
}

test("edits a synthetic user, maps username errors, and keeps blank password unchanged", async ({
  page,
}) => {
  const state = await openAdminUsers(page, [
    syntheticUser(
      "synthetic-teacher",
      "synthetic.teacher",
      "Guru Sintetis",
      "teacher",
    ),
  ]);

  await page
    .getByRole("button", { name: "Edit Pengguna Guru Sintetis" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Edit Pengguna" });
  await expect(dialog).toBeVisible();
  const password = dialog.getByLabel("Password baru (opsional)");
  await expect(password).toHaveValue("");

  await dialog.getByLabel("Nama lengkap").fill("Guru Diperbarui");
  await dialog.getByLabel("Username").fill("taken.username");
  await dialog.getByRole("button", { name: "Simpan perubahan" }).click();

  const username = dialog.getByLabel("Username");
  await expect(username).toHaveAttribute("aria-invalid", "true");
  await expect(dialog.getByText("Username ini sudah digunakan.")).toBeVisible();
  await expect(password).toHaveValue("");

  await username.fill("synthetic.teacher.updated");
  await dialog.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Guru Diperbarui", { exact: true })).toBeVisible();
  expect(state.updates[1]).toMatchObject({
    full_name: "Guru Diperbarui",
    identifier: "synthetic.teacher.updated",
  });
  expect(state.updates[1]).not.toHaveProperty("role");
  expect(state.updates[1]).not.toHaveProperty("new_password");

  await page
    .getByRole("button", { name: "Edit Pengguna Guru Diperbarui" })
    .click();
  const nextDialog = page.getByRole("dialog", { name: "Edit Pengguna" });
  const newPassword = nextDialog.getByLabel("Password baru (opsional)");
  await expect(newPassword).toHaveValue("");
  await newPassword.fill("Synthetic-new-password-2026");
  await nextDialog.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(nextDialog).toHaveCount(0);
  expect(state.updates[2]).toHaveProperty(
    "new_password",
    "Synthetic-new-password-2026",
  );
});

test("refuses linked deletion and prevents duplicate submit for a synthetic unlinked account", async ({
  page,
}) => {
  const state = await openAdminUsers(
    page,
    [
      {
        ...syntheticUser(
          "synthetic-linked-student",
          "synthetic.linked.student",
          "Siswa Tersambung",
          "student",
        ),
        nis: "000022",
        nisn: "0000000022",
      },
      syntheticUser(
        "synthetic-unlinked-teacher",
        "synthetic.unlinked.teacher",
        "Guru Tanpa Relasi",
        "teacher",
      ),
    ],
    "synthetic-unlinked-teacher",
  );

  await page
    .getByRole("button", { name: "Hapus pengguna Siswa Tersambung" })
    .click();
  let dialog = page.getByRole("dialog", { name: "Hapus pengguna?" });
  await expect(dialog).toContainText("Siswa Tersambung");
  await expect(dialog).toContainText("NIS: 000022");
  await expect(dialog).toContainText(
    "Akun ini akan dihapus secara permanen dan tidak dapat dipulihkan.",
  );
  await expect(dialog).toContainText(
    "Penghapusan akan mengakhiri seluruh sesi aktif pengguna.",
  );
  await expect(dialog).toContainText(
    "Pastikan akun yang dipilih sudah benar sebelum melanjutkan.",
  );
  await dialog.getByRole("button", { name: "Hapus pengguna" }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    "Nonaktifkan akun agar riwayat tetap tersimpan.",
  );
  expect(state.deleteCount()).toBe(1);
  // The modal hides the page from the accessibility tree, so close it first.
  await dialog.getByRole("button", { name: "Batal" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Hapus pengguna Siswa Tersambung" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Hapus pengguna Guru Tanpa Relasi" })
    .click();
  dialog = page.getByRole("dialog", { name: "Hapus pengguna?" });
  await dialog.getByRole("button", { name: "Hapus pengguna" }).click();
  const pendingButton = dialog.getByRole("button", { name: "Menghapus akun." });
  await expect(pendingButton).toBeDisabled();
  expect(state.deleteCount()).toBe(2);
  state.releaseDelete();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Hapus pengguna Guru Tanpa Relasi" }),
  ).toHaveCount(0);
  await expect(page.getByText("Pengguna Guru Tanpa Relasi berhasil dihapus.")).toBeVisible();
});
