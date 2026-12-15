"use client";

import { useState, type FormEvent } from "react";
import { BookOpenCheck } from "lucide-react";
import { useToast } from "@/providers/toast-provider";
import { FormDialog } from "@/components/ui/form-dialog";
import { AsyncFeedback } from "@/components/async-feedback";
import { Button } from "@/components/ui/button";
import { useSaveQuestion } from "@/features/questions/use-questions";
import type { Question } from "@/types/lms";
import { getApiErrorMessage } from "@/lib/api-error";

const emptyOptions = () =>
  Array.from({ length: 4 }, (_, index) => ({
    content: "",
    is_correct: index === 0,
  }));

export function QuestionCreateDialog({
  courseId,
  courseName,
  onClose,
  onCreated,
}: {
  courseId: string;
  courseName: string;
  onClose: () => void;
  onCreated: (question: Question) => void;
}) {
  const { success: notifySuccess, error: notifyError } = useToast();
  const save = useSaveQuestion();
  const [stem, setStem] = useState("");
  const [explanation, setExplanation] = useState("");
  const [points, setPoints] = useState(1);
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [options, setOptions] = useState(emptyOptions);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        input: {
          course_id: courseId,
          type: "single_choice",
          stem,
          explanation,
          default_points: points,
          category,
          tags: tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          options,
        },
      },
      {
        onSuccess: (question) => {
          notifySuccess("Soal berhasil dibuat.");
          onCreated(question);
        },
        onError: (error) => notifyError(getApiErrorMessage(error, `Soal untuk ${courseName} belum dapat dibuat. Periksa pertanyaan, pilihan jawaban, kunci, dan skor.`)),
      },
    );
  }

  return (
    <FormDialog
      id="exam-question-create"
      icon={BookOpenCheck}
      eyebrow="Ujian · Penulisan soal"
      title="Buat soal untuk ujian"
      description={"Soal akan dibuat untuk " + courseName + " dan dapat langsung ditambahkan ke draft ujian ini."}
      onClose={onClose}
      dismissible={!save.isPending}
      footer={
        <>
          <Button
            variant="secondary"
            type="button"
            onClick={onClose}
            disabled={save.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form="exam-question-create-fields"
            disabled={save.isPending}
          >
            {save.isPending ? "Menyimpan…" : "Buat dan tambahkan ke draft"}
          </Button>
        </>
      }
    >
      <form
        id="exam-question-create-fields"
        className="space-y-4"
        onSubmit={submit}
      >
        <p className="rounded-md border border-border bg-card-soft px-3 py-2 text-sm">
          Course: <span className="font-semibold">{courseName}</span>
        </p>
        <label className="field-label">
          Pertanyaan
          <textarea
            className="field-input min-h-32"
            value={stem}
            onChange={(event) => setStem(event.target.value)}
            placeholder="Tulis pertanyaan untuk ujian…"
            maxLength={10000}
            required
          />
        </label>
        <label className="field-label">
          Pembahasan untuk latihan (opsional)
          <textarea
            className="field-input min-h-20"
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
            placeholder="Jelaskan alasan jawaban yang tepat."
            maxLength={5000}
          />
        </label>
        <label className="field-label max-w-40">
          Poin
          <input
            className="field-input"
            type="number"
            min={0.1}
            max={1000}
            step={0.1}
            value={points}
            onChange={(event) => setPoints(Number(event.target.value))}
            required
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field-label">
            Kategori
            <input
              className="field-input"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="Contoh: Aljabar"
              maxLength={80}
            />
          </label>
          <label className="field-label">
            Tag
            <input
              className="field-input"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="bab-1, dasar"
            />
          </label>
        </div>
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold">Pilihan jawaban</legend>
          {options.map((option, index) => (
            <div className="flex items-center gap-3" key={index}>
              <input
                type="radio"
                name="exam-question-correct"
                checked={option.is_correct}
                onChange={() =>
                  setOptions(
                    options.map((item, itemIndex) => ({
                      ...item,
                      is_correct: itemIndex === index,
                    })),
                  )
                }
                aria-label={"Jadikan pilihan " + (index + 1) + " sebagai jawaban benar"}
              />
              <input
                className="field-input"
                value={option.content}
                onChange={(event) =>
                  setOptions(
                    options.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, content: event.target.value }
                        : item,
                    ),
                  )
                }
                aria-label={"Isi pilihan " + (index + 1)}
                placeholder={"Tulis isi pilihan jawaban " + String.fromCharCode(65 + index)}
                required
              />
            </div>
          ))}
        </fieldset>
      </form>
      <AsyncFeedback
        error={save.error}
        isError={save.isError}
        isSuccess={false}
        errorMessage="Soal belum dapat dibuat. Pastikan tepat satu jawaban benar."
        successMessage=""
      />
    </FormDialog>
  );
}
