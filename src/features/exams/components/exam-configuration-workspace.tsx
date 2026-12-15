"use client";

import { useState } from "react";
import { Plus, Settings2 } from "lucide-react";
import { MetricGrid } from "@/components/metric-grid";
import { AsyncFeedback } from "@/components/async-feedback";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import { Button } from "@/components/ui/button";
import { BackAction } from "@/components/ui/back-action";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { useCourseMembers } from "@/features/academics";
import { useConfigureExam, useExam } from "@/features/exams/use-exams";
import { QuestionCreateDialog, QuestionWorkbookPanel, useQuestions } from "@/features/questions";
import type { Question } from "@/types/lms";
import { usePageBreadcrumbTitle } from "@/components/app-shell";
import { useToast } from "@/providers/toast-provider";
import { getApiErrorMessage } from "@/lib/api-error";
import { WorkbookActionButtons } from "@/components/ui/workbook-import";
import { downloadQuestionWorkbookTemplate } from "@/services/questions.service";
import {
  ExamConfigurationSkeleton,
  MemberListSkeleton,
  QuestionSelectionSkeleton,
} from "@/components/ui/skeleton-patterns";

export function ExamConfigurationWorkspace({ examId }: { examId: string }) {
  const { success: notifySuccess, error: notifyError } = useToast();
  const exam = useExam(examId);
  usePageBreadcrumbTitle(exam.data?.title);
  const configuration = useConfigureExam(examId);
  const [questionSearch, setQuestionSearch] = useState("");
  const [questionPage, setQuestionPage] = useState(1);
  const [questionPageSize, setQuestionPageSize] = useState(25);
  const [questionCreateOpen, setQuestionCreateOpen] = useState(false);
  const [questionWorkbookOpen, setQuestionWorkbookOpen] = useState(false);
  const [questionTemplatePending, setQuestionTemplatePending] = useState(false);
  const [createdQuestion, setCreatedQuestion] = useState<Question | null>(null);
  const [questionAttachFailed, setQuestionAttachFailed] = useState(false);
  const [participantSearch, setParticipantSearch] = useState("");
  const [participantPage, setParticipantPage] = useState(1);
  const [participantPageSize, setParticipantPageSize] = useState(25);
  const questions = useQuestions(exam.data?.course_id ?? "", {
    search: questionSearch,
    status: "active",
    page: questionPage,
    per_page: questionPageSize,
  }, Boolean(exam.data?.course_id));
  const members = useCourseMembers(exam.data?.course_id ?? "");

  const [questionChanges, setQuestionChanges] = useState<Record<
    string,
    number
  > | null>(null);
  const [participantChanges, setParticipantChanges] = useState<string[] | null>(
    null,
  );

  const questionSelection =
    questionChanges ??
    Object.fromEntries(
      (exam.data?.questions ?? []).map((item) => [
        item.source_question_id,
        item.points,
      ]),
    );
  const participantSelection =
    participantChanges ?? exam.data?.participant_ids ?? [];
  const matchingStudents = (members.data?.students ?? []).filter((student) =>
    `${student.full_name} ${student.identifier}`
      .toLocaleLowerCase()
      .includes(participantSearch.toLocaleLowerCase()),
  );
  const students = matchingStudents.slice(
    (participantPage - 1) * participantPageSize,
    participantPage * participantPageSize,
  );
  const listedQuestions = questions.data?.data ?? [];
  const displayedQuestions =
    createdQuestion &&
    createdQuestion.course_id === exam.data?.course_id &&
    questionSearch.trim() === "" &&
    !listedQuestions.some((question) => question.id === createdQuestion.id)
      ? [createdQuestion, ...listedQuestions]
      : listedQuestions;

  function addCreatedQuestion(question: Question) {
    const next = {
      ...questionSelection,
      [question.id]: question.default_points,
    };
    setQuestionChanges(next);
    setCreatedQuestion(question);
    setQuestionSearch("");
    setQuestionPage(1);
    setQuestionCreateOpen(false);
    setQuestionAttachFailed(false);
    configuration.questions.mutate(
      Object.entries(next).map(([question_id, points]) => ({
        question_id,
        points,
      })),
      {
        onSuccess: () => {
          setQuestionAttachFailed(false);
          notifySuccess(`Soal berhasil ditambahkan ke susunan ujian ${exam.data?.title ?? "ini"}.`);
        },
        onError: (error) => {
          setQuestionAttachFailed(true);
          notifyError(getApiErrorMessage(error, `Soal baru belum dapat ditambahkan ke ujian ${exam.data?.title ?? "ini"}. Soal tetap tersedia di daftar agar bisa dipilih lagi.`));
        },
      },
    );
  }

  if (exam.isLoading) return <ExamConfigurationSkeleton />;
  if (exam.isError || !exam.data) {
    return (
      <ErrorState
        label="Konfigurasi ujian belum dapat dimuat."
        onRetry={() => void exam.refetch()}
      />
    );
  }

  const editable = exam.data.status === "draft";
  async function downloadQuestionTemplate() {
    if (questionTemplatePending || !editable) return;
    setQuestionTemplatePending(true);
    try {
      await downloadQuestionWorkbookTemplate();
      notifySuccess("Template soal ujian berhasil diunduh.");
    } catch (error) {
      notifyError(getApiErrorMessage(error, "Template soal ujian belum dapat diunduh."));
    } finally {
      setQuestionTemplatePending(false);
    }
  }
  return (
    <RoleBoundary allow={["teacher", "curriculum"]}>
      <div className="space-y-8">
        <div className="space-y-4">
          <BackAction />
          <PageHeader
            eyebrow="Konfigurasi ujian"
            title={exam.data.title}
            description="Soal dan peserta hanya dapat diubah saat ujian masih draft dan belum memiliki attempt."
            icon={Settings2}
          />
        </div>

        <MetricGrid
          layout="strip"
          metrics={[
            {
              key: "selected_questions",
              label: "Soal dipilih",
              value: Object.keys(questionSelection).length,
            },
            {
              key: "selected_points",
              label: "Total poin terpilih",
              value: Object.values(questionSelection).reduce(
                (sum, points) => sum + points,
                0,
              ),
            },
            {
              key: "selected_participants",
              label: "Peserta dipilih",
              value: participantSelection.length,
            },
          ]}
        />
        {!editable ? (
          <div className="context-note">
            <p>
              Ujian telah dipublikasikan. Susunan soal dan peserta ditampilkan
              untuk ditinjau; perubahan hanya tersedia ketika ujian masih draft.
            </p>
          </div>
        ) : null}
        <div className="grid gap-6 xl:grid-cols-2">
          <section className="panel" aria-labelledby="exam-question-heading">
            <h2 id="exam-question-heading" className="section-title">
              1. Susunan soal
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={questionCreateOpen}
                aria-controls={questionCreateOpen ? "exam-question-create" : undefined}
                onClick={() => setQuestionCreateOpen(true)}
                disabled={!editable || configuration.questions.isPending}
              >
                <Plus size={17} aria-hidden="true" /> Buat soal untuk ujian
              </Button>
              <WorkbookActionButtons
                onTemplate={() => void downloadQuestionTemplate()}
                onImport={() => setQuestionWorkbookOpen(true)}
                templatePending={questionTemplatePending}
                templateDisabled={!editable || configuration.questions.isPending}
                importDisabled={!editable || configuration.questions.isPending}
                importButtonProps={{
                  "aria-haspopup": "dialog",
                  "aria-expanded": questionWorkbookOpen,
                  "aria-controls": questionWorkbookOpen ? "question-workbook-import" : undefined,
                }}
              />
            </div>
            <label className="field-label mt-4">
              Cari soal
              <input
                className="field-input"
                type="search"
                value={questionSearch}
                onChange={(event) => {
                  setQuestionSearch(event.target.value);
                  setQuestionPage(1);
                  setCreatedQuestion(null);
                }}
                placeholder="Cari kata dalam soal…"
              />
            </label>
            {questions.isLoading ? (
              <QuestionSelectionSkeleton />
            ) : null}
            {questions.isError ? (
              <ErrorState
                label="Soal course belum dapat dimuat."
                onRetry={() => void questions.refetch()}
              />
            ) : null}
            {!questions.isLoading &&
            !questions.isError &&
            questions.data &&
            displayedQuestions.length === 0 ? (
              <EmptyState
                title="Belum ada soal untuk ujian"
                description="Buat soal di sini atau impor workbook, lalu tambahkan ke susunan draft."
              />
            ) : null}
            <div className="mt-4 space-y-3">
              {displayedQuestions.map((question) => (
                <div
                  className="selection-item flex items-start gap-3 p-3"
                  key={question.id}
                >
                  <label className="flex min-w-0 flex-1 items-start gap-3">
                    <input
                      className="mt-1"
                      type="checkbox"
                      disabled={!editable || configuration.questions.isPending}
                      checked={question.id in questionSelection}
                      onChange={(event) => {
                        const next = { ...questionSelection };
                        if (event.target.checked)
                          next[question.id] = question.default_points;
                        else delete next[question.id];
                        setQuestionChanges(next);
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {question.stem}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        Poin default: {question.default_points}
                      </span>
                    </span>
                  </label>
                  {question.id in questionSelection ? (
                    <div className="w-20 shrink-0">
                      <input
                        aria-label={`Poin untuk soal: ${question.stem}`}
                        className="field-input"
                        type="number"
                        disabled={!editable || configuration.questions.isPending}
                        min={0.1}
                        step={0.1}
                        value={questionSelection[question.id]}
                        onChange={(event) =>
                          setQuestionChanges({
                            ...questionSelection,
                            [question.id]: Number(event.target.value),
                          })
                        }
                        placeholder={`Default ${question.default_points}`}
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            {questions.data ? (
              <Pagination
                page={questionPage}
                totalPages={questions.data.meta.total_pages}
                totalItems={questions.data.meta.total}
                pageSize={questionPageSize}
                onPageChange={setQuestionPage}
                onPageSizeChange={(value) => {
                  setQuestionPageSize(value);
                  setQuestionPage(1);
                }}
              />
            ) : null}
            <Button
              className="mt-5"
              onClick={() => {
                setQuestionAttachFailed(false);
        configuration.questions.mutate(
                  Object.entries(questionSelection).map(
                    ([question_id, points]) => ({ question_id, points }),
                  ),
          {
            onSuccess: () => notifySuccess(`Susunan soal ujian ${exam.data?.title ?? "ini"} berhasil disimpan.`),
            onError: (error) => notifyError(getApiErrorMessage(error, `Susunan soal untuk ujian ${exam.data?.title ?? "ini"} belum dapat disimpan. Periksa pilihan soal dan poinnya.`)),
          },
                );
              }}
              disabled={
                !editable ||
                configuration.questions.isPending ||
                Object.keys(questionSelection).length === 0
              }
            >
              {configuration.questions.isPending
                ? "Menyimpan…"
                : "Simpan susunan soal"}
            </Button>
            <AsyncFeedback
              error={configuration.questions.error}
              isError={configuration.questions.isError}
              isSuccess={configuration.questions.isSuccess}
              errorMessage={
                questionAttachFailed
                  ? "Soal berhasil dibuat, tetapi belum dapat ditambahkan ke susunan ujian. Klik Simpan susunan soal untuk mencoba lagi."
                  : "Susunan soal belum dapat disimpan."
              }
              successMessage="Susunan soal berhasil disimpan."
            />
          </section>

          <section className="panel" aria-labelledby="exam-participant-heading">
            <h2 id="exam-participant-heading" className="section-title">
              2. Peserta ujian
            </h2>
            <label className="field-label mt-4">
              Cari siswa
              <input
                className="field-input"
                type="search"
                value={participantSearch}
                onChange={(event) => {
                  setParticipantSearch(event.target.value);
                  setParticipantPage(1);
                }}
                placeholder="Cari nama atau identitas siswa…"
              />
            </label>
            {members.isLoading ? (
              <MemberListSkeleton label="Memuat peserta course" rows={5} />
            ) : null}
            {members.isError ? (
              <ErrorState
                label="Peserta course belum dapat dimuat."
                onRetry={() => void members.refetch()}
              />
            ) : null}
            {!members.isLoading && !members.isError && students.length === 0 ? (
              <EmptyState
                title="Belum ada siswa di course"
                description="Tambahkan siswa ke course sebelum menentukan peserta ujian."
              />
            ) : null}
            <div className="mt-4 max-h-96 space-y-2 overflow-y-auto">
              {students.map((student) => (
                <label
                  className="selection-item flex items-center gap-3 p-3 text-sm"
                  key={student.id}
                >
                  <input
                    type="checkbox"
                    disabled={!editable || configuration.participants.isPending}
                    checked={participantSelection.includes(student.id)}
                    onChange={(event) =>
                      setParticipantChanges(
                        event.target.checked
                          ? [...participantSelection, student.id]
                          : participantSelection.filter(
                              (id) => id !== student.id,
                            ),
                      )
                    }
                  />
                  <span>
                    <span className="block font-semibold">
                      {student.full_name}
                    </span>
                    <span className="text-xs text-muted">
                      {student.identifier}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <Pagination
              page={participantPage}
              totalPages={Math.max(1, Math.ceil(matchingStudents.length / participantPageSize))}
              totalItems={matchingStudents.length}
              pageSize={participantPageSize}
              onPageChange={setParticipantPage}
              onPageSizeChange={(value) => {
                setParticipantPageSize(value);
                setParticipantPage(1);
              }}
            />
            <Button
              className="mt-5"
              onClick={() =>
                configuration.participants.mutate(participantSelection, {
                  onSuccess: () => notifySuccess(`Peserta ujian ${exam.data?.title ?? "ini"} berhasil diperbarui.`),
                  onError: (error) => notifyError(getApiErrorMessage(error, `Daftar peserta ujian ${exam.data.title} belum dapat disimpan. Pastikan siswa yang dipilih masih terdaftar di course.`)),
                })
              }
              disabled={
                !editable ||
                configuration.participants.isPending ||
                members.isLoading ||
                members.isError ||
                participantSelection.length === 0
              }
            >
              {configuration.participants.isPending
                ? "Menyimpan…"
                : "Simpan peserta"}
            </Button>
            <AsyncFeedback
              error={configuration.participants.error}
              isError={configuration.participants.isError}
              isSuccess={configuration.participants.isSuccess}
              errorMessage="Daftar peserta belum dapat disimpan."
              successMessage="Daftar peserta berhasil disimpan."
            />
          </section>
        </div>
        {questionCreateOpen ? (
          <QuestionCreateDialog
            courseId={exam.data.course_id}
            courseName={exam.data.course_name ?? "course ini"}
            onClose={() => setQuestionCreateOpen(false)}
            onCreated={addCreatedQuestion}
          />
        ) : null}
        {questionWorkbookOpen ? (
          <QuestionWorkbookPanel
            courses={[{ value: exam.data.course_id, label: exam.data.course_name ?? "Course ujian" }]}
            fixedCourse={{ value: exam.data.course_id, label: exam.data.course_name ?? "Course ujian" }}
            loadingCourses={false}
            courseError={false}
            onRetryCourses={() => undefined}
            onImported={() => {
              setCreatedQuestion(null);
              setQuestionSearch("");
              setQuestionPage(1);
            }}
            onClose={() => setQuestionWorkbookOpen(false)}
          />
        ) : null}
      </div>
    </RoleBoundary>
  );
}
