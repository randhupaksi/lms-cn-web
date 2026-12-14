"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BellRing,
  CalendarClock,
  Megaphone,
  Pencil,
  Plus,
  Send,
} from "lucide-react";
import { AsyncFeedback } from "@/components/async-feedback";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import { Button } from "@/components/ui/button";
import { DateTimePickerField } from "@/components/ui/date-picker";
import { PageHeader } from "@/components/ui/page-header";
import { FilterBar } from "@/components/ui/filter-bar";
import { RadixSelectField } from "@/components/ui/radix-select";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  courseSelectEmptyState,
  useAllCourses,
} from "@/features/academics";
import {
  useAnnouncements,
  useCreateAnnouncement,
  usePublishAnnouncement,
  useUpdateAnnouncement,
} from "@/features/learning/use-learning";
import { formatWibDateTime, schoolDateTimeToISO } from "@/lib/date-time";
import { useToast } from "@/providers/toast-provider";
import { useAuth } from "@/providers/auth-provider";

function toWibInput(value: string | null) {
  if (!value) return "";
  const date = new Date(new Date(value).getTime() + 7 * 60 * 60 * 1000);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 16);
}

export function AnnouncementWorkspace({
  mode,
}: {
  mode: "teacher" | "student";
}) {
  const teacher = mode === "teacher";
  const { success } = useToast();
  const { user } = useAuth();
  const courses = useAllCourses();
  const [courseFilter, setCourseFilter] = useState("all");
  const [formCourseId, setFormCourseId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState<"normal" | "important">("normal");
  const [scheduledAt, setScheduledAt] = useState("");
  const [error, setError] = useState("");
  const announcements = useAnnouncements(
    courseFilter === "all" ? undefined : courseFilter,
  );
  const create = useCreateAnnouncement();
  const update = useUpdateAnnouncement();
  const publish = usePublishAnnouncement();
  const saving = create.isPending || update.isPending;
  const options = useMemo(
    () =>
      courses.data?.map((course) => ({
        value: course.id,
        label: course.name,
      })) ?? [],
    [courses.data],
  );

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setFormCourseId("");
    setTitle("");
    setBody("");
    setPriority("normal");
    setScheduledAt("");
    setError("");
  }

  function openNewForm() {
    resetForm();
    setShowForm(true);
  }

  function editDraft(
    item: NonNullable<typeof announcements.data>["data"][number],
  ) {
    setEditingId(item.id);
    setFormCourseId(item.course_id);
    setTitle(item.title);
    setBody(item.body);
    setPriority(item.priority);
    setScheduledAt(toWibInput(item.scheduled_at));
    setError("");
    setShowForm(true);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if ((!editingId && !formCourseId) || !title.trim() || !body.trim()) {
      setError("Pilih course, isi judul, lalu tulis pengumuman untuk siswa.");
      return;
    }

    let scheduledISO: string | null = null;
    try {
      scheduledISO = scheduledAt ? schoolDateTimeToISO(scheduledAt) : null;
    } catch {
      setError("Tanggal tayang belum valid. Periksa kembali waktu dalam WIB.");
      return;
    }

    const input = {
      course_id: formCourseId,
      title: title.trim(),
      body: body.trim(),
      priority,
      scheduled_at: scheduledISO,
    };
    const message = editingId
      ? "Draft pengumuman berhasil diperbarui."
      : "Draft pengumuman berhasil disimpan.";
    const onSaved = () => {
      resetForm();
      success(message);
    };

    if (editingId)
      update.mutate({ id: editingId, input }, { onSuccess: onSaved });
    else create.mutate(input, { onSuccess: onSaved });
  }

  return (
    <RoleBoundary allow={teacher ? ["teacher", "curriculum"] : ["student"]}>
      <div className="space-y-7">
        <PageHeader
          eyebrow={
            teacher
              ? "Pembelajaran · Komunikasi course"
              : "Ruang belajar · Informasi kelas"
          }
          title={teacher ? "Pengumuman course" : "Kabar dari guru"}
          description={
            teacher
              ? "Bagikan arahan kelas, perubahan kegiatan, dan pengingat untuk siswa."
              : "Informasi dan arahan guru untuk course yang sedang Anda ikuti."
          }
          icon={Megaphone}
          actions={
            teacher ? (
              <Button onClick={openNewForm}>
                <Plus size={17} aria-hidden="true" /> Tulis pengumuman
              </Button>
            ) : null
          }
        />

        {teacher && showForm ? (
          <section
            className="panel announcement-composer"
            aria-labelledby="announcement-editor-title"
          >
            <div className="flex items-center gap-3">
              <span className="metric-icon">
                <BellRing size={19} aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">Untuk siswa pada course pilihan</p>
                <h2 id="announcement-editor-title" className="section-title">
                  {editingId ? "Perbarui draft" : "Pengumuman baru"}
                </h2>
              </div>
            </div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label className="field-label">
                Course
                <RadixSelectField
                  value={formCourseId}
                  onValueChange={setFormCourseId}
                  placeholder="Pilih course penerima"
                  options={options}
                  disabled={
                    (options.length === 0 &&
                      (courses.isLoading || courses.isError)) ||
                    Boolean(editingId)
                  }
                  emptyState={
                    options.length === 0 &&
                    (courses.isLoading || courses.isError)
                      ? null
                      : courseSelectEmptyState(user?.role, "pengumuman")
                  }
                />
              </label>
              <label className="field-label">
                Prioritas
                <RadixSelectField
                  value={priority}
                  onValueChange={(value) =>
                    setPriority(value as "normal" | "important")
                  }
                  placeholder="Pilih prioritas"
                  options={[
                    { value: "normal", label: "Informasi" },
                    { value: "important", label: "Penting" },
                  ]}
                />
              </label>
              <label className="field-label md:col-span-2">
                Judul
                <input
                  className="field-input"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Contoh: Persiapan diskusi pekan ini"
                  maxLength={180}
                  required
                />
              </label>
              <label className="field-label md:col-span-2">
                Isi pengumuman
                <textarea
                  className="field-input min-h-32"
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  placeholder="Tulis informasi dengan jelas agar siswa tahu tindakan yang perlu dilakukan…"
                  maxLength={5000}
                  required
                />
              </label>
              <label className="field-label">
                Jadwalkan tayang · WIB
                <DateTimePickerField
                  label="Jadwalkan tayang · WIB"
                  value={scheduledAt}
                  onChange={setScheduledAt}
                  placeholder="Pilih waktu tayang"
                />
              </label>
              <p className="field-help self-end">
                Kosongkan untuk langsung menampilkan setelah dipublikasikan.
              </p>
              <div className="flex flex-wrap gap-2 md:col-span-2">
                <Button type="submit" disabled={saving}>
                  {saving
                    ? "Menyimpan…"
                    : editingId
                      ? "Simpan perubahan"
                      : "Simpan draft"}
                </Button>
                <Button type="button" variant="secondary" onClick={resetForm}>
                  Tutup
                </Button>
              </div>
            </form>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            ) : null}
            <AsyncFeedback
              error={create.error}
              isError={create.isError}
              isSuccess={false}
              errorMessage="Draft belum dapat disimpan. Periksa isi dan jadwal pengumuman."
              successMessage=""
            />
            <AsyncFeedback
              error={update.error}
              isError={update.isError}
              isSuccess={false}
              errorMessage="Perubahan draft belum dapat disimpan. Coba lagi."
              successMessage=""
            />
          </section>
        ) : null}

        <FilterBar>
          <label className="field-label">
            Course
            <RadixSelectField
              value={courseFilter}
              onValueChange={setCourseFilter}
              placeholder="Semua course"
              options={[{ value: "all", label: "Semua course" }, ...options]}
            />
          </label>
        </FilterBar>

        {courses.isError && teacher ? (
          <ErrorState
            label="Daftar course belum dapat dimuat."
            onRetry={() => void courses.refetch()}
          />
        ) : null}
        {announcements.isError ? (
          <ErrorState
            label="Pengumuman belum dapat dimuat."
            onRetry={() => void announcements.refetch()}
          />
        ) : null}
        {announcements.isLoading ? (
          <div className="record-list" aria-label="Memuat pengumuman">
            <div className="record-row record-skeleton-line" />
            <div className="record-row record-skeleton-line" />
          </div>
        ) : null}
        {!announcements.isLoading && announcements.data?.data.length === 0 ? (
          <EmptyState
            title={teacher ? "Belum ada pengumuman" : "Belum ada kabar baru"}
            description={
              teacher
                ? "Gunakan pengumuman untuk memberi konteks kegiatan tanpa mencampurnya dengan tugas."
                : "Pengumuman guru dari course yang Anda ikuti akan tampil di sini."
            }
          />
        ) : null}

        {announcements.data?.data.length ? (
          <div className="announcement-list">
            {announcements.data.data.map((item) => (
              <article
                className={`announcement-card ${item.priority === "important" ? "is-important" : ""}`}
                key={item.id}
              >
                <div className="announcement-card-top">
                  <span className="metric-icon">
                    <Megaphone size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="eyebrow">
                      {item.course_name ?? "Course"} ·{" "}
                      {item.priority === "important" ? "Penting" : "Informasi"}
                    </p>
                    <h2>{item.title}</h2>
                  </div>
                  {teacher ? (
                    <StatusBadge
                      tone={item.status === "published" ? "success" : "neutral"}
                    >
                      {item.status === "published" ? "Tayang" : "Draft"}
                    </StatusBadge>
                  ) : null}
                </div>
                <p className="announcement-body">{item.body}</p>
                <div className="announcement-card-bottom">
                  <span>
                    <CalendarClock size={15} aria-hidden="true" />
                    {item.scheduled_at
                      ? `Tayang ${formatWibDateTime(item.scheduled_at)}`
                      : item.published_at
                        ? formatWibDateTime(item.published_at)
                        : "Belum dipublikasikan"}
                  </span>
                  {teacher && item.status === "draft" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="compact"
                        variant="secondary"
                        onClick={() => editDraft(item)}
                      >
                        <Pencil size={15} aria-hidden="true" /> Ubah draft
                      </Button>
                      <Button
                        size="compact"
                        onClick={() => publish.mutate(item.id)}
                        disabled={publish.isPending}
                      >
                        <Send size={15} aria-hidden="true" /> Publikasikan
                      </Button>
                    </div>
                  ) : !teacher ? (
                    <Link
                      className="text-sm font-semibold text-primary"
                      href="/student/materials"
                    >
                      Buka materi course{" "}
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : null}
        <AsyncFeedback
          error={publish.error}
          isError={publish.isError}
          isSuccess={publish.isSuccess}
          errorMessage="Pengumuman belum dapat dipublikasikan."
          successMessage="Pengumuman berhasil dipublikasikan."
        />
      </div>
    </RoleBoundary>
  );
}
