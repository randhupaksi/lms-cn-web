"use client";
import { useState } from "react";
import { BarChart3, BookOpenText, ClipboardList, CircleHelp, UsersRound } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import { PageHeader } from "@/components/ui/page-header";
import { RadixSelectField } from "@/components/ui/radix-select";
import { courseSelectEmptyState, useAllCourses } from "@/features/academics";
import { useCourseLearningSummary } from "@/features/analytics/use-analytics";
import { useAuth } from "@/providers/auth-provider";

function Progress({ label, value, detail, tint }: { label: string; value: number; detail: string; tint: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return <div className="course-learning-progress"><div><strong>{label}</strong><span>{detail}</span></div><div className="learning-progress-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${percent}%`, background: `hsl(var(--${tint}))` }} /></div><b>{percent}%</b></div>;
}

export function TeacherLearningInsights() {
  const { user } = useAuth();
  const courses = useAllCourses();
  const [courseId, setCourseId] = useState("");
  const summary = useCourseLearningSummary(courseId);
  const courseOptions = courses.data?.map((course) => ({ value: course.id, label: course.name })) ?? [];
  const data = summary.data;
  return <RoleBoundary allow={["teacher", "curriculum"]}><div className="space-y-7">
    <PageHeader eyebrow="Pembelajaran · Gambaran kelas" title="Progres belajar course" description="Lihat keterlibatan kelas pada materi, pengumpulan tugas, dan kuis latihan. Ringkasan ini tidak menampilkan identitas siswa." icon={BarChart3} />
    <section className="panel course-learning-selector">
      <label className="field-label">
        Course yang ditinjau
        <RadixSelectField
          value={courseId}
          onValueChange={setCourseId}
          placeholder="Pilih course untuk melihat progres"
          options={courseOptions}
          disabled={
            courseOptions.length === 0 &&
            (courses.isLoading || courses.isError)
          }
          emptyState={
            courseOptions.length === 0 &&
            (courses.isLoading || courses.isError)
              ? null
              : courseSelectEmptyState(user?.role, "progres belajar")
          }
        />
      </label>
      <p className="text-sm leading-6 text-muted">
        Persentase materi memakai total penanda selesai dibanding jumlah siswa
        dan materi terbit. Persentase tugas menunjukkan pengumpulan yang sudah
        masuk dibanding semua siswa dan tugas terbit.
      </p>
    </section>
    {courses.isError ? <ErrorState label="Daftar course belum dapat dimuat." onRetry={() => void courses.refetch()} /> : null}
    {!courseId ? <EmptyState title="Pilih course" description="Pilih salah satu course yang Anda kelola untuk melihat ringkasan keterlibatan belajar." /> : null}
    {summary.isLoading && courseId ? <div className="course-learning-skeleton" aria-label="Memuat progres course">{[0,1,2,3].map((item) => <div className="panel" key={item}><span className="record-skeleton-meta"/><span className="record-skeleton-title"/></div>)}</div> : null}
    {summary.isError ? <ErrorState label="Ringkasan progres course belum dapat dimuat." onRetry={() => void summary.refetch()} /> : null}
    {data ? <><div className="course-learning-kpis"><article className="course-learning-kpi"><span className="metric-icon"><UsersRound size={20} aria-hidden="true"/></span><span>Siswa terdaftar</span><strong>{data.enrolled_students.toLocaleString("id-ID")}</strong></article><article className="course-learning-kpi"><span className="metric-icon"><BookOpenText size={20} aria-hidden="true"/></span><span>Materi terbit</span><strong>{data.published_materials.toLocaleString("id-ID")}</strong></article><article className="course-learning-kpi"><span className="metric-icon"><ClipboardList size={20} aria-hidden="true"/></span><span>Tugas terbit</span><strong>{data.published_assignments.toLocaleString("id-ID")}</strong></article><article className="course-learning-kpi"><span className="metric-icon"><CircleHelp size={20} aria-hidden="true"/></span><span>Kuis latihan</span><strong>{data.published_quizzes.toLocaleString("id-ID")}</strong></article></div><section className="panel course-learning-detail"><div><p className="eyebrow">Gambaran aktivitas</p><h2 className="section-title">{data.course_name}</h2><p className="section-description">Agregat aktivitas yang tercatat pada course ini.</p></div><div className="course-learning-progress-list"><Progress label="Materi selesai" value={data.material_completion_rate} detail={`${data.material_completions.toLocaleString("id-ID")} dari ${(data.enrolled_students * data.published_materials).toLocaleString("id-ID")} peluang baca`} tint="primary"/><Progress label="Tugas terkumpul" value={data.assignment_submission_rate} detail={`${data.assignment_submissions.toLocaleString("id-ID")} terkumpul · ${data.graded_submissions.toLocaleString("id-ID")} sudah dinilai`} tint="accent-teal"/><div className="course-learning-quiz-summary"><span><strong>{data.quiz_attempts.toLocaleString("id-ID")}</strong><small>pengumpulan kuis latihan</small></span><span><strong>{data.quiz_average_percent.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</strong><small>rata-rata hasil latihan</small></span></div></div></section></> : null}
  </div></RoleBoundary>;
}
