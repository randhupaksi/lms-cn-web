"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, CalendarOff, Clock3, Repeat2, UserRound } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/data-state";
import { PageHeader } from "@/components/ui/page-header";
import { RoleBoundary } from "@/components/role-boundary";
import { useTeacherSchedule } from "@/features/schedules/use-schedules";
import type { TeacherScheduleOccurrence } from "@/types/lms";
import styles from "./schedule.module.css";

function wibToday() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
function addDays(date: string, amount: number) { const [year, month, day] = date.split("-").map(Number); return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10); }
function formatDate(date: string, options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) { const [year, month, day] = date.slice(0, 10).split("-").map(Number); return new Date(year, month - 1, day).toLocaleDateString("id-ID", options); }
function byDate(occurrences: TeacherScheduleOccurrence[]) { return occurrences.reduce<Record<string, TeacherScheduleOccurrence[]>>((groups, item) => { (groups[item.date] ??= []).push(item); return groups; }, {}); }

export function TeacherScheduleWorkspace() {
  const [from, setFrom] = useState(wibToday);
  const to = useMemo(() => addDays(from, 13), [from]);
  const schedule = useTeacherSchedule(from, to);
  const groups = useMemo(() => byDate(schedule.data ?? []), [schedule.data]);
  const dates = useMemo(() => Object.keys(groups).sort(), [groups]);
  return <RoleBoundary allow={["teacher"]}>
    <div className={styles.workspace}>
      <PageHeader eyebrow="Ruang mengajar" title="Jadwal mengajar" description="Jadwal course sesuai penugasan Anda ditampilkan dalam waktu sekolah WIB." icon={CalendarDays} />
      <section className={`${styles.contextNote} panel`}>
        <CalendarOff aria-hidden="true" size={19} />
        <p>Perubahan tanggal dan hari libur sekolah akan muncul di sini. Jadwal pengganti memberi akses ke informasi pertemuan ini saja, tanpa menambah keanggotaan course.</p>
      </section>
      <div className={styles.scheduleRange}>
        <div><p className="eyebrow">Tampilan 14 hari</p><strong>{formatDate(from, { day: "numeric", month: "long" })} — {formatDate(to, { day: "numeric", month: "long", year: "numeric" })}</strong></div>
        <div className={styles.rangeActions}>
          <button type="button" className="button-secondary" onClick={() => setFrom((date) => addDays(date, -14))} aria-label="Lihat 14 hari sebelumnya"><ArrowLeft size={16} aria-hidden="true" />Sebelumnya</button>
          <button type="button" className="button-secondary" onClick={() => setFrom((date) => addDays(date, 14))} aria-label="Lihat 14 hari berikutnya">Berikutnya<ArrowRight size={16} aria-hidden="true" /></button>
          {from !== wibToday() ? <button type="button" className="button-ghost" onClick={() => setFrom(wibToday())}>Hari ini</button> : null}
        </div>
      </div>

      {schedule.isLoading ? <div className={styles.teacherScheduleGrid} aria-hidden="true">{[0, 1, 2].map((item) => <article className={`${styles.teacherDay} panel`} key={item}><div className="record-skeleton-meta"/><div className="record-skeleton-title"/><div className="record-skeleton-line"/></article>)}</div> : null}
      {schedule.isError ? <ErrorState label="Jadwal belum dapat dimuat. Coba perbarui tampilan jadwal." onRetry={() => void schedule.refetch()} /> : null}
      {!schedule.isLoading && !schedule.isError && dates.length === 0 ? <EmptyState title="Tidak ada jadwal pada rentang ini" description="Coba lihat 14 hari berikutnya atau kembali ke periode hari ini. Jadwal muncul jika kamu memiliki penugasan course yang aktif." /> : null}
      {!schedule.isLoading && !schedule.isError && dates.length > 0 ? <div className={styles.teacherScheduleGrid}>{dates.map((date) => <section className={`${styles.teacherDay} panel`} key={date}>
        <header className={styles.teacherDayHeader}><div className={styles.teacherDayIcon}><CalendarDays size={17} aria-hidden="true" /></div><div><p className="eyebrow">{formatDate(date, { weekday: "long" })}</p><h2>{formatDate(date, { day: "numeric", month: "long", year: "numeric" })}</h2></div><span className={styles.dayCount}>{groups[date].filter((event) => event.kind !== "holiday").length} kelas</span></header>
        <div className={styles.teacherEvents}>{groups[date].map((item) => item.kind === "holiday" ? <article className={styles.holidayEvent} key={item.id}><CalendarOff size={18} aria-hidden="true" /><div><strong>{item.holiday_name ?? "Hari libur sekolah"}</strong><span>Kegiatan belajar rutin tidak dijadwalkan.</span></div></article> : <article className={styles.teacherEvent} key={item.id}>
          <div className={styles.eventTime}><strong>{item.starts_at}</strong><span>{item.ends_at}</span></div>
          <div className={styles.eventContent}><div className={styles.eventLabels}><span>{item.course.subject_code} · {item.course.subject_name}</span>{item.kind === "rescheduled" ? <span className={styles.eventTag}><Repeat2 size={13} aria-hidden="true" />Pindah jadwal</span> : item.is_substitute ? <span className={styles.eventTag}><UserRound size={13} aria-hidden="true" />Guru pengganti</span> : null}</div><h3>{item.course.class_group_name}</h3><p>{item.course.name} <span aria-hidden="true">·</span> {item.course.academic_year_name}</p>{item.is_substitute ? <small>Informasi pertemuan ini diberikan karena kamu menjadi guru pengganti.</small> : null}</div>
          <Clock3 size={18} aria-hidden="true" className={styles.eventClock} />
        </article>)}</div>
      </section>)}</div> : null}
    </div>
  </RoleBoundary>;
}
