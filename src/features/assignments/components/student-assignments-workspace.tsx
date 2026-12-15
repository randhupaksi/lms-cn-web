"use client";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { useEffect, useState } from "react";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import { useAllCourses } from "@/features/academics";
import {
  useAssignments,
  useSubmitAssignment,
} from "@/features/assignments/use-assignments";
import { PageHeader } from "@/components/ui/page-header";
import { ClipboardList } from "lucide-react";
import { RadixSelectField } from "@/components/ui/radix-select";
import { StatusBadge } from "@/components/ui/status-badge";
import { AsyncFeedback } from "@/components/async-feedback";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { formatWibDateTime } from "@/lib/date-time";
import { safeExternalHttpUrl } from "@/lib/safe-external-url";
import {
  readSessionDraft,
  removeSessionDraft,
  sessionDraftKey,
  writeSessionDraft,
} from "@/lib/session-drafts";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import { getApiErrorMessage } from "@/lib/api-error";
import type { Assignment } from "@/types/lms";
import {
  AssignmentCardsSkeleton,
  FilterOptionsSkeleton,
} from "@/components/ui/skeleton-patterns";
const PAGE_SIZE = 25;
const submissionLabel = {
  submitted: "Menunggu penilaian",
  graded: "Sudah dinilai",
  returned: "Dikembalikan",
} as const;
type AssignmentTextDraft = { content: string };

function readAssignmentTextDraft(key: string): AssignmentTextDraft | null {
  const value = readSessionDraft<unknown>(key);
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const content = (value as { content?: unknown }).content;
  return typeof content === "string" ? { content } : null;
}

export function StudentAssignmentsWorkspace() {
  const { user } = useAuth();
  return <StudentAssignmentsContent key={user?.id ?? "signed-out"} />;
}

function StudentAssignmentsContent() {
  const { success: notifySuccess, error: notifyError } = useToast();
  const [now, setNow] = useState(() => Date.now());
  const { user } = useAuth();
  const courses = useAllCourses();
  const [courseFilter, setCourseFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [activeId, setActiveId] = useState("");
  const [drafts, setDrafts] = useState<
    Record<string, { content: string; attachment_url: string }>
  >({});
  const [storedDraftIds, setStoredDraftIds] = useState<Record<string, boolean>>(
    {},
  );
  const [draftStatus, setDraftStatus] = useState<
    Record<string, "saved" | "restored" | "unavailable">
  >({});
  const draft = drafts[activeId] ?? { content: "", attachment_url: "" };
  const assignments = useAssignments(
    courseFilter === "all" ? undefined : courseFilter,
    {
      search,
      status: statusFilter === "all" ? undefined : statusFilter,
      page,
      per_page: pageSize,
    },
  );
  const submit = useSubmitAssignment();
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!user?.id || !assignments.data) return;

    const timeout = window.setTimeout(() => {
      const availableDrafts: Record<string, boolean> = {};
      for (const assignment of assignments.data.data) {
        const key = sessionDraftKey(
          "assignment",
          user.id,
          assignment.course_id,
          assignment.id,
        );
        const saved = readAssignmentTextDraft(key);
        if (
          assignment.submission &&
          assignment.submission.status !== "returned"
        ) {
          removeSessionDraft(key);
          continue;
        }
        if (saved?.content.trim()) availableDrafts[assignment.id] = true;
      }
      setStoredDraftIds(availableDrafts);
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [assignments.data, user?.id]);

  function openAnswer(assignment: Assignment) {
    const key = sessionDraftKey(
      "assignment",
      user?.id,
      assignment.course_id,
      assignment.id,
    );
    const saved = readAssignmentTextDraft(key);
    const initial = saved
      ? {
          content: saved.content,
          // Only answer text is persisted. Keep the server attachment on a
          // returned submission when available; never restore an old URL.
          attachment_url: assignment.submission?.attachment_url ?? "",
        }
      : assignment.submission
        ? {
            content: assignment.submission.content,
            attachment_url: assignment.submission.attachment_url,
          }
        : drafts[assignment.id] ?? { content: "", attachment_url: "" };
    setDrafts((previous) => ({ ...previous, [assignment.id]: initial }));
    setDraftStatus((previous) => {
      const next = { ...previous };
      if (saved) next[assignment.id] = "restored";
      else if (!next[assignment.id]) delete next[assignment.id];
      return next;
    });
    setActiveId(assignment.id);
    if (saved?.content.trim()) {
      setStoredDraftIds((previous) => ({ ...previous, [assignment.id]: true }));
    }
  }

  function updateAnswerDraft(
    assignmentId: string,
    field: "content" | "attachment_url",
    value: string,
  ) {
    const current = drafts[assignmentId] ?? { content: "", attachment_url: "" };
    const next = { ...current, [field]: value };
    setDrafts((previous) => ({ ...previous, [assignmentId]: next }));
    if (field !== "content") return;

    const assignment = assignments.data?.data.find(
      (item) => item.id === assignmentId,
    );
    const key = assignment
      ? sessionDraftKey("assignment", user?.id, assignment.course_id, assignmentId)
      : "";
    if (!value.trim()) {
      removeSessionDraft(key);
      setStoredDraftIds((previous) => {
        const updated = { ...previous };
        delete updated[assignmentId];
        return updated;
      });
      setDraftStatus((previous) => {
        const next = { ...previous };
        delete next[assignmentId];
        return next;
      });
      return;
    }

    const saved = writeSessionDraft(key, { content: value });
    setDraftStatus((previous) => ({
      ...previous,
      [assignmentId]: saved ? "saved" : "unavailable",
    }));
    if (saved) {
      setStoredDraftIds((previous) => ({ ...previous, [assignmentId]: true }));
    }
  }
  const courseOptions =
    courses.data?.map((item) => ({ value: item.id, label: item.name })) ?? [];
  return (
    <RoleBoundary allow={["student"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Pembelajaran · Tugas"
          title="Tugas"
          description="Lihat instruksi, deadline, status pengumpulan, feedback, dan nilai tugas."
          icon={ClipboardList}
        />
        <FilterBar
          search={
            <FilterSearch
              label="Cari tugas"
              placeholder="Cari judul atau instruksi tugas…"
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                setPage(1);
                setActiveId("");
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
                  setActiveId("");
                }}
                placeholder="Semua course"
                options={[
                  { value: "all", label: "Semua course" },
                  ...courseOptions,
                ]}
              />
            </label>,
            <label className="field-label" key="status">
              Status tugas
              <RadixSelectField
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                  setActiveId("");
                }}
                placeholder="Semua status"
                options={[
                  { value: "all", label: "Semua status" },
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
        {assignments.isLoading ? (
          <AssignmentCardsSkeleton label="Memuat daftar tugas" rows={3} />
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
        {assignments.data?.data.map((assignment) => {
          const submission = assignment.submission;
          const deadlinePassed = new Date(assignment.due_at).getTime() <= now;
          const assignmentClosed = assignment.status !== "published";
          const overdue = !submission && deadlinePassed;
          const canSubmit =
            !deadlinePassed &&
            !assignmentClosed &&
            (!submission || submission.status === "returned");
          const showForm = activeId === assignment.id && canSubmit;
          const attachmentHref = safeExternalHttpUrl(
            submission?.attachment_url,
          );
          const label = assignment.submission
            ? submissionLabel[assignment.submission.status]
            : overdue
              ? "Terlambat"
              : assignmentClosed
                ? "Ditutup"
                : "Belum dikumpulkan";
          const tone = assignment.submission
            ? assignment.submission.status === "graded"
              ? "success"
              : "warning"
            : overdue
              ? "danger"
              : assignmentClosed
                ? "neutral"
              : "warning";
          return (
            <article className="assignment-card" key={assignment.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <StatusBadge tone={tone}>{label}</StatusBadge>
                  <h2 className="mt-3 text-lg font-semibold">
                    {assignment.title}
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    {assignment.course_name ??
                      courses.data?.find((c) => c.id === assignment.course_id)
                        ?.name}
                  </p>
                </div>
                <span className="text-sm font-semibold">
                  {assignment.max_score} poin
                </span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-7">
                {assignment.instructions}
              </p>
              <p className="mt-3 text-xs text-muted">
                Batas pengumpulan{" "}
                {formatWibDateTime(assignment.due_at)}
              </p>
              {submission ? (
                <div className="mt-5 border-t border-border pt-4 text-sm">
                  <p>
                    <strong>Jawaban:</strong> {submission.content}
                  </p>
                  {submission.attachment_url && attachmentHref ? (
                    <p className="mt-2">
                      <strong>Lampiran:</strong>{" "}
                      <a
                        className="text-primary underline underline-offset-4"
                        href={attachmentHref}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Buka lampiran tugas
                      </a>
                    </p>
                  ) : submission.attachment_url ? (
                    <p className="mt-2 text-muted" role="status">
                      Tautan lampiran tidak valid dan tidak dapat dibuka.
                    </p>
                  ) : null}
                  {submission.score !== null ? (
                    <p className="mt-2">
                      <strong>Nilai:</strong> {submission.score} /{" "}
                      {assignment.max_score}
                    </p>
                  ) : null}
                  {assignment.rubric?.length && submission.rubric_scores?.length ? (
                    <div className="mt-4 rounded-xl border border-border bg-primary-soft p-4">
                      <h3 className="font-semibold">Rincian rubrik</h3>
                      <ul className="mt-3 space-y-3">{assignment.rubric.map((criterion) => {
                        const scored = submission.rubric_scores?.find((item) => item.criterion_id === criterion.id);
                        return <li className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm" key={criterion.id}><span><strong>{criterion.title}</strong>{scored?.feedback ? <span className="mt-1 block text-muted">{scored.feedback}</span> : null}</span><span className="font-semibold">{scored?.score ?? 0} / {criterion.max_score}</span></li>;
                      })}</ul>
                    </div>
                  ) : null}
                  {submission.feedback ? (
                    <p className="mt-2">
                      <strong>Feedback:</strong>{" "}
                      {submission.feedback}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {showForm ? (
                <form
                  className="mt-5 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit.mutate(
                      { id: assignment.id, input: draft },
                      {
                        onSuccess: () => {
                          notifySuccess(`Jawaban untuk tugas “${assignment.title}” berhasil dikirim.`);
                          removeSessionDraft(
                            sessionDraftKey(
                              "assignment",
                              user?.id,
                              assignment.course_id,
                              assignment.id,
                            ),
                          );
                          setActiveId("");
                          setStoredDraftIds((previous) => {
                            const next = { ...previous };
                            delete next[assignment.id];
                            return next;
                          });
                          setDraftStatus((previous) => {
                            const next = { ...previous };
                            delete next[assignment.id];
                            return next;
                          });
                          setDrafts((previous) => {
                            const next = { ...previous };
                            delete next[assignment.id];
                            return next;
                          });
                        },
                        onError: (error) => notifyError(getApiErrorMessage(error, `Jawaban untuk tugas “${assignment.title}” belum dapat dikirim. Periksa isi jawaban dan lampiran sebelum mencoba lagi.`)),
                      },
                    );
                  }}
                >
                  <label className="field-label">
                    {submission ? "Revisi jawaban" : "Jawaban"}
                    <textarea
                      className="field-input min-h-32"
                      value={draft.content}
                      onChange={(e) =>
                        updateAnswerDraft(assignment.id, "content", e.target.value)
                      }
                      placeholder="Tulis jawaban Anda berdasarkan instruksi tugas…"
                      required
                    />
                  </label>
                  <label className="field-label">
                    Tautan lampiran (opsional)
                    <input
                      className="field-input"
                      type="url"
                      value={draft.attachment_url}
                      onChange={(e) =>
                        updateAnswerDraft(
                          assignment.id,
                          "attachment_url",
                          e.target.value,
                        )
                      }
                      placeholder="Tempel tautan lampiran yang dapat dibuka guru"
                    />
                  </label>
                  <div className="record-actions">
                    <Button
                      type="submit"
                      disabled={submit.isPending || deadlinePassed}
                    >
                      {submit.isPending
                        ? "Mengumpulkan…"
                        : submission
                          ? "Kirim ulang tugas"
                          : "Kumpulkan tugas"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={submit.isPending}
                      onClick={() => setActiveId("")}
                    >
                      Tutup jawaban
                    </Button>
                  </div>
                  {draftStatus[assignment.id] === "unavailable" ? (
                    <p className="text-xs leading-5 text-danger" role="status">
                      Browser tidak dapat menyimpan draft sementara. Jangan muat
                      ulang atau tutup tab sebelum jawaban dikumpulkan.
                    </p>
                  ) : draftStatus[assignment.id] ? (
                    <p className="text-xs leading-5 text-muted" role="status">
                      {draftStatus[assignment.id] === "restored"
        ? "Draft jawaban dipulihkan dari sesi tab ini."
        : "Draft jawaban tersimpan sementara di sesi tab ini."} Draft dihapus setelah dikirim, saat logout, atau setelah tujuh hari. Tautan lampiran tidak ikut disimpan.
                    </p>
                  ) : null}
                  <AsyncFeedback
                    error={submit.error}
                    isError={submit.isError}
                    isSuccess={false}
                    errorMessage="Tugas belum dapat dikumpulkan. Periksa jawaban dan coba lagi."
                    successMessage=""
                  />
                </form>
              ) : !submission ? (
                <Button
                  className="mt-5"
                  onClick={() => {
                    submit.reset();
                    openAnswer(assignment);
                  }}
                  disabled={overdue || assignmentClosed}
                >
                  {overdue
                    ? "Deadline terlewati"
                    : assignmentClosed
                      ? "Tugas ditutup"
                      : "Tulis jawaban"}
                </Button>
              ) : submission.status === "returned" &&
                !deadlinePassed &&
                !assignmentClosed ? (
                <Button
                  className="mt-5"
                  onClick={() => {
                    submit.reset();
                    openAnswer(assignment);
                  }}
                >
                  Perbaiki dan kumpulkan ulang
                </Button>
              ) : submission.status === "returned" ? (
                <p className="mt-4 text-sm text-muted" role="status">
                  {deadlinePassed
                    ? "Batas pengumpulan sudah terlewati. Hubungi guru untuk arahan selanjutnya."
                    : "Tugas sudah ditutup. Hubungi guru untuk arahan selanjutnya."}
                </p>
              ) : null}
              {storedDraftIds[assignment.id] && !canSubmit ? (
                <p className="mt-4 text-sm text-muted" role="status">
                  Draft jawaban masih tersimpan sementara di sesi tab ini, tetapi
                  {deadlinePassed
                    ? " batas pengumpulan sudah terlewati"
                    : " tugas sudah ditutup"}
                  , jadi tidak dapat dikirim. Hubungi guru untuk arahan selanjutnya.
                </p>
              ) : null}
            </article>
          );
        })}
        {assignments.data ? (
          <Pagination
            page={page}
            totalPages={assignments.data.meta.total_pages}
            totalItems={assignments.data.meta.total}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(value) => {
              setPageSize(value);
              setPage(1);
            }}
          />
        ) : null}
      </div>
    </RoleBoundary>
  );
}
