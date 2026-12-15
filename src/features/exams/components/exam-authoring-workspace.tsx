"use client";
import { ActionButton, ActionLink } from "@/components/ui/action-button";
import { usePageBreadcrumbTitle } from "@/components/app-shell";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { RoleBoundary } from "@/components/role-boundary";
import {
  courseSelectEmptyState,
  useAllCourses,
} from "@/features/academics";
import {
  useCreateExam,
  useExamAction,
  useExams,
} from "@/features/exams/use-exams";
import { publishExam, unpublishExam } from "@/services/exams.service";
import { PageHeader } from "@/components/ui/page-header";
import { BackAction } from "@/components/ui/back-action";
import { GraduationCap, Plus, Settings2, Send, Undo2 } from "lucide-react";
import { RadixSelectField } from "@/components/ui/radix-select";
import { DateTimePickerField } from "@/components/ui/date-picker";
import { EmptyState, ErrorState } from "@/components/data-state";
import { AsyncFeedback } from "@/components/async-feedback";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import { FilterOptionsSkeleton } from "@/components/ui/skeleton-patterns";
import { StatusBadge } from "@/components/ui/status-badge";
import { FormDialog } from "@/components/ui/form-dialog";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { formatWibDateTime, schoolDateTimeToISO } from "@/lib/date-time";
import { useToast } from "@/providers/toast-provider";
import { useAuth } from "@/providers/auth-provider";
import { getApiErrorMessage } from "@/lib/api-error";
const PAGE_SIZE = 25;
const emptyForm = {
  title: "",
  description: "",
  starts_at: "",
  ends_at: "",
  duration_minutes: 90,
  allow_back_navigation: true,
  randomize_questions: false,
  randomize_options: false,
};

export function ExamAuthoringWorkspace({
  courseId,
}: { courseId?: string } = {}) {
  const { success: notifySuccess, error: notifyError } = useToast();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [editorOpen, setEditorOpen] = useState(false);
  const courses = useAllCourses();
  const lockedCourseId = courseId?.trim() || undefined;
  const [courseFilter, setCourseFilter] = useState(searchParams.get("courseId") ?? "all");
  const activeCourseId = lockedCourseId ?? courseFilter;
  const detailCourse = courses.data?.find((course) => course.id === lockedCourseId);
  usePageBreadcrumbTitle(
    lockedCourseId
      ? detailCourse
        ? `${detailCourse.subject.name} · ${detailCourse.class_group.name}`
        : "Detail course"
      : null,
  );
  const [targetCourseId, setTargetCourseId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [form, setForm] = useState(emptyForm);
  const selectedCourse = activeCourseId === "all" ? undefined : activeCourseId;
  const filterStatus = status === "all" ? undefined : status;
  const exams = useExams(selectedCourse, {
    search,
    status: filterStatus,
    page,
    per_page: pageSize,
  });
  const create = useCreateExam();
  const publish = useExamAction(publishExam);
  const unpublish = useExamAction(unpublishExam);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!targetCourseId) return;
    create.mutate(
      {
        ...form,
        course_id: targetCourseId,
        starts_at: schoolDateTimeToISO(form.starts_at),
        ends_at: schoolDateTimeToISO(form.ends_at),
      },
      {
        onSuccess: () => {
          setForm(emptyForm);
          setEditorOpen(false);
          notifySuccess("Draft ujian berhasil disimpan.");
        },
        onError: (error) => notifyError(getApiErrorMessage(error, `Ujian ${form.title.trim() || "baru"} belum dapat disimpan. Periksa course, waktu mulai dan selesai, serta durasi ujian.`)),
      },
    );
  }
  const scheduleInvalid =
    Boolean(form.starts_at && form.ends_at) &&
    new Date(schoolDateTimeToISO(form.ends_at)).getTime() <=
      new Date(schoolDateTimeToISO(form.starts_at)).getTime();
  const courseOptions =
    courses.data?.map((item) => ({ value: item.id, label: item.name })) ?? [];
  return (
    <RoleBoundary allow={["teacher", "curriculum"]}>
      <div className="space-y-8">
        {lockedCourseId ? <BackAction /> : null}
        <PageHeader
          eyebrow="Evaluasi · Ujian"
          title={detailCourse ? `Ujian · ${detailCourse.subject.name}` : lockedCourseId ? "Ujian course" : "Ujian"}
          description={detailCourse ? `${detailCourse.class_group.name} · ${detailCourse.academic_year.name}` : lockedCourseId ? "Ujian untuk course yang dipilih." : "Siapkan ujian sebagai draft, tetapkan soal dan peserta, lalu publikasikan."}
          icon={GraduationCap}
          actions={
            <Button
              id="exam-editor-trigger"
              aria-haspopup="dialog"
              aria-expanded={editorOpen}
              aria-controls={editorOpen ? "exam-editor" : undefined}
              disabled={Boolean(lockedCourseId && (!detailCourse || courses.isLoading || courses.isError))}
              onClick={() => {
                create.reset();
                if (lockedCourseId) setTargetCourseId(lockedCourseId);
                setEditorOpen(true);
              }}
            >
              <Plus size={17} aria-hidden="true" /> Buat ujian
            </Button>
          }
        />
        {editorOpen ? (
          <FormDialog
            id="exam-editor"
            icon={GraduationCap}
            eyebrow="Asesmen · Penjadwalan"
            title={"Buat ujian baru"}
            description="Tentukan identitas dan jadwal ujian. Tambahkan soal serta peserta setelah draft tersimpan."
            onClose={() => setEditorOpen(false)}
            footer={
              <>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => setEditorOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  form="exam-editor-fields"
                  disabled={
                    create.isPending ||
                    !targetCourseId ||
                    !form.starts_at ||
                    !form.ends_at ||
                    scheduleInvalid
                  }
                >
                  {create.isPending ? "Menyimpan…" : "Simpan draft"}
                </Button>
              </>
            }
          >
            <form
              id="exam-editor-fields"
              className="form-grid"
              onSubmit={submit}
            >
              {lockedCourseId ? (
                <div className="field-label md:col-span-2">
                  Course
                  <p className="mt-2 rounded-lg border border-border bg-card-soft px-3 py-2.5 text-sm font-medium text-foreground">
                    {detailCourse
                      ? `${detailCourse.subject.name} · ${detailCourse.class_group.name} · ${detailCourse.academic_year.name}`
                      : courses.isLoading
                        ? "Memuat course…"
                        : "Course tidak tersedia untuk akun ini."}
                  </p>
                </div>
              ) : (
                <label className="field-label md:col-span-2">
                  Course
                  <RadixSelectField
                    value={targetCourseId}
                    onValueChange={setTargetCourseId}
                    placeholder="Pilih course untuk ujian"
                    options={courseOptions}
                    disabled={
                      courseOptions.length === 0 &&
                      (courses.isLoading || courses.isError)
                    }
                    emptyState={
                      courseOptions.length === 0 &&
                      (courses.isLoading || courses.isError)
                        ? null
                        : courseSelectEmptyState(user?.role, "ujian")
                    }
                  />
                </label>
              )}
              <label className="field-label md:col-span-2">
                Judul
                <input
                  className="field-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Contoh: Ujian Akhir Semester Matematika"
                  required
                />
              </label>
              <label className="field-label md:col-span-2">
                Deskripsi
                <textarea
                  className="field-input min-h-24"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Jelaskan cakupan materi dan instruksi ujian…"
                />
              </label>
              <label className="field-label">
                Mulai · WIB
                <DateTimePickerField
                  label="Mulai ujian · WIB"
                  value={form.starts_at}
                  onChange={(value) => setForm({ ...form, starts_at: value })}
                  required
                />
              </label>
              <label className="field-label">
                Selesai · WIB
                <DateTimePickerField
                  label="Selesai ujian · WIB"
                  value={form.ends_at}
                  onChange={(value) => setForm({ ...form, ends_at: value })}
                  required
                />
              </label>
              <label className="field-label">
                Durasi (menit)
                <input
                  className="field-input"
                  type="number"
                  min={1}
                  value={form.duration_minutes}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      duration_minutes: Number(e.target.value),
                    })
                  }
                  placeholder="Contoh: 90"
                  required
                />
              </label>
              <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={form.allow_back_navigation}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      allow_back_navigation: e.target.checked,
                    })
                  }
                />{" "}
                Izinkan kembali ke soal sebelumnya
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={form.randomize_questions}
                  onChange={(e) =>
                    setForm({ ...form, randomize_questions: e.target.checked })
                  }
                />{" "}
                Acak urutan soal per attempt
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={form.randomize_options}
                  onChange={(e) =>
                    setForm({ ...form, randomize_options: e.target.checked })
                  }
                />{" "}
                Acak opsi jawaban per attempt
              </label>
              {scheduleInvalid ? (
                <p className="form-error md:col-span-2" role="alert">
                  Waktu selesai harus setelah waktu mulai.
                </p>
              ) : null}
            </form>
          </FormDialog>
        ) : null}
        <AsyncFeedback
          error={create.error}
          isError={create.isError}
          isSuccess={false}
          errorMessage="Draft ujian belum dapat disimpan."
          successMessage=""
        />

        <section className="space-y-4">
          <FilterBar
            search={
              <FilterSearch
                label="Cari ujian"
                placeholder="Cari judul ujian…"
                value={search}
                onValueChange={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
              />
            }
            filters={[
              <label className="field-label" key="course">
                Course
                <RadixSelectField
                  value={lockedCourseId ?? courseFilter}
                  onValueChange={(value) => {
                    if (lockedCourseId) return;
                    setCourseFilter(value);
                    setPage(1);
                  }}
                  placeholder={lockedCourseId ? "Course terpilih" : "Semua course"}
                  options={lockedCourseId ? courseOptions : [{ value: "all", label: "Semua course" }, ...courseOptions]}
                  disabled={Boolean(lockedCourseId)}
                />
              </label>,
              <label className="field-label" key="status">
                Status
                <RadixSelectField
                  value={status}
                  onValueChange={(value) => {
                    setStatus(value);
                    setPage(1);
                  }}
                  placeholder="Semua status ujian"
                  options={[
                    { value: "all", label: "Semua status" },
                    { value: "draft", label: "Draft" },
                    { value: "published", label: "Dipublikasikan" },
                  ]}
                />
              </label>,
            ] as const}
          />
          {courses.isLoading ? (
            <FilterOptionsSkeleton label="Memuat pilihan course" />
          ) : null}
          <h2 className="section-title">
            Daftar ujian ({exams.data?.meta.total ?? "—"})
          </h2>
          {courses.isError ? (
            <ErrorState
              label="Course belum dapat dimuat."
              onRetry={() => void courses.refetch()}
            />
          ) : null}
          {exams.isLoading ? (
            <DataTableShell>
              <DataTableSkeleton
                label="Memuat daftar ujian"
                rows={5}
                columns={[
                  { label: "Ujian & course", kind: "stack" },
                  { label: "Jadwal", kind: "stack" },
                  { label: "Kelengkapan", kind: "stack" },
                  { label: "Status", kind: "badge" },
                  { label: "Aksi", kind: "actions", align: "center" },
                ]}
              />
            </DataTableShell>
          ) : null}
          {exams.isError ? (
            <ErrorState
              label="Ujian belum dapat dimuat."
              onRetry={() => void exams.refetch()}
            />
          ) : null}
          {!exams.isLoading &&
          !exams.isError &&
          exams.data?.data.length === 0 ? (
            <EmptyState
              title="Belum ada ujian"
              description="Belum ada ujian yang sesuai dengan filter ini."
            />
          ) : null}
          {exams.data?.data.length ? (
            <DataTableShell>
              <DataTable caption="Daftar ujian, jadwal, kelengkapan, dan tindakan publikasi">
                <thead>
                  <tr>
                    <th>Ujian & course</th>
                    <th>Jadwal</th>
                    <th>Kelengkapan</th>
                    <th>Status</th>
                    <th className="action-column">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.data.data.map((exam) => (
                    <tr key={exam.id}>
                      <td className="cell-wrap">
                        <Link
                          href={`/teacher/exams/${exam.id}`}
                          className="font-semibold text-foreground hover:text-primary"
                        >
                          {exam.title}
                        </Link>
                        <p className="mt-1 text-xs text-muted">
                          {exam.course_name ??
                            courses.data?.find(
                              (item) => item.id === exam.course_id,
                            )?.name}
                        </p>
                      </td>
                      <td>
                        <p>
                          {formatWibDateTime(exam.starts_at)}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {exam.duration_minutes} menit · hingga{" "}
                          {formatWibDateTime(exam.ends_at)}
                        </p>
                      </td>
                      <td>
                        <p>
                          {exam.question_count} soal · {exam.participant_count}{" "}
                          peserta
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {exam.total_points} poin
                        </p>
                      </td>
                      <td>
                        <StatusBadge
                          tone={
                            exam.status === "published" ? "success" : "neutral"
                          }
                        >
                          {exam.status === "published"
                            ? "Dipublikasikan"
                            : "Draft"}
                        </StatusBadge>
                      </td>
                      <td className="action-column">
                        <div className="record-actions">
                          <ActionLink
                            icon={Settings2}
                            label={`Atur ${exam.title}`}
                            tone="info"
                            href={`/teacher/exams/${exam.id}`}
                          />
                          {exam.status === "draft" ? (
                            <ActionButton
                              icon={Send}
                              label={`Publikasikan ${exam.title}`}
                              tone="success"
                              pending={publish.isPending}
                              disabled={publish.isPending}
                              onClick={() => publish.mutate(exam.id, {
                                onSuccess: () => notifySuccess(`Ujian ${exam.title} berhasil dipublikasikan.`),
                                onError: (error) => notifyError(getApiErrorMessage(error, `Ujian ${exam.title} belum dapat dipublikasikan. Periksa jadwal, soal, dan peserta yang sudah dikonfigurasi.`)),
                              })}
                            />
                          ) : (
                            <ActionButton
                              icon={Undo2}
                              label={`Batalkan publikasi ${exam.title}`}
                              tone="warning"
                              pending={unpublish.isPending}
                              disabled={unpublish.isPending}
                              onClick={() => unpublish.mutate(exam.id, {
                                onSuccess: () => notifySuccess(`Publikasi ujian ${exam.title} berhasil dibatalkan.`),
                                onError: (error) => notifyError(getApiErrorMessage(error, `Publikasi ujian ${exam.title} belum dapat dibatalkan. Periksa status ujian dan attempt yang sudah berjalan.`)),
                              })}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
              <Pagination
                page={page}
                totalPages={exams.data.meta.total_pages}
                totalItems={exams.data.meta.total}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(value) => {
                  setPageSize(value);
                  setPage(1);
                }}
              />
            </DataTableShell>
          ) : null}
          <AsyncFeedback
            error={publish.error}
            isError={publish.isError}
            isSuccess={publish.isSuccess}
            errorMessage="Ujian belum dapat dipublikasikan. Pastikan soal dan peserta sudah lengkap."
            successMessage="Ujian berhasil dipublikasikan."
          />
          <AsyncFeedback
            error={unpublish.error}
            isError={unpublish.isError}
            isSuccess={unpublish.isSuccess}
            errorMessage="Publikasi ujian belum dapat dibatalkan."
            successMessage="Publikasi ujian berhasil dibatalkan."
          />
        </section>
      </div>
    </RoleBoundary>
  );
}
