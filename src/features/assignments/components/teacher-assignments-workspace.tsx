"use client";
import { ActionButton } from "@/components/ui/action-button";
import { usePageBreadcrumbTitle } from "@/components/app-shell";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import {
  courseSelectEmptyState,
  useAllCourses,
} from "@/features/academics";
import {
  useAssignments,
  useGradeSubmission,
  usePublishAssignment,
  useReturnSubmission,
  useSaveAssignment,
  useSubmissions,
} from "@/features/assignments/use-assignments";
import type { Assignment, AssignmentSubmission } from "@/types/lms";
import { PageHeader } from "@/components/ui/page-header";
import { BackAction } from "@/components/ui/back-action";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  Plus,
  Save,
  Send,
  Inbox,
  RotateCcw,
} from "lucide-react";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { RadixSelectField } from "@/components/ui/radix-select";
import { DateTimePickerField } from "@/components/ui/date-picker";
import { AsyncFeedback } from "@/components/async-feedback";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { StatusBadge } from "@/components/ui/status-badge";
import { FormDialog } from "@/components/ui/form-dialog";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { formatWibDateTime, schoolDateTimeToISO } from "@/lib/date-time";
import { safeExternalHttpUrl } from "@/lib/safe-external-url";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import {
  FilterOptionsSkeleton,
  RecordListSkeleton,
} from "@/components/ui/skeleton-patterns";
import { useToast } from "@/providers/toast-provider";
import { useAuth } from "@/providers/auth-provider";
import { getApiErrorMessage } from "@/lib/api-error";
import styles from "./submission-review.module.css";
const PAGE_SIZE = 25;
const emptyForm = { title: "", instructions: "", due_at: "", max_score: 100, rubric: [] as { id: string; title: string; description: string; max_score: number }[] };
export function TeacherAssignmentsWorkspace({
  courseId,
}: { courseId?: string } = {}) {
  const { success: notifySuccess, error: notifyError } = useToast();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [now, setNow] = useState(() => Date.now());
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
  const [assignmentPageSize, setAssignmentPageSize] = useState(PAGE_SIZE);
  const [assignmentId, setAssignmentId] = useState("");
  const [submissionScrollRequest, setSubmissionScrollRequest] = useState(0);
  const submissionSectionRef = useRef<HTMLDivElement | null>(null);
  const [selectedAssignment, setSelectedAssignment] =
    useState<Assignment | null>(null);
  const [submissionSearch, setSubmissionSearch] = useState("");
  const [submissionPage, setSubmissionPage] = useState(1);
  const [submissionPageSize, setSubmissionPageSize] = useState(PAGE_SIZE);
  const [reviewIndex, setReviewIndex] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [rubricEnabled, setRubricEnabled] = useState(false);
  const [formError, setFormError] = useState("");
  const assignments = useAssignments(
    activeCourseId === "all" ? undefined : activeCourseId,
    {
      search,
      status: status === "all" ? undefined : status,
      page,
      per_page: assignmentPageSize,
    },
  );
  const save = useSaveAssignment();
  const publish = usePublishAssignment();
  const submissions = useSubmissions(assignmentId, {
    search: submissionSearch,
    page: submissionPage,
    per_page: submissionPageSize,
  });
  const grade = useGradeSubmission(assignmentId);
  const returnSubmission = useReturnSubmission(assignmentId);
  const submissionRows = submissions.data?.data ?? [];
  const reviewedSubmission = reviewIndex === null ? null : submissionRows[reviewIndex] ?? null;
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!submissionScrollRequest || !assignmentId) return;
    const frame = window.requestAnimationFrame(() => {
      submissionSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [assignmentId, submissionScrollRequest]);
  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError("");
    if (!targetCourseId) return;
    const rubricTotal = form.rubric.reduce((total, criterion) => total + criterion.max_score, 0);
    if (rubricEnabled && (!form.rubric.length || Math.abs(rubricTotal - form.max_score) > 0.01)) {
      setFormError("Jumlah poin pada semua kriteria rubrik harus sama dengan skor maksimal tugas.");
      return;
    }
    save.mutate(
      {
        input: {
          ...form,
          rubric: rubricEnabled ? form.rubric : [],
          course_id: targetCourseId,
          due_at: schoolDateTimeToISO(form.due_at),
        },
      },
      {
        onSuccess: () => {
          setForm(emptyForm);
          setRubricEnabled(false);
          setEditorOpen(false);
          notifySuccess("Draft tugas berhasil disimpan.");
        },
        onError: (error) => notifyError(getApiErrorMessage(error, `Tugas ${form.title.trim() || "baru"} belum dapat disimpan. Periksa course, instruksi, tenggat, skor maksimal, dan total rubrik.`)),
      },
    );
  }
  const courseOptions =
    courses.data?.map((item) => ({ value: item.id, label: item.name })) ?? [];
  function closeReview() {
    setReviewIndex(null);
    grade.reset();
    returnSubmission.reset();
  }
  function openReview(index: number) {
    grade.reset();
    returnSubmission.reset();
    setReviewIndex(index);
  }
  function moveReview(index: number) {
    if (index < 0 || index >= submissionRows.length || grade.isPending || returnSubmission.isPending) return;
    grade.reset();
    returnSubmission.reset();
    setReviewIndex(index);
  }
  return (
    <RoleBoundary allow={["teacher", "curriculum"]}>
      <div className="space-y-8">
        {lockedCourseId ? <BackAction /> : null}
        <PageHeader
          eyebrow="Pembelajaran · Tugas"
          title={detailCourse ? `Tugas · ${detailCourse.subject.name}` : lockedCourseId ? "Tugas course" : "Tugas"}
          description={detailCourse ? `${detailCourse.class_group.name} · ${detailCourse.academic_year.name}` : lockedCourseId ? "Tugas untuk course yang dipilih." : "Siapkan tugas, tinjau pengumpulan siswa, lalu berikan nilai dan umpan balik."}
          icon={ClipboardList}
          actions={
            <Button
              id="assignment-editor-trigger"
              aria-haspopup="dialog"
              aria-expanded={editorOpen}
              aria-controls={editorOpen ? "assignment-editor" : undefined}
              disabled={Boolean(lockedCourseId && (!detailCourse || courses.isLoading || courses.isError))}
              onClick={() => {
                save.reset();
                setForm(emptyForm);
                setRubricEnabled(false);
                setFormError("");
                if (lockedCourseId) setTargetCourseId(lockedCourseId);
                setEditorOpen(true);
              }}
            >
              <Plus size={17} aria-hidden="true" /> Buat tugas
            </Button>
          }
        />
        {editorOpen ? (
          <FormDialog
            id="assignment-editor"
            icon={ClipboardList}
            eyebrow="Pembelajaran · Tugas"
            title={"Buat tugas baru"}
            description="Berikan instruksi yang jelas, batas pengumpulan, dan skor maksimal untuk siswa."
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
                  form="assignment-editor-fields"
                  disabled={save.isPending || !targetCourseId || !form.due_at}
                >
                  {save.isPending ? "Menyimpan…" : "Simpan draft"}
                </Button>
              </>
            }
          >
            <form
              id="assignment-editor-fields"
              className="form-grid"
              onSubmit={submit}
            >
              {lockedCourseId ? (
                <div className="field-label md:col-span-2">
                  Course untuk tugas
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
                  Course untuk tugas
                  <RadixSelectField
                    value={targetCourseId}
                    onValueChange={setTargetCourseId}
                    placeholder="Pilih course untuk tugas ini"
                    options={courseOptions}
                    disabled={
                      courseOptions.length === 0 &&
                      (courses.isLoading || courses.isError)
                    }
                    emptyState={
                      courseOptions.length === 0 &&
                      (courses.isLoading || courses.isError)
                        ? null
                        : courseSelectEmptyState(user?.role, "tugas")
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
                  placeholder="Contoh: Esai refleksi Bab 1"
                  required
                />
              </label>
              <label className="field-label md:col-span-2">
                Instruksi
                <textarea
                  className="field-input min-h-32"
                  value={form.instructions}
                  onChange={(e) =>
                    setForm({ ...form, instructions: e.target.value })
                  }
                  placeholder="Jelaskan tugas, kriteria, dan berkas yang perlu dikumpulkan…"
                  required
                />
              </label>
              <label className="field-label">
                Batas pengumpulan · WIB
                <DateTimePickerField
                  label="Batas pengumpulan · WIB"
                  value={form.due_at}
                  onChange={(value) => setForm({ ...form, due_at: value })}
                  required
                />
              </label>
              <label className="field-label">
                Skor maksimal
                <input
                  className="field-input"
                  type="number"
                  min={1}
                  value={form.max_score}
                  onChange={(e) => {
                    const maxScore = Number(e.target.value);
                    setForm({ ...form, max_score: maxScore, rubric: rubricEnabled && form.rubric.length === 1 ? [{ ...form.rubric[0], max_score: maxScore }] : form.rubric });
                  }}
                  placeholder="Contoh: 100"
                  required
                />
              </label>
              <fieldset className="assignment-rubric-editor md:col-span-2">
                <legend>Rubrik penilaian · opsional</legend>
                <p className="text-sm leading-6 text-muted">Bagi skor maksimal ke beberapa kriteria agar siswa mendapat feedback yang lebih terarah.</p>
                <label className="assignment-rubric-toggle"><input type="checkbox" checked={rubricEnabled} onChange={(event) => {
                  const enabled = event.target.checked;
                  setRubricEnabled(enabled);
                  setForm((current) => ({ ...current, rubric: enabled && current.rubric.length === 0 ? [{ id: globalThis.crypto?.randomUUID?.() ?? `rubric-${Date.now()}`, title: "Kriteria 1", description: "", max_score: current.max_score }] : enabled ? current.rubric : [] }));
                }} /><span>Gunakan rubrik untuk tugas ini</span></label>
                {rubricEnabled ? <div className="assignment-rubric-list">{form.rubric.map((criterion, index) => <div className="assignment-rubric-row" key={criterion.id}><label className="field-label">Nama kriteria<input className="field-input" value={criterion.title} onChange={(event) => setForm((current) => ({ ...current, rubric: current.rubric.map((item) => item.id === criterion.id ? { ...item, title: event.target.value } : item) }))} placeholder={`Contoh: Ketepatan konsep ${index + 1}`} maxLength={100} required /></label><label className="field-label">Poin<input className="field-input" type="number" min={0.01} max={form.max_score} step={0.01} value={criterion.max_score} onChange={(event) => setForm((current) => ({ ...current, rubric: current.rubric.map((item) => item.id === criterion.id ? { ...item, max_score: Number(event.target.value) } : item) }))} required /></label><label className="field-label assignment-rubric-description">Deskripsi kriteria<input className="field-input" value={criterion.description} onChange={(event) => setForm((current) => ({ ...current, rubric: current.rubric.map((item) => item.id === criterion.id ? { ...item, description: event.target.value } : item) }))} placeholder="Apa yang dinilai pada kriteria ini?" maxLength={500} /></label>{form.rubric.length > 1 ? <Button type="button" variant="danger" onClick={() => setForm((current) => ({ ...current, rubric: current.rubric.filter((item) => item.id !== criterion.id) }))}>Hapus</Button> : null}</div>)}<div className="assignment-rubric-total"><span>Total rubrik</span><strong>{form.rubric.reduce((total, item) => total + item.max_score, 0)} / {form.max_score} poin</strong><Button type="button" variant="secondary" disabled={form.rubric.length >= 12} onClick={() => setForm((current) => ({ ...current, rubric: [...current.rubric, { id: globalThis.crypto?.randomUUID?.() ?? `rubric-${Date.now()}-${current.rubric.length}`, title: "", description: "", max_score: 1 }] }))}>Tambah kriteria</Button></div></div> : null}
              </fieldset>
              {formError ? <p role="alert" className="text-sm text-danger md:col-span-2">{formError}</p> : null}
            </form>
          </FormDialog>
        ) : null}
        <AsyncFeedback
          error={save.error}
          isError={save.isError}
          isSuccess={false}
          errorMessage="Tugas belum dapat disimpan. Periksa data dan jadwal pengumpulan."
          successMessage=""
        />

        <section className="space-y-4">
          <FilterBar
            search={
              <FilterSearch
                label="Cari tugas"
                placeholder="Cari judul atau instruksi tugas…"
                value={search}
                onValueChange={(value) => {
                  setSearch(value);
                  setPage(1);
                  setAssignmentId("");
                  setSelectedAssignment(null);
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
                    setAssignmentId("");
                    setSelectedAssignment(null);
                    closeReview();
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
                  placeholder="Semua status tugas"
                  options={[
                    { value: "all", label: "Semua status" },
                    { value: "draft", label: "Draft" },
                    { value: "published", label: "Dipublikasikan" },
                    { value: "closed", label: "Ditutup" },
                  ]}
                />
              </label>,
            ] as const}
          />
          {courses.isLoading ? (
            <FilterOptionsSkeleton label="Memuat pilihan course" />
          ) : null}
          <h2 className="section-title">
            Daftar tugas ({assignments.data?.meta.total ?? "—"})
          </h2>
          {courses.isError ? (
            <ErrorState
              label="Daftar course belum dapat dimuat."
              onRetry={() => void courses.refetch()}
            />
          ) : null}
          {assignments.isLoading ? (
            <RecordListSkeleton label="Memuat daftar tugas" rows={4} />
          ) : null}
          {assignments.isError ? (
            <ErrorState
              label="Tugas belum dapat dimuat."
              onRetry={() => void assignments.refetch()}
            />
          ) : null}
          {!assignments.isLoading &&
          !assignments.isError &&
          assignments.data?.data.length === 0 ? (
            <EmptyState
              title="Belum ada tugas"
              description="Belum ada tugas yang sesuai dengan filter ini."
            />
          ) : null}
          {assignments.data?.data.length ? (
            <div className="record-list">
              {assignments.data?.data.map((assignment) => (
                <article className="record-row" key={assignment.id}>
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <span
                        className={
                          "status-badge " +
                          (assignment.status === "published"
                            ? "status-active"
                            : "")
                        }
                      >
                        {assignment.status}
                      </span>
                      <h2 className="mt-3 text-lg font-semibold">
                        {assignment.title}
                      </h2>
                      <p className="mt-1 text-xs text-muted">
                        {assignment.course_name ??
                          courses.data?.find(
                            (c) => c.id === assignment.course_id,
                          )?.name}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-3 self-end sm:self-start">
                      <span className="text-sm font-semibold">
                        {assignment.max_score} poin
                      </span>
                      <div className="flex flex-wrap justify-end gap-2">
                        {assignment.status === "draft" ? (
                          <ActionButton
                            icon={Send}
                            label={`Publikasikan ${assignment.title}`}
                            tone="success"
                            pending={publish.isPending}
                            onClick={() => publish.mutate(assignment.id, {
                              onSuccess: () => notifySuccess(`Tugas ${assignment.title} berhasil dipublikasikan.`),
                              onError: (error) => notifyError(getApiErrorMessage(error, `Tugas ${assignment.title} belum dapat dipublikasikan. Periksa instruksi, tenggat, skor, dan rubriknya.`)),
                            })}
                          />
                        ) : null}
                        <ActionButton
                          icon={Inbox}
                          label={`Lihat pengumpulan ${assignment.title}`}
                          tone="success"
                          onClick={() => {
                            closeReview();
                            setAssignmentId(assignment.id);
                            setSelectedAssignment(assignment);
                            setSubmissionSearch("");
                            setSubmissionPage(1);
                            setSubmissionScrollRequest((request) => request + 1);
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-muted">
                    Batas pengumpulan {formatWibDateTime(assignment.due_at)}
                  </p>
                </article>
              ))}
            </div>
          ) : null}
          {assignments.data ? (
            <Pagination
              page={page}
              totalPages={assignments.data.meta.total_pages}
              totalItems={assignments.data.meta.total}
              pageSize={assignmentPageSize}
              onPageChange={setPage}
              onPageSizeChange={(value) => {
                setAssignmentPageSize(value);
                setPage(1);
              }}
            />
          ) : null}
          <AsyncFeedback
            error={publish.error}
            isError={publish.isError}
            isSuccess={publish.isSuccess}
            errorMessage="Tugas belum dapat dipublikasikan."
            successMessage="Tugas berhasil dipublikasikan."
          />
        </section>
        {assignmentId ? (
          <DataTableShell
            role="region"
            aria-label={`Pengumpulan tugas ${selectedAssignment?.title ?? "terpilih"}`}
          >
            <div
              ref={submissionSectionRef}
              aria-hidden="true"
              style={{ height: 0, scrollMarginTop: "6rem" }}
            />
            <FilterBar>
              <FilterSearch
                label="Cari pengumpulan"
                placeholder="Cari nama siswa atau isi jawaban…"
                value={submissionSearch}
                onValueChange={(value) => {
                  setSubmissionSearch(value);
                  setSubmissionPage(1);
                }}
              />
            </FilterBar>
            {submissions.isLoading ? (
              <DataTableSkeleton
                label="Memuat pengumpulan tugas"
                rows={5}
                columns={[
                  { label: "Siswa", kind: "stack" },
                  { label: "Jawaban", kind: "stack" },
                  { label: "Nilai", kind: "numeric", align: "right" },
                  { label: "Feedback", kind: "stack" },
                  { label: "Aksi", kind: "actions", align: "center" },
                ]}
              />
            ) : null}
            {!submissions.isLoading && submissions.data?.data.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title={
                    submissionSearch
                      ? "Pengumpulan tidak ditemukan"
                      : "Belum ada pengumpulan"
                  }
                  description={
                    submissionSearch
                      ? "Coba kata kunci lain untuk menemukan pengumpulan siswa."
                      : "Belum ada pengumpulan untuk tugas ini."
                  }
                />
              </div>
            ) : null}
            {submissions.isError ? (
              <div className="p-5">
                <ErrorState
                  label="Pengumpulan siswa belum dapat dimuat."
                  onRetry={() => void submissions.refetch()}
                />
              </div>
            ) : null}
            {submissions.data?.data.length ? (
              <DataTable
                caption="Pengumpulan tugas siswa"
                className={styles.submissionTable}
              >
                <thead>
                  <tr>
                    <th>Siswa</th>
                    <th>Jawaban</th>
                    <th>Nilai</th>
                    <th>Feedback</th>
                    <th className="action-column">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.data?.data.map((item, index) => (
                    <SubmissionRow
                      key={`${item.id}-${item.submitted_at}-${item.graded_at ?? "pending"}`}
                      submission={item}
                      maxScore={selectedAssignment?.max_score ?? 100}
                      onReview={() => openReview(index)}
                    />
                  ))}
                </tbody>
              </DataTable>
            ) : null}
            {submissions.data ? (
              <Pagination
                page={submissionPage}
                totalPages={submissions.data.meta.total_pages}
                totalItems={submissions.data.meta.total}
                pageSize={submissionPageSize}
                onPageChange={setSubmissionPage}
                onPageSizeChange={(value) => {
                  setSubmissionPageSize(value);
                  setSubmissionPage(1);
                }}
              />
            ) : null}
          </DataTableShell>
        ) : null}
        {reviewedSubmission && selectedAssignment ? (
          <SubmissionReviewDrawer
            key={`${reviewedSubmission.id}-${reviewedSubmission.submitted_at}-${reviewedSubmission.graded_at ?? reviewedSubmission.status}`}
            submission={reviewedSubmission}
            assignment={selectedAssignment}
            now={now}
            reviewIndex={reviewIndex ?? 0}
            reviewCount={submissionRows.length}
            pending={grade.isPending || returnSubmission.isPending}
            gradeError={grade.error}
            gradeIsError={grade.isError}
            gradeIsSuccess={grade.isSuccess}
            returnError={returnSubmission.error}
            returnIsError={returnSubmission.isError}
            returnIsSuccess={returnSubmission.isSuccess}
            onClose={closeReview}
            onPrevious={() => moveReview((reviewIndex ?? 0) - 1)}
            onNext={() => moveReview((reviewIndex ?? 0) + 1)}
            onGrade={(score, feedback, rubric_scores) => {
              returnSubmission.reset();
              grade.mutate({
                id: reviewedSubmission.id,
                input: { score, feedback, ...(rubric_scores.length ? { rubric_scores } : {}) },
              }, {
                onSuccess: () => notifySuccess(`Nilai ${reviewedSubmission.student_name ?? "siswa"} untuk tugas ${selectedAssignment.title} berhasil disimpan.`),
                onError: (error) => notifyError(getApiErrorMessage(error, `Nilai untuk ${reviewedSubmission.student_name ?? "siswa"} pada tugas ${selectedAssignment.title} belum dapat disimpan. Periksa skor dan nilai rubrik.`)),
              });
            }}
            onReturn={(feedback) => {
              grade.reset();
              returnSubmission.mutate({
                id: reviewedSubmission.id,
                input: { feedback },
              }, {
                onSuccess: () => notifySuccess(`Pengumpulan ${reviewedSubmission.student_name ?? "siswa"} berhasil dikembalikan untuk diperbaiki.`),
                onError: (error) => notifyError(getApiErrorMessage(error, `Pengumpulan ${reviewedSubmission.student_name ?? "siswa"} untuk tugas ${selectedAssignment.title} belum dapat dikembalikan. Periksa umpan balik dan status penilaian.`)),
              });
            }}
          />
        ) : null}
      </div>
    </RoleBoundary>
  );
}
function SubmissionRow({
  submission,
  maxScore,
  onReview,
}: {
  submission: AssignmentSubmission;
  maxScore: number;
  onReview: () => void;
}) {
  const statusLabel = submission.status === "returned"
    ? "Menunggu revisi siswa"
    : submission.status === "graded"
      ? "Sudah dinilai"
      : "Menunggu penilaian";
  const statusTone = submission.status === "returned"
    ? "neutral"
    : submission.status === "graded"
      ? "success"
      : "warning";
  const hasRubricFeedback = submission.rubric_scores?.some((item) => item.feedback.trim());
  const feedbackPreview = submission.feedback.trim() || (hasRubricFeedback ? "Feedback rubrik tersedia" : "Belum ada feedback");
  const answerPreview = submission.content?.trim() || "Siswa tidak menyertakan jawaban teks.";

  return (
    <tr>
      <td>
        <div className="flex min-w-0 items-center gap-3">
          <ProfileInitials name={submission.student_name ?? ""} />
          <div className="min-w-0">
            <p className="font-semibold">{submission.student_name ?? "Siswa"}</p>
            <StatusBadge className="mt-1" tone={statusTone}>{statusLabel}</StatusBadge>
          </div>
        </div>
      </td>
      <td className={styles.answerCell}>
        <p className={styles.answerPreview}>{answerPreview}</p>
        {submission.attachment_url ? <span className={styles.attachmentNote}>Lampiran tersedia</span> : null}
      </td>
      <td className={styles.scoreCell}>
        {submission.score === null ? <span className="text-muted">Belum dinilai</span> : <strong>{submission.score} / {maxScore}</strong>}
      </td>
      <td className={styles.feedbackCell}>
        <p className={styles.feedbackPreview}>{feedbackPreview}</p>
      </td>
      <td className="action-column">
        <Button variant="secondary" size="compact" onClick={onReview}>
          <Eye size={16} aria-hidden="true" />Tinjau
        </Button>
      </td>
    </tr>
  );
}

function SubmissionReviewDrawer({
  submission,
  assignment,
  now,
  reviewIndex,
  reviewCount,
  pending,
  gradeError,
  gradeIsError,
  gradeIsSuccess,
  returnError,
  returnIsError,
  returnIsSuccess,
  onClose,
  onPrevious,
  onNext,
  onGrade,
  onReturn,
}: {
  submission: AssignmentSubmission;
  assignment: Assignment;
  now: number;
  reviewIndex: number;
  reviewCount: number;
  pending: boolean;
  gradeError: unknown;
  gradeIsError: boolean;
  gradeIsSuccess: boolean;
  returnError: unknown;
  returnIsError: boolean;
  returnIsSuccess: boolean;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onGrade: (score: number, feedback: string, rubricScores: { criterion_id: string; score: number; feedback: string }[]) => void;
  onReturn: (feedback: string) => void;
}) {
  const rubric = assignment.rubric ?? [];
  const [scoreValue, setScoreValue] = useState(String(submission.score ?? ""));
  const [feedback, setFeedback] = useState(submission.feedback ?? "");
  const [rubricScores, setRubricScores] = useState<Record<string, string>>(() => Object.fromEntries(rubric.map((criterion) => [criterion.id, String(submission.rubric_scores?.find((item) => item.criterion_id === criterion.id)?.score ?? "")])));
  const [rubricFeedback, setRubricFeedback] = useState<Record<string, string>>(() => Object.fromEntries(rubric.map((criterion) => [criterion.id, submission.rubric_scores?.find((item) => item.criterion_id === criterion.id)?.feedback ?? ""])));
  const attachmentHref = safeExternalHttpUrl(submission.attachment_url);
  const scoredTotal = rubric.reduce((total, criterion) => total + (Number(rubricScores[criterion.id]) || 0), 0);
  const rubricComplete = rubric.every((criterion) => {
    const value = rubricScores[criterion.id] ?? "";
    if (!value.trim()) return false;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= criterion.max_score;
  });
  const numericScore = scoreValue.trim() === "" ? null : Number(scoreValue);
  const scoreIsValid = rubric.length
    ? rubricComplete && scoredTotal <= assignment.max_score
    : numericScore !== null && Number.isFinite(numericScore) && numericScore >= 0 && numericScore <= assignment.max_score;
  const canReturn = assignment.status === "published" && new Date(assignment.due_at).getTime() > now;
  const returnUnavailableReason = assignment.status !== "published"
    ? "Tugas sudah ditutup"
    : new Date(assignment.due_at).getTime() <= now
      ? "Batas pengumpulan terlewati"
      : "Revisi tidak tersedia";
  const statusLabel = submission.status === "returned"
    ? "Menunggu revisi siswa"
    : submission.status === "graded"
      ? "Sudah dinilai"
      : "Menunggu penilaian";
  const statusTone = submission.status === "returned"
    ? "neutral"
    : submission.status === "graded"
      ? "success"
      : "warning";

  function saveGrade() {
    if (pending || !scoreIsValid || submission.status === "returned") return;
    const finalScore = rubric.length ? scoredTotal : numericScore;
    if (finalScore === null) return;
    onGrade(
      finalScore,
      feedback,
      rubric.map((criterion) => ({
        criterion_id: criterion.id,
        score: Number(rubricScores[criterion.id]),
        feedback: rubricFeedback[criterion.id] ?? "",
      })),
    );
  }

  const reviewFooter = (
    <div className={styles.reviewFooter}>
      <div className={styles.reviewNavigation}>
        <Button variant="secondary" size="compact" onClick={onPrevious} disabled={pending || reviewIndex <= 0}>
          <ChevronLeft size={16} aria-hidden="true" />Sebelumnya
        </Button>
        <span>Pengumpulan {reviewIndex + 1} dari {reviewCount} di halaman ini</span>
        <Button variant="secondary" size="compact" onClick={onNext} disabled={pending || reviewIndex + 1 >= reviewCount}>
          Berikutnya<ChevronRight size={16} aria-hidden="true" />
        </Button>
      </div>
      <div className={styles.reviewActions}>
        {submission.status === "submitted" ? (
          <Button variant="secondary" onClick={() => onReturn(feedback)} disabled={pending || !canReturn || !feedback.trim()}>
            <RotateCcw size={16} aria-hidden="true" />Minta revisi
          </Button>
        ) : null}
        <Button onClick={saveGrade} disabled={pending || !scoreIsValid || submission.status === "returned"}>
          <Save size={16} aria-hidden="true" />{pending ? "Menyimpan…" : "Simpan penilaian"}
        </Button>
      </div>
    </div>
  );

  return (
    <FormDialog
      id={`submission-review-${submission.id}`}
      icon={ClipboardList}
      eyebrow="Penilaian pengumpulan"
      title={submission.student_name ?? "Siswa"}
      description={assignment.title}
      onClose={onClose}
      dismissible={!pending}
      footer={reviewFooter}
    >
      <div className={styles.reviewBody}>
            <StatusBadge tone={statusTone}>{statusLabel}</StatusBadge>
            <AsyncFeedback
              error={gradeError}
              isError={gradeIsError}
              isSuccess={gradeIsSuccess}
              errorMessage="Nilai belum dapat disimpan. Periksa skor dan coba lagi."
              successMessage="Nilai dan feedback berhasil disimpan."
            />
            <AsyncFeedback
              error={returnError}
              isError={returnIsError}
              isSuccess={returnIsSuccess}
              errorMessage="Tugas belum dapat dikembalikan untuk revisi. Periksa status pengumpulan dan batas waktunya."
              successMessage="Tugas dikembalikan kepada siswa untuk direvisi."
            />
            <section className={styles.submissionMeta} aria-label="Detail pengumpulan">
              <div><span>Tugas</span><strong>{assignment.title}</strong></div>
              <div><span>Dikumpulkan</span><strong>{formatWibDateTime(submission.submitted_at)}</strong></div>
            </section>
            <section className={styles.answerSection} aria-labelledby="submission-answer-heading">
              <div className={styles.sectionHeading}>
                <h3 id="submission-answer-heading">Jawaban siswa</h3>
                <span>Jawaban lengkap</span>
              </div>
              <div className={styles.answerBody}>
                {submission.content?.trim() ? submission.content : "Siswa tidak menyertakan jawaban teks."}
              </div>
              {submission.attachment_url && attachmentHref ? (
                <a className={styles.attachmentLink} href={attachmentHref} target="_blank" rel="noopener noreferrer">
                  Buka tautan lampiran
                </a>
              ) : submission.attachment_url ? (
                <p className={styles.attachmentError} role="status">Tautan lampiran tidak valid.</p>
              ) : null}
            </section>
            <section className={styles.gradingSection} aria-labelledby="submission-grade-heading">
              <div className={styles.sectionHeading}>
                <h3 id="submission-grade-heading">Nilai dan feedback</h3>
                <span>Maks. {assignment.max_score} poin</span>
              </div>
              {rubric.length ? (
                <div className="assignment-rubric-grade-list">
                  {rubric.map((criterion) => (
                    <label className="assignment-rubric-grade" key={criterion.id}>
                      <span><strong>{criterion.title}</strong><small>Maks. {criterion.max_score} poin</small></span>
                      <input
                        aria-label={"Nilai " + criterion.title}
                        className="field-input w-24"
                        type="number"
                        min={0}
                        max={criterion.max_score}
                        step={0.01}
                        value={rubricScores[criterion.id] ?? ""}
                        onChange={(event) => {
                          const next = { ...rubricScores, [criterion.id]: event.target.value };
                          setRubricScores(next);
                          setScoreValue(String(rubric.reduce((total, item) => total + (Number(next[item.id]) || 0), 0)));
                        }}
                        placeholder="Poin"
                        disabled={pending}
                      />
                      <textarea
                        aria-label={"Feedback " + criterion.title}
                        className="field-input min-w-40"
                        rows={2}
                        value={rubricFeedback[criterion.id] ?? ""}
                        onChange={(event) => setRubricFeedback({ ...rubricFeedback, [criterion.id]: event.target.value })}
                        placeholder="Catatan kriteria…"
                        disabled={pending}
                      />
                    </label>
                  ))}
                  <span className="assignment-rubric-score-total">Nilai akhir otomatis: {scoredTotal} / {assignment.max_score} poin</span>
                </div>
              ) : (
                <>
                  <label className="field-label">
                    Nilai
                    <input
                      aria-label="Nilai"
                      className="field-input"
                      type="number"
                      min={0}
                      max={assignment.max_score}
                      step={0.01}
                      value={scoreValue}
                      aria-invalid={!scoreIsValid}
                      onChange={(event) => setScoreValue(event.target.value)}
                      placeholder={"Maks. " + assignment.max_score}
                      disabled={pending}
                    />
                  </label>
                  <p className={styles.fieldHelp}>
                    {numericScore === null
                      ? "Nilai wajib diisi; masukkan 0 jika hasil penilaian memang nol."
                      : !scoreIsValid
                        ? "Nilai harus antara 0 dan " + assignment.max_score + "."
                        : "Nilai 0 tetap sah jika sesuai hasil penilaian."}
                  </p>
                </>
              )}
              <label className="field-label">
                Feedback untuk siswa
                <textarea
                  className={"field-input " + styles.feedbackInput}
                  rows={4}
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  placeholder="Tulis catatan untuk siswa…"
                  disabled={pending}
                />
              </label>
              {submission.status === "returned" ? (
                <p className={styles.stateNotice} role="status">Tugas sudah dikembalikan dan menunggu revisi siswa. Penilaian baru tersedia setelah siswa mengirim ulang.</p>
              ) : null}
              {submission.status === "submitted" ? (
                <p className={styles.fieldHelp}>
                  {!canReturn ? returnUnavailableReason + "; permintaan revisi tidak tersedia." : !feedback.trim() ? "Isi feedback terlebih dahulu jika ingin meminta revisi." : "Kamu dapat menyimpan nilai atau meminta siswa memperbaiki jawaban."}
                </p>
              ) : null}
            </section>
      </div>
    </FormDialog>
  );
}
