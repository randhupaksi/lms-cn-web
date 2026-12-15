"use client";
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookCheck,
  CheckCircle2,
  CircleHelp,
  Pencil,
  Plus,
  Send,
  FileSpreadsheet,
} from "lucide-react";
import { AsyncFeedback } from "@/components/async-feedback";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import { BackAction } from "@/components/ui/back-action";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { RadixSelectField } from "@/components/ui/radix-select";
import { FilterBar } from "@/components/ui/filter-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  courseSelectEmptyState,
  useAllCourses,
} from "@/features/academics";
import { useMaterials } from "@/features/materials";
import { useQuestions } from "@/features/questions";
import { PracticeWorkbookPanel } from "@/features/practice/components/practice-workbook-panel";
import {
  useCreatePracticeQuiz,
  useLoadPracticeQuiz,
  usePracticeQuizzes,
  usePublishPracticeQuiz,
  useStartPracticeAttempt,
  useSubmitPracticeAttempt,
  useUpdatePracticeQuiz,
} from "@/features/practice/use-practice";
import type {
  PracticeAttempt,
  PracticeQuestionInput,
  PracticeQuiz,
  PracticeQuizInput,
} from "@/services/practice.service";
import type { Question } from "@/types/lms";
import { useToast } from "@/providers/toast-provider";
import { useAuth } from "@/providers/auth-provider";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  readSessionDraft,
  removeSessionDraft,
  sessionDraftKey,
  writeSessionDraft,
} from "@/lib/session-drafts";

type DraftQuestion = {
  prompt: string;
  explanation: string;
  points: number;
  options: string[];
  correct: number;
  sourceQuestionId?: string;
};
const emptyQuestion = (): DraftQuestion => ({
  prompt: "",
  explanation: "",
  points: 1,
  options: ["", ""],
  correct: 0,
});
const emptyQuiz = {
  course_id: "",
  material_id: "",
  title: "",
  instructions: "",
  position: 1,
  max_attempts: 3,
};
function hasQuestionDraftContent(question: DraftQuestion) {
  return Boolean(
    question.prompt.trim() ||
      question.explanation.trim() ||
      question.options.some((option) => option.trim()) ||
      question.points !== 1,
  );
}
type PracticeAnswersDraft = Record<string, string>;

function readPracticeAnswers(key: string): PracticeAnswersDraft | null {
  const value = readSessionDraft<unknown>(key);
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] =>
      typeof entry[1] === "string",
    ),
  );
}

function practiceAnswerDraftKey(
  userId: string | undefined,
  quiz: Pick<PracticeQuiz, "course_id" | "id">,
  attemptId: string,
) {
  return sessionDraftKey(
    "practice",
    userId,
    quiz.course_id,
    quiz.id,
    attemptId,
  );
}

export function PracticeWorkspace({ mode }: { mode: "teacher" | "student" }) {
  const { user } = useAuth();
  return (
    <PracticeWorkspaceContent
      key={`${mode}:${user?.id ?? "signed-out"}`}
      mode={mode}
    />
  );
}

function PracticeWorkspaceContent({ mode }: { mode: "teacher" | "student" }) {
  const teacher = mode === "teacher";
  const { success, error: notifyError } = useToast();
  const { user } = useAuth();
  const courses = useAllCourses();
  const [courseFilter, setCourseFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [quizForm, setQuizForm] = useState(emptyQuiz);
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<DraftQuestion[]>([
    emptyQuestion(),
  ]);
  const [bankQuestionPickerOpen, setBankQuestionPickerOpen] = useState(false);
  const [bankQuestionSearch, setBankQuestionSearch] = useState("");
  const [selectedQuiz, setSelectedQuiz] = useState<PracticeQuiz>();
  const [attempt, setAttempt] = useState<PracticeAttempt>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [practiceDraftMessage, setPracticeDraftMessage] = useState("");
  const [formError, setFormError] = useState("");
  const quizzes = usePracticeQuizzes(
    courseFilter === "all" ? undefined : courseFilter,
  );
  const materials = useMaterials(
    quizForm.course_id || undefined,
    { per_page: 100 },
    Boolean(quizForm.course_id),
  );
  const bankQuestions = useQuestions(
    quizForm.course_id || undefined,
    { search: bankQuestionSearch, status: "active", page: 1, per_page: 100 },
    teacher && Boolean(quizForm.course_id) && bankQuestionPickerOpen,
  );
  const create = useCreatePracticeQuiz();
  const loadQuiz = useLoadPracticeQuiz();
  const update = useUpdatePracticeQuiz();
  const publish = usePublishPracticeQuiz();
  const start = useStartPracticeAttempt();
  const submit = useSubmitPracticeAttempt();
  const courseOptions = useMemo(
    () =>
      courses.data?.map((course) => ({
        value: course.id,
        label: course.name,
      })) ?? [],
    [courses.data],
  );
  const materialOptions = useMemo(
    () => [
      { value: "__none__", label: "Tidak terkait materi" },
      ...(materials.data?.data
        .filter((material) => material.status !== "archived")
        .map((material) => ({ value: material.id, label: material.title })) ??
        []),
    ],
    [materials.data],
  );

  function saveQuiz(event: FormEvent) {
    event.preventDefault();
    setFormError("");
    const payloadQuestions: PracticeQuestionInput[] = questions.map(
      (question) => {
        const choices = question.options
          .map((content, index) => ({
            content: content.trim(),
            is_correct: index === question.correct,
          }))
          .filter((option) => option.content);
        return {
          prompt: question.prompt.trim(),
          explanation: question.explanation.trim(),
          points: question.points,
          options: choices,
        };
      },
    );
    if (
      !quizForm.course_id ||
      !quizForm.title.trim() ||
      payloadQuestions.some(
        (question) =>
          !question.prompt ||
          question.options.length < 2 ||
          question.options.filter((option) => option.is_correct).length !== 1,
      )
    ) {
      setFormError(
        "Lengkapi judul, course, pertanyaan, sedikitnya dua pilihan, dan tandai satu jawaban benar untuk setiap soal.",
      );
      return;
    }
    const input = {
      ...quizForm,
      material_id: quizForm.material_id || null,
      questions: payloadQuestions,
    };
    const savedMessage = editingQuizId
      ? "Draft kuis berhasil diperbarui."
      : "Kuis latihan tersimpan sebagai draft.";
    const finishSave = () => {
      setFormOpen(false);
      setEditingQuizId(null);
      setQuizForm(emptyQuiz);
      setQuestions([emptyQuestion()]);
      success(savedMessage);
    };
    if (editingQuizId)
      update.mutate({ id: editingQuizId, input }, {
        onSuccess: finishSave,
        onError: (error) => notifyError(getApiErrorMessage(error, `Draft kuis ${quizForm.title.trim()} belum dapat diperbarui. Periksa course, materi, soal, pilihan jawaban, kunci, dan total poin.`)),
      });
    else create.mutate(input, {
      onSuccess: finishSave,
      onError: (error) => notifyError(getApiErrorMessage(error, `Kuis ${quizForm.title.trim()} belum dapat dibuat. Periksa course, materi, soal, pilihan jawaban, kunci, dan total poin.`)),
    });
  }
  async function appendWorkbookQuestions(importedQuestions: PracticeQuestionInput[]) {
    setFormError("");
    if (!quizForm.course_id || !quizForm.title.trim()) {
      const message = "Pilih Course dan isi judul kuis sebelum menambahkan soal dari Excel.";
      setFormError(message);
      throw new Error(message);
    }
    const currentDraftQuestions = questions.filter(hasQuestionDraftContent);
    const currentInputs: PracticeQuestionInput[] = currentDraftQuestions.map((question) => ({
      prompt: question.prompt.trim(),
      explanation: question.explanation.trim(),
      points: question.points,
      options: question.options
        .map((content, index) => ({
          content: content.trim(),
          is_correct: index === question.correct,
        }))
        .filter((option) => option.content),
    }));
    const combinedQuestions = [...currentInputs, ...importedQuestions];
    if (combinedQuestions.length > 50) {
      const message = "Kuis maksimal berisi 50 soal. Hapus atau kurangi soal sebelum menambahkan workbook ini.";
      setFormError(message);
      throw new Error(message);
    }
    if (combinedQuestions.reduce((total, question) => total + question.points, 0) > 10000) {
      const message = "Total poin kuis tidak boleh melebihi 10.000.";
      setFormError(message);
      throw new Error(message);
    }
    const input: PracticeQuizInput = {
      ...quizForm,
      material_id: quizForm.material_id || null,
      questions: combinedQuestions,
    };
    if (editingQuizId) {
      await update.mutateAsync({ id: editingQuizId, input });
    } else {
      const created = await create.mutateAsync(input);
      setEditingQuizId(created.id);
    }
    const appendedDrafts: DraftQuestion[] = importedQuestions.map((question) => ({
      prompt: question.prompt,
      explanation: question.explanation,
      points: question.points,
      options: question.options.map((option) => option.content),
      correct: Math.max(0, question.options.findIndex((option) => option.is_correct)),
    }));
    setQuestions([...currentDraftQuestions, ...appendedDrafts]);
    success(importedQuestions.length + " soal valid ditambahkan ke draft Kuis Latihan.");
  }
  function editDraft(id: string) {
    loadQuiz.mutate(id, {
      onSuccess: (quiz) => {
        setEditingQuizId(quiz.id);
        setQuizForm({
          course_id: quiz.course_id,
          material_id: quiz.material_id ?? "",
          title: quiz.title,
          instructions: quiz.instructions,
          position: quiz.position,
          max_attempts: quiz.max_attempts,
        });
        setQuestions(
          (quiz.questions ?? []).map((question) => ({
            prompt: question.prompt,
            explanation: question.explanation ?? "",
            points: question.points,
            options: question.options.map((option) => option.content),
            correct: Math.max(
              0,
              question.options.findIndex(
                (option) => option.is_correct === true,
              ),
            ),
          })),
        );
        setFormError("");
        setFormOpen(true);
      },
      onError: (error) => {
        const message = getApiErrorMessage(error, "Draft kuis belum dapat dibuka. Coba muat ulang daftar kuis.");
        setFormError(message);
        notifyError(message);
      },
    });
  }
  function openNewQuiz() {
    setEditingQuizId(null);
    setQuizForm(emptyQuiz);
    setQuestions([emptyQuestion()]);
    setBankQuestionPickerOpen(false);
    setBankQuestionSearch("");
    setFormError("");
    setFormOpen(true);
  }
  function addBankQuestion(question: Question) {
    if (questions.length >= 50) {
      setFormError("Kuis maksimal berisi 50 soal.");
      return;
    }
    if (questions.some((item) => item.sourceQuestionId === question.id)) {
      setFormError("Soal ini sudah ditambahkan ke draft kuis.");
      return;
    }
    const correct = question.options.findIndex((option) => option.is_correct);
    if (question.options.length < 2 || question.options.length > 6 || correct < 0) {
      setFormError("Soal ini belum sesuai format latihan. Latihan mendukung 2–6 opsi dan satu kunci.");
      return;
    }
    setFormError("");
    setQuestions((current) => {
      const withoutStarter =
        current.length === 1 &&
        !current[0].prompt.trim() &&
        current[0].options.every((option) => !option.trim())
          ? []
          : current;
      return [
        ...withoutStarter,
        {
          prompt: question.stem,
          explanation: question.explanation ?? "",
          points: question.default_points,
          options: question.options.map((option) => option.content),
          correct,
          sourceQuestionId: question.id,
        },
      ];
    });
  }
  function begin(quiz: PracticeQuiz) {
    setSelectedQuiz(quiz);
    setAttempt(undefined);
    setAnswers({});
    setPracticeDraftMessage("");
    start.mutate(quiz.id, {
      onSuccess: (result) => {
        success(`Latihan “${quiz.title}” berhasil dimulai.`);
        const answerKey = practiceAnswerDraftKey(user?.id, quiz, result.id);
        if (result.status === "submitted") {
          removeSessionDraft(answerKey);
          setAttempt(result);
          return;
        }

        const saved = readPracticeAnswers(answerKey);
        const optionsByQuestion = new Map(
          result.questions.map((question) => [
            question.id,
            new Set(question.options.map((option) => option.id)),
          ]),
        );
        const restored = Object.fromEntries(
          Object.entries(saved ?? {}).filter(
            ([questionId, optionId]) =>
              optionsByQuestion.get(questionId)?.has(optionId),
          ),
        );
        const answersSaved = writeSessionDraft(answerKey, restored);
        setAnswers(restored);
        setPracticeDraftMessage(
          Object.keys(restored).length
            ? "Jawaban yang tersimpan dipulihkan."
            : answersSaved
              ? "Percobaan tersimpan di sesi tab ini. Jawaban akan disimpan saat dipilih."
              : "Browser tidak dapat menyimpan jawaban sementara. Jangan muat ulang halaman sebelum mengirim.",
        );
        setAttempt(result);
      },
      onError: (error) => notifyError(getApiErrorMessage(error, `Latihan “${quiz.title}” belum dapat dimulai. Periksa jumlah percobaan yang tersisa dan status kuis.`)),
    });
  }

  function chooseAnswer(questionId: string, optionId: string) {
    const next = { ...answers, [questionId]: optionId };
    setAnswers(next);
    if (!selectedQuiz || !attempt || !user?.id) return;

    const answerSaved = writeSessionDraft(
      practiceAnswerDraftKey(user.id, selectedQuiz, attempt.id),
      next,
    );
    setPracticeDraftMessage(
      answerSaved
        ? "Jawaban tersimpan sementara di sesi tab ini dan dihapus setelah dikirim, logout, atau tujuh hari."
        : "Browser tidak dapat menyimpan jawaban sementara. Jangan muat ulang halaman sebelum mengirim.",
    );
  }

  function sendAnswers(event: FormEvent) {
    event.preventDefault();
    if (!attempt) return;
    submit.mutate(
      {
        id: attempt.id,
        answers: Object.entries(answers).map(
          ([question_id, selected_option_id]) => ({
            question_id,
            selected_option_id,
          }),
        ),
      },
      {
        onSuccess: (result) => {
          success(`Jawaban latihan “${selectedQuiz?.title ?? "ini"}” berhasil dikirim.`);
          if (selectedQuiz) {
            removeSessionDraft(
              practiceAnswerDraftKey(user?.id, selectedQuiz, attempt.id),
            );
          }
          setPracticeDraftMessage("");
          setAttempt(result);
        },
        onError: (error) => notifyError(getApiErrorMessage(error, `Jawaban latihan “${selectedQuiz?.title ?? "ini"}” belum dapat dikirim. Jawaban sementara tetap tersimpan; periksa status percobaan lalu coba lagi.`)),
      },
    );
  }

  return (
    <RoleBoundary allow={teacher ? ["teacher", "curriculum"] : ["student"]}>
      <div className="space-y-7">
        <PageHeader
          eyebrow={
            teacher
              ? "Pembelajaran · Latihan"
              : "Ruang belajar · Latihan mandiri"
          }
          title={teacher ? "Kuis latihan" : "Latihan pemahaman"}
          description={
            teacher
              ? "Buat kuis formatif untuk menguji pemahaman tanpa mengubah nilai ujian resmi."
              : "Kerjakan kuis course, lalu lihat nilai dan pembahasannya setelah jawaban dikirim."
          }
          icon={teacher ? CircleHelp : BookCheck}
          actions={
            teacher ? (
              <Button onClick={openNewQuiz}>
                <Plus size={17} aria-hidden="true" /> Buat kuis
              </Button>
            ) : (
              <Link className="button-secondary" href="/student/materials">
                Lanjutkan materi <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )
          }
        />
        {teacher && formOpen ? (
          <section
            className="panel practice-editor"
            aria-labelledby="practice-editor-title"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">
                  Latihan formatif · tidak masuk nilai ujian resmi
                </p>
                <h2 id="practice-editor-title" className="section-title">
                  {editingQuizId ? "Perbarui draft kuis" : "Susun kuis baru"}
                </h2>
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  setFormOpen(false);
                  setEditingQuizId(null);
                  setQuizForm(emptyQuiz);
                  setQuestions([emptyQuestion()]);
                }}
              >
                Tutup editor
              </Button>
            </div>
            <form className="space-y-5" onSubmit={saveQuiz}>
              <div className="form-grid">
                <label className="field-label">
                  Course
                  <RadixSelectField
                    value={quizForm.course_id}
                    onValueChange={(value) =>
                      setQuizForm((current) => ({
                        ...current,
                        course_id: value,
                        material_id: "",
                      }))
                    }
                    placeholder="Pilih course untuk kuis"
                    options={courseOptions}
                    disabled={
                      (courseOptions.length === 0 &&
                        (courses.isLoading || courses.isError)) ||
                      Boolean(editingQuizId)
                    }
                    emptyState={
                      courseOptions.length === 0 &&
                      (courses.isLoading || courses.isError)
                        ? null
                        : courseSelectEmptyState(user?.role, "kuis latihan")
                    }
                  />
                </label>
                <label className="field-label">
                  Judul kuis
                  <input
                    className="field-input"
                    value={quizForm.title}
                    onChange={(event) =>
                      setQuizForm({ ...quizForm, title: event.target.value })
                    }
                    placeholder="Contoh: Cek pemahaman sistem pencernaan"
                    maxLength={180}
                    required
                  />
                </label>
                <label className="field-label">
                  Materi terkait · opsional
                  <RadixSelectField
                    value={quizForm.material_id || "__none__"}
                    onValueChange={(value) =>
                      setQuizForm((current) => ({
                        ...current,
                        material_id: value === "__none__" ? "" : value,
                      }))
                    }
                    placeholder="Pilih materi terkait"
                    options={materialOptions}
                    disabled={!quizForm.course_id || materials.isLoading}
                  />
                </label>
                <label className="field-label md:col-span-2">
                  Petunjuk untuk siswa
                  <textarea
                    className="field-input min-h-20"
                    value={quizForm.instructions}
                    onChange={(event) =>
                      setQuizForm({
                        ...quizForm,
                        instructions: event.target.value,
                      })
                    }
                    placeholder="Berikan arahan singkat sebelum latihan dimulai…"
                    maxLength={2000}
                  />
                </label>
                <label className="field-label">
                  Kesempatan mengerjakan
                  <input
                    className="field-input"
                    type="number"
                    min={1}
                    max={99}
                    value={quizForm.max_attempts}
                    onChange={(event) =>
                      setQuizForm({
                        ...quizForm,
                        max_attempts: Number(event.target.value),
                      })
                    }
                  />
                </label>
              </div>
              <section className="space-y-3 rounded-md border border-border bg-card-soft p-4" aria-labelledby="practice-bank-question-heading">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 id="practice-bank-question-heading" className="font-semibold">Gunakan soal dari Bank Soal</h3>
                    <p className="mt-1 text-sm text-muted">Soal disalin ke draft latihan. Perubahan pada Bank Soal tidak mengubah salinan ini.</p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setBankQuestionPickerOpen((open) => !open)}
                    disabled={!quizForm.course_id}
                    aria-expanded={bankQuestionPickerOpen}
                    aria-controls="practice-bank-question-picker"
                  >
                    <FileSpreadsheet size={16} aria-hidden="true" />
                    {bankQuestionPickerOpen ? "Tutup daftar soal" : "Pilih dari Bank Soal"}
                  </Button>
                </div>
                {!quizForm.course_id ? <p className="text-sm text-muted">Pilih course sebelum memilih soal.</p> : null}
                {bankQuestionPickerOpen ? (
                  <div id="practice-bank-question-picker" className="space-y-3">
                    <label className="field-label">
                      Cari soal bank
                      <input
                        className="field-input"
                        type="search"
                        value={bankQuestionSearch}
                        onChange={(event) => setBankQuestionSearch(event.target.value)}
                        placeholder="Cari pertanyaan"
                      />
                    </label>
                    {bankQuestions.isLoading ? <p className="text-sm text-muted" role="status">Memuat soal Bank Soal.</p> : null}
                    {bankQuestions.isError ? <ErrorState label="Bank Soal course belum dapat dimuat." onRetry={() => void bankQuestions.refetch()} /> : null}
                    {!bankQuestions.isLoading && !bankQuestions.isError && bankQuestions.data?.data.length === 0 ? <EmptyState title="Tidak ada soal yang cocok" description="Coba kata pencarian lain atau tambahkan soal ke Bank Soal course ini." /> : null}
                    {bankQuestions.data?.data.length ? (
                      <ul className="max-h-64 space-y-2 overflow-y-auto" aria-label="Soal aktif dari Bank Soal">
                        {bankQuestions.data.data.map((question) => {
                          const added = questions.some((item) => item.sourceQuestionId === question.id);
                          return (
                            <li key={question.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-3">
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold">{question.stem}</p>
                                <p className="mt-1 text-xs text-muted">{question.options.length} opsi · {question.default_points} poin{question.explanation ? " · ada pembahasan" : ""}</p>
                              </div>
                              <Button type="button" variant="secondary" size="compact" onClick={() => addBankQuestion(question)} disabled={added || questions.length >= 50}>
                                {added ? "Ditambahkan" : "Tambahkan"}
                              </Button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
              </section>
              <PracticeWorkbookPanel
                key={quizForm.course_id || "no-course"}
                courseId={quizForm.course_id}
                questionCount={questions.filter(hasQuestionDraftContent).length}
                disabled={create.isPending || update.isPending}
                onConfirmImport={appendWorkbookQuestions}
              />
              {questions.map((question, qIndex) => (
                <fieldset className="practice-question-editor" key={qIndex}>
                  <legend>Soal {qIndex + 1}</legend>
                  <label className="field-label">
                    Pertanyaan
                    <textarea
                      className="field-input min-h-24"
                      value={question.prompt}
                      onChange={(event) =>
                        setQuestions((current) =>
                          current.map((item, index) =>
                            index === qIndex
                              ? { ...item, prompt: event.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Tuliskan pertanyaan yang menguji pemahaman siswa…"
                      maxLength={10000}
                      required
                    />
                  </label>
                  <div className="practice-option-editor">
                    {question.options.map((option, optionIndex) => (
                      <div className="practice-option-row" key={optionIndex}>
                        <label className="practice-correct-pick">
                          <input
                            type="radio"
                            name={`correct-${qIndex}`}
                            checked={question.correct === optionIndex}
                            onChange={() =>
                              setQuestions((current) =>
                                current.map((item, index) =>
                                  index === qIndex
                                    ? { ...item, correct: optionIndex }
                                    : item,
                                ),
                              )
                            }
                            aria-label={`Tandai pilihan ${optionIndex + 1} sebagai jawaban benar`}
                          />
                          <span>Kunci</span>
                        </label>
                        <input
                          className="field-input"
                          value={option}
                          onChange={(event) =>
                            setQuestions((current) =>
                              current.map((item, index) =>
                                index === qIndex
                                  ? {
                                      ...item,
                                      options: item.options.map((value, i) =>
                                        i === optionIndex
                                          ? event.target.value
                                          : value,
                                      ),
                                    }
                                  : item,
                              ),
                            )
                          }
                          placeholder={`Pilihan jawaban ${String.fromCharCode(65 + optionIndex)}`}
                          maxLength={2000}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <Button
                      variant="secondary"
                      type="button"
                      disabled={question.options.length >= 6}
                      onClick={() =>
                        setQuestions((current) =>
                          current.map((item, index) =>
                            index === qIndex
                              ? { ...item, options: [...item.options, ""] }
                              : item,
                          ),
                        )
                      }
                    >
                      Tambah pilihan
                    </Button>
                    <label className="field-label practice-points-field">
                      Poin soal
                      <input
                        className="field-input"
                        type="number"
                        min={0.01}
                        max={1000}
                        step={0.01}
                        value={question.points}
                        onChange={(event) =>
                          setQuestions((current) =>
                            current.map((item, index) =>
                              index === qIndex
                                ? {
                                    ...item,
                                    points: Number(event.target.value),
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </label>
                    <label className="field-label practice-explanation-field">
                      Pembahasan setelah dikirim
                      <input
                        className="field-input"
                        value={question.explanation}
                        onChange={(event) =>
                          setQuestions((current) =>
                            current.map((item, index) =>
                              index === qIndex
                                ? { ...item, explanation: event.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="Jelaskan alasan jawaban yang tepat…"
                        maxLength={5000}
                      />
                    </label>
                    {questions.length > 1 ? (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          setQuestions((current) =>
                            current.filter((_, index) => index !== qIndex),
                          )
                        }
                      >
                        Hapus soal
                      </Button>
                    ) : null}
                  </div>
                </fieldset>
              ))}
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  type="button"
                  disabled={questions.length >= 50}
                  onClick={() =>
                    setQuestions((current) => [...current, emptyQuestion()])
                  }
                >
                  <Plus size={16} aria-hidden="true" /> Tambah soal
                </Button>
                <Button
                  type="submit"
                  disabled={create.isPending || update.isPending}
                >
                  {create.isPending || update.isPending
                    ? "Menyimpan…"
                    : editingQuizId
                      ? "Simpan perubahan"
                      : "Simpan draft kuis"}
                </Button>
              </div>
              {formError ? (
                <p role="alert" className="text-sm text-danger">
                  {formError}
                </p>
              ) : null}
              <AsyncFeedback
                error={create.error}
                isError={create.isError}
                isSuccess={false}
                errorMessage="Kuis belum dapat disimpan. Periksa kembali data dan pilihan jawaban."
                successMessage=""
              />
              <AsyncFeedback
                error={update.error}
                isError={update.isError}
                isSuccess={false}
                errorMessage="Perubahan kuis belum dapat disimpan. Coba lagi."
                successMessage=""
              />
              <AsyncFeedback
                error={loadQuiz.error}
                isError={loadQuiz.isError}
                isSuccess={false}
                errorMessage="Draft kuis belum dapat dibuka."
                successMessage=""
              />
              <AsyncFeedback
                error={materials.error}
                isError={materials.isError}
                isSuccess={false}
                errorMessage="Daftar materi course belum dapat dimuat."
                successMessage=""
              />
            </form>
          </section>
        ) : null}
        <FilterBar>
          <label className="field-label">
            Course
            <RadixSelectField
              value={courseFilter}
              onValueChange={setCourseFilter}
              placeholder="Semua course"
              options={[
                { value: "all", label: "Semua course" },
                ...courseOptions,
              ]}
            />
          </label>
        </FilterBar>
        {courses.isError ? (
          <ErrorState
            label="Daftar course belum dapat dimuat."
            onRetry={() => void courses.refetch()}
          />
        ) : null}
        {quizzes.isError ? (
          <ErrorState
            label="Daftar kuis belum dapat dimuat."
            onRetry={() => void quizzes.refetch()}
          />
        ) : null}
        {quizzes.isLoading ? (
          <div className="record-list" aria-label="Memuat kuis latihan">
            <div className="record-row skeleton-cell-text" />
            <div className="record-row skeleton-cell-text" />
          </div>
        ) : null}
        {!quizzes.isLoading && quizzes.data?.data.length === 0 ? (
          <EmptyState
            title={
              teacher ? "Belum ada kuis latihan" : "Belum ada latihan tersedia"
            }
            description={
              teacher
                ? "Buat kuis formatif untuk menguatkan pemahaman siswa setelah mempelajari materi."
                : "Kuis yang dipublikasikan guru pada course Anda akan muncul di sini."
            }
          />
        ) : null}
        {quizzes.data?.data.length ? (
          <div className="record-list">
            {quizzes.data.data.map((quiz) => (
              <article className="record-row practice-quiz-card" key={quiz.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <span className="eyebrow">
                      {quiz.course_name ?? "Course"} · {quiz.question_count}{" "}
                      soal
                    </span>
                    <h2 className="mt-2 text-lg font-semibold">{quiz.title}</h2>
                    {quiz.instructions ? (
                      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
                        {quiz.instructions}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <StatusBadge
                        tone={
                          quiz.status === "published" ? "success" : "neutral"
                        }
                      >
                        {quiz.status === "published" ? "Tersedia" : "Draft"}
                      </StatusBadge>
                      {!teacher ? (
                        <span className="count-label">
                          Kesempatan {quiz.attempt_count ?? 0}/
                          {quiz.max_attempts}
                        </span>
                      ) : null}
                      {quiz.best_score !== undefined &&
                      quiz.best_score !== null ? (
                        <span className="count-label">
                          Nilai terbaik {quiz.best_score}/{quiz.max_score}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {teacher && quiz.status === "draft" ? (
                      <>
                        <Button
                          size="compact"
                          variant="secondary"
                          onClick={() => editDraft(quiz.id)}
                          disabled={loadQuiz.isPending}
                        >
                          {loadQuiz.isPending ? (
                            "Membuka…"
                          ) : (
                            <>
                              <Pencil size={15} aria-hidden="true" /> Ubah draft
                            </>
                          )}
                        </Button>
                        <Button
                          size="compact"
                          onClick={() => publish.mutate(quiz.id, {
                            onSuccess: () => success(`Kuis “${quiz.title}” berhasil dipublikasikan.`),
                            onError: (error) => notifyError(getApiErrorMessage(error, `Kuis “${quiz.title}” belum dapat dipublikasikan. Periksa course dan kelengkapan soal serta kunci jawabannya.`)),
                          })}
                          disabled={publish.isPending}
                        >
                          <Send size={15} aria-hidden="true" /> Publikasikan
                        </Button>
                      </>
                    ) : null}
                    {!teacher && quiz.status === "published" ? (
                      <Button
                        size="compact"
                        onClick={() => begin(quiz)}
                        disabled={
                          start.isPending ||
                          ((quiz.attempt_count ?? 0) >= quiz.max_attempts &&
                            !quiz.has_open_attempt)
                        }
                      >
                        {start.isPending
                          ? "Menyiapkan…"
                          : quiz.has_open_attempt
                            ? "Lanjutkan latihan"
                            : (quiz.attempt_count ?? 0) >= quiz.max_attempts
                              ? "Kesempatan habis"
                              : "Mulai latihan"}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}
        <AsyncFeedback
          error={publish.error}
          isError={publish.isError}
          isSuccess={publish.isSuccess}
          errorMessage="Kuis belum dapat dipublikasikan."
          successMessage="Kuis latihan tersedia untuk siswa."
        />
        {!teacher && selectedQuiz && attempt ? (
          <section
            className="panel practice-attempt-panel"
            aria-labelledby="practice-attempt-title"
          >
            <BackAction
              onBack={() => {
                setSelectedQuiz(undefined);
                setAttempt(undefined);
              }}
            />
            <div className="practice-attempt-heading">
              <span className="metric-icon">
                <BookCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">
                  Latihan mandiri · percobaan {attempt.attempt_number}
                </p>
                <h2 className="section-title" id="practice-attempt-title">
                  {selectedQuiz.title}
                </h2>
                <p className="section-description">
                  {attempt.status === "submitted"
                    ? `Nilai ${attempt.score ?? 0} dari ${attempt.max_score}`
                    : "Jawab setiap soal. Pembahasan akan terbuka setelah jawaban dikirim."}
                </p>
                {attempt.status === "in_progress" && practiceDraftMessage ? (
                  <p className="text-xs text-muted" role="status">
                    {practiceDraftMessage}
                  </p>
                ) : null}
              </div>
            </div>
            {attempt.status === "in_progress" ? (
              <form className="space-y-4" onSubmit={sendAnswers}>
                {attempt.questions.map((question, index) => (
                  <fieldset
                    className="practice-student-question"
                    key={question.id}
                  >
                    <legend>
                      <span className="eyebrow">
                        Soal {index + 1} · {question.points} poin
                      </span>
                      <span>{question.prompt}</span>
                    </legend>
                    <div className="practice-student-options">
                      {question.options.map((option) => (
                        <label
                          className="practice-student-option"
                          key={option.id}
                        >
                          <input
                            type="radio"
                            name={question.id}
                            checked={answers[question.id] === option.id}
                            onChange={() => chooseAnswer(question.id, option.id)}
                          />
                          <span>{option.content}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <Button type="submit" disabled={submit.isPending}>
                  {submit.isPending ? "Menghitung hasil…" : "Kirim jawaban"}
                  <Send size={16} aria-hidden="true" />
                </Button>
                <AsyncFeedback
                  error={submit.error}
                  isError={submit.isError}
                  isSuccess={false}
                  errorMessage="Jawaban belum dapat dikirim. Coba lagi."
                  successMessage=""
                />
              </form>
            ) : (
              <div className="practice-review-list">
                {attempt.questions.map((question, index) => {
                  const review = attempt.answers?.find(
                    (answer) => answer.question_id === question.id,
                  );
                  return (
                    <article className="practice-review-card" key={question.id}>
                      <div className="flex items-start gap-3">
                        <span
                          className={
                            review?.is_correct
                              ? "practice-answer-icon is-correct"
                              : "practice-answer-icon is-incorrect"
                          }
                        >
                          {review?.is_correct ? (
                            <CheckCircle2 size={18} />
                          ) : (
                            <CircleHelp size={18} />
                          )}
                        </span>
                        <div>
                          <p className="eyebrow">
                            Soal {index + 1} · {review?.points_earned ?? 0}/
                            {question.points} poin
                          </p>
                          <h3 className="mt-1 font-semibold">
                            {question.prompt}
                          </h3>
                          {review?.explanation ? (
                            <p className="mt-2 text-sm leading-6 text-muted">
                              {review.explanation}
                            </p>
                          ) : null}
                          <ul className="mt-3 space-y-1 text-sm">
                            {question.options.map((option) => (
                              <li
                                key={option.id}
                                className={
                                  option.id === review?.correct_option_id
                                    ? "font-semibold text-primary"
                                    : option.id === review?.selected_option_id
                                      ? "text-danger"
                                      : "text-muted"
                                }
                              >
                                {option.content}
                                {option.id === review?.correct_option_id
                                  ? " · Jawaban tepat"
                                  : option.id === review?.selected_option_id
                                    ? " · Jawaban Anda"
                                    : ""}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : null}
        {start.isError ? (
          <AsyncFeedback
            error={start.error}
            isError
            isSuccess={false}
            errorMessage="Kuis belum dapat dimulai. Periksa sisa kesempatan atau coba kembali."
            successMessage=""
          />
        ) : null}
      </div>
    </RoleBoundary>
  );
}
