"use client";
import { ActionButton } from "@/components/ui/action-button";
import { useEffect, useState, type FormEvent } from "react";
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
import {
  ClipboardList,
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
const PAGE_SIZE = 25;
const emptyForm = { title: "", instructions: "", due_at: "", max_score: 100, rubric: [] as { id: string; title: string; description: string; max_score: number }[] };
export function TeacherAssignmentsWorkspace() {
  const { success: notifySuccess } = useToast();
  const { user } = useAuth();
  const [now, setNow] = useState(() => Date.now());
  const [editorOpen, setEditorOpen] = useState(false);
  const courses = useAllCourses();
  const [courseFilter, setCourseFilter] = useState("all");
  const [targetCourseId, setTargetCourseId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [assignmentPageSize, setAssignmentPageSize] = useState(PAGE_SIZE);
  const [assignmentId, setAssignmentId] = useState("");
  const [selectedAssignment, setSelectedAssignment] =
    useState<Assignment | null>(null);
  const [submissionSearch, setSubmissionSearch] = useState("");
  const [submissionPage, setSubmissionPage] = useState(1);
  const [submissionPageSize, setSubmissionPageSize] = useState(PAGE_SIZE);
  const [form, setForm] = useState(emptyForm);
  const [rubricEnabled, setRubricEnabled] = useState(false);
  const [formError, setFormError] = useState("");
  const assignments = useAssignments(
    courseFilter === "all" ? undefined : courseFilter,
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
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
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
      },
    );
  }
  const courseOptions =
    courses.data?.map((item) => ({ value: item.id, label: item.name })) ?? [];
  return (
    <RoleBoundary allow={["teacher", "curriculum"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Pembelajaran · Tugas"
          title="Tugas"
          description="Siapkan tugas, tinjau pengumpulan siswa, lalu berikan nilai dan umpan balik."
          icon={ClipboardList}
          actions={
            <Button
              id="assignment-editor-trigger"
              aria-haspopup="dialog"
              aria-expanded={editorOpen}
              aria-controls={editorOpen ? "assignment-editor" : undefined}
              onClick={() => {
                save.reset();
                setForm(emptyForm);
                setRubricEnabled(false);
                setFormError("");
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
                {rubricEnabled ? <div className="assignment-rubric-list">{form.rubric.map((criterion, index) => <div className="assignment-rubric-row" key={criterion.id}><label className="field-label">Nama kriteria<input className="field-input" value={criterion.title} onChange={(event) => setForm((current) => ({ ...current, rubric: current.rubric.map((item) => item.id === criterion.id ? { ...item, title: event.target.value } : item) }))} placeholder={`Contoh: Ketepatan konsep ${index + 1}`} maxLength={100} required /></label><label className="field-label">Poin<input className="field-input" type="number" min={0.01} max={form.max_score} step={0.01} value={criterion.max_score} onChange={(event) => setForm((current) => ({ ...current, rubric: current.rubric.map((item) => item.id === criterion.id ? { ...item, max_score: Number(event.target.value) } : item) }))} required /></label><label className="field-label assignment-rubric-description">Deskripsi kriteria<input className="field-input" value={criterion.description} onChange={(event) => setForm((current) => ({ ...current, rubric: current.rubric.map((item) => item.id === criterion.id ? { ...item, description: event.target.value } : item) }))} placeholder="Apa yang dinilai pada kriteria ini?" maxLength={500} /></label>{form.rubric.length > 1 ? <Button type="button" variant="secondary" onClick={() => setForm((current) => ({ ...current, rubric: current.rubric.filter((item) => item.id !== criterion.id) }))}>Hapus</Button> : null}</div>)}<div className="assignment-rubric-total"><span>Total rubrik</span><strong>{form.rubric.reduce((total, item) => total + item.max_score, 0)} / {form.max_score} poin</strong><Button type="button" variant="secondary" disabled={form.rubric.length >= 12} onClick={() => setForm((current) => ({ ...current, rubric: [...current.rubric, { id: globalThis.crypto?.randomUUID?.() ?? `rubric-${Date.now()}-${current.rubric.length}`, title: "", description: "", max_score: 1 }] }))}>Tambah kriteria</Button></div></div> : null}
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
                  value={courseFilter}
                  onValueChange={(value) => {
                    setCourseFilter(value);
                    setPage(1);
                    setAssignmentId("");
                    setSelectedAssignment(null);
                  }}
                  placeholder="Semua course"
                  options={[
                    { value: "all", label: "Semua course" },
                    ...courseOptions,
                  ]}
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
                  <div className="flex items-start justify-between gap-4">
                    <div>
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
                    <span className="text-sm font-semibold">
                      {assignment.max_score} poin
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-muted">
                    Batas pengumpulan {formatWibDateTime(assignment.due_at)}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {assignment.status === "draft" ? (
                      <ActionButton
                        icon={Send}
                        label={`Publikasikan ${assignment.title}`}
                        pending={publish.isPending}
                        onClick={() => publish.mutate(assignment.id)}
                      />
                    ) : null}
                    <ActionButton
                      icon={Inbox}
                      label={`Lihat pengumpulan ${assignment.title}`}
                      onClick={() => {
                        setAssignmentId(assignment.id);
                        setSelectedAssignment(assignment);
                        setSubmissionSearch("");
                        setSubmissionPage(1);
                      }}
                    />
                  </div>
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
          <DataTableShell>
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
            <div className="px-5">
              <AsyncFeedback
                error={grade.error}
                isError={grade.isError}
                isSuccess={grade.isSuccess}
                errorMessage="Nilai belum dapat disimpan. Periksa skor dan coba lagi."
                successMessage="Nilai dan feedback berhasil disimpan."
              />
              <AsyncFeedback
                error={returnSubmission.error}
                isError={returnSubmission.isError}
                isSuccess={returnSubmission.isSuccess}
                errorMessage="Tugas belum dapat dikembalikan untuk revisi. Periksa status pengumpulan dan batas waktunya."
                successMessage="Tugas dikembalikan kepada siswa untuk direvisi."
              />
            </div>
            {submissions.data?.data.length ? (
              <DataTable caption="Pengumpulan tugas siswa">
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
                  {submissions.data?.data.map((item) => (
                    <SubmissionRow
                      key={`${item.id}-${item.submitted_at}-${item.graded_at ?? "pending"}`}
                      submission={item}
                      rubric={selectedAssignment?.rubric ?? []}
                      maxScore={selectedAssignment?.max_score ?? 100}
                      pending={grade.isPending || returnSubmission.isPending}
                      canReturn={Boolean(
                        selectedAssignment?.status === "published" &&
                        new Date(selectedAssignment.due_at).getTime() > now,
                      )}
                      returnUnavailableReason={
                        selectedAssignment?.status !== "published"
                          ? "Tugas sudah ditutup"
                          : selectedAssignment &&
                              new Date(selectedAssignment.due_at).getTime() <= now
                            ? "Batas pengumpulan terlewati"
                            : "Revisi tidak tersedia"
                      }
                      onGrade={(score, feedback, rubric_scores) => {
                        returnSubmission.reset();
                        grade.mutate({
                          id: item.id,
                          input: { score, feedback, ...(rubric_scores.length ? { rubric_scores } : {}) },
                        });
                      }}
                      onReturn={(feedback) => {
                        grade.reset();
                        returnSubmission.mutate({
                          id: item.id,
                          input: { feedback },
                        });
                      }}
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
      </div>
    </RoleBoundary>
  );
}
function SubmissionRow({
  submission,
  rubric,
  maxScore,
  onGrade,
  onReturn,
  pending,
  canReturn,
  returnUnavailableReason,
}: {
  submission: AssignmentSubmission;
  maxScore: number;
  pending: boolean;
  canReturn: boolean;
  returnUnavailableReason: string;
  rubric: NonNullable<Assignment["rubric"]>;
  onGrade: (score: number, feedback: string, rubricScores: { criterion_id: string; score: number; feedback: string }[]) => void;
  onReturn: (feedback: string) => void;
}) {
  const [score, setScoreValue] = useState(String(submission.score ?? ""));
  const setScore = (value: string | number) => setScoreValue(String(value));
  const [feedback, setFeedback] = useState(submission.feedback);
  const [rubricScores, setRubricScores] = useState<Record<string, string>>(() => Object.fromEntries(rubric.map((criterion) => [criterion.id, String(submission.rubric_scores?.find((item) => item.criterion_id === criterion.id)?.score ?? "")] )));
  const [rubricFeedback, setRubricFeedback] = useState<Record<string, string>>(() => Object.fromEntries(rubric.map((criterion) => [criterion.id, submission.rubric_scores?.find((item) => item.criterion_id === criterion.id)?.feedback ?? ""])));
  const attachmentHref = safeExternalHttpUrl(submission.attachment_url);
  const scoredTotal = rubric.reduce((total, criterion) => total + (Number(rubricScores[criterion.id]) || 0), 0);
  const rubricComplete = rubric.every((criterion) => {
    const value = rubricScores[criterion.id] ?? "";
    if (!value.trim()) return false;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= criterion.max_score;
  });
  const numericScore = score.trim() === "" ? null : Number(score);
  const scoreIsValid = rubric.length
    ? rubricComplete && scoredTotal <= maxScore
    : numericScore !== null &&
      Number.isFinite(numericScore) &&
      numericScore >= 0 &&
      numericScore <= maxScore;

  return (
    <tr>
      <td>
        <div className="flex min-w-0 items-center gap-3">
          <ProfileInitials name={submission.student_name ?? ""} />
          <div className="min-w-0">
            <p className="font-semibold">{submission.student_name}</p>
            <p className="mt-1 text-xs text-muted">
              {submission.status === "returned"
                ? "Menunggu revisi siswa"
                : submission.status === "graded"
                  ? "Sudah dinilai"
                  : "Menunggu penilaian"}
            </p>
          </div>
        </div>
      </td>
      <td className="max-w-sm whitespace-normal">
        <p>{submission.content}</p>
        {submission.attachment_url && attachmentHref ? (
          <a
            className="mt-2 inline-block text-primary underline underline-offset-4"
            href={attachmentHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buka tautan lampiran
          </a>
        ) : submission.attachment_url ? (
          <p className="mt-2 text-xs text-muted" role="status">
            Tautan lampiran tidak valid.
          </p>
        ) : null}
      </td>
      <td>
        {rubric.length ? <div className="assignment-rubric-grade-list">{rubric.map((criterion) => <label className="assignment-rubric-grade" key={criterion.id}><span><strong>{criterion.title}</strong><small>Maks. {criterion.max_score} poin</small></span><input aria-label={`Nilai ${criterion.title}`} className="field-input w-24" type="number" min={0} max={criterion.max_score} step={0.01} value={rubricScores[criterion.id] ?? ""} onChange={(event) => { const next = { ...rubricScores, [criterion.id]: event.target.value }; setRubricScores(next); setScore(rubric.reduce((total, item) => total + (Number(next[item.id]) || 0), 0)); }} placeholder="Poin" /><input aria-label={`Feedback ${criterion.title}`} className="field-input min-w-40" value={rubricFeedback[criterion.id] ?? ""} onChange={(event) => setRubricFeedback({ ...rubricFeedback, [criterion.id]: event.target.value })} placeholder="Catatan kriteria…" /></label>)}</div> : <input
          aria-label="Nilai"
          className="field-input w-24"
          type="number"
          min={0}
          max={maxScore}
          value={score}
          aria-invalid={!rubric.length && !scoreIsValid}
          aria-describedby={`assignment-score-help-${submission.id}`}
          onChange={(e) => setScore(e.target.value)}
          placeholder={`Maks. ${maxScore}`}
        />}
        {!rubric.length ? (
          <p
            id={`assignment-score-help-${submission.id}`}
            className="mt-1 text-xs text-muted"
          >
            {numericScore === null
              ? "Nilai wajib diisi; masukkan 0 jika hasil penilaian memang nol."
              : !scoreIsValid
                ? `Nilai harus antara 0 dan ${maxScore}.`
                : "Nilai 0 tetap sah jika sesuai hasil penilaian."}
          </p>
        ) : null}
        {rubric.length ? <span className="assignment-rubric-score-total">Nilai akhir otomatis: {scoredTotal} / {maxScore}</span> : null}
      </td>
      <td>
        <input
          aria-label="Feedback"
          className="field-input min-w-56"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Tulis catatan untuk siswa…"
        />
      </td>
      <td className="action-column">
        <div className="record-actions">
          <ActionButton
            icon={Save}
            label={`Simpan nilai ${submission.student_name ?? "siswa"}`}
            pending={pending}
            disabled={
              pending ||
              !scoreIsValid ||
              submission.status === "returned"
            }
            onClick={() => {
              if (!scoreIsValid) return;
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
            }}
          />
          {submission.status === "submitted" ? (
            <ActionButton
              icon={RotateCcw}
              label={
                !canReturn
                  ? `${returnUnavailableReason}; revisi tidak tersedia`
                  : !feedback.trim()
                    ? `Isi feedback sebelum meminta revisi dari ${submission.student_name ?? "siswa"}`
                    : `Minta revisi dari ${submission.student_name ?? "siswa"}`
              }
              pending={pending}
              disabled={pending || !canReturn || !feedback.trim()}
              onClick={() => onReturn(feedback)}
            />
          ) : null}
        </div>
      </td>
    </tr>
  );
}
