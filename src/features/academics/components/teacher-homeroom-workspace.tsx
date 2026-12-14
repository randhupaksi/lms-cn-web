"use client";

import { GraduationCap } from "lucide-react";
import { RoleBoundary } from "@/components/role-boundary";
import { EmptyState, ErrorState } from "@/components/data-state";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { useAuth } from "@/providers/auth-provider";
import { useTeacherHomeroom } from "@/features/academics/use-academics";

export function TeacherHomeroomWorkspace() {
  const { user } = useAuth();
  const classes = useTeacherHomeroom(user?.id ?? "");

  return (
    <RoleBoundary allow={["teacher"]}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Akademik · Wali kelas"
          title="Kelas binaan"
          description="Tinjau siswa dan rombel yang menjadi tanggung jawab Anda sebagai wali kelas."
          icon={GraduationCap}
        />
        {classes.isLoading ? (
          <section className="panel" aria-busy="true">
            <p className="text-sm text-muted" role="status">Memuat kelas binaan…</p>
          </section>
        ) : null}
        {classes.isError ? (
          <ErrorState
            label="Daftar kelas binaan belum dapat dimuat."
            onRetry={() => void classes.refetch()}
          />
        ) : null}
        {!classes.isLoading && !classes.isError && classes.data?.length === 0 ? (
          <EmptyState
            title="Belum ada kelas binaan"
            description="Kelas akan muncul setelah sekolah menugaskan Anda sebagai wali kelas."
          />
        ) : null}
        {classes.data?.length ? (
          <div className="space-y-5">
            {classes.data.map(({ class_group: classGroup, students }) => (
              <section className="panel space-y-4" key={classGroup.id}>
                <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="section-title">{classGroup.name}</h2>
                    <p className="mt-1 text-sm text-muted">
                      Tingkat {classGroup.grade_level} · {classGroup.academic_year_name ?? "Tahun ajaran"}
                    </p>
                  </div>
                  <p className="text-sm text-muted">Daftar siswa administratif</p>
                </header>
                {!students.length ? (
                  <p className="rounded-md border border-border px-3 py-3 text-sm text-muted">
                    Belum ada siswa yang ditempatkan di rombel ini.
                  </p>
                ) : (
                  <DataTable caption={`Daftar siswa pada kelas binaan ${classGroup.name}`}>
                    <thead>
                      <tr>
                        <th>Nama siswa</th>
                        <th>Nomor induk</th>
                        <th>Status akun</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => (
                        <tr key={student.id}>
                          <td className="font-semibold">
                            <span className="inline-flex min-w-0 items-center gap-3">
                              <ProfileInitials name={student.full_name} />
                              <span>{student.full_name}</span>
                            </span>
                          </td>
                          <td>{student.identifier}</td>
                          <td>{student.status === "active" ? "Aktif" : "Nonaktif"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </DataTable>
                )}
              </section>
            ))}
          </div>
        ) : null}
      </div>
    </RoleBoundary>
  );
}
