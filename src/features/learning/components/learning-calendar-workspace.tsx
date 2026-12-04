"use client";
import Link from "next/link";
import type { Route } from "next";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BellRing, CalendarDays, ClipboardList, GraduationCap } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useLearningCalendar } from "@/features/learning/use-learning";
import { formatWibDateTime } from "@/lib/date-time";

function isoDay(year: number, month: number, day: number) { return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`; }
function monthWindow(offset: number) {
  const now = new Date();
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const first = new Date(Date.UTC(wibNow.getUTCFullYear(), wibNow.getUTCMonth() + offset, 1));
  const nextLast = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 2, 0));
  return { from: isoDay(first.getUTCFullYear(), first.getUTCMonth(), 1), to: isoDay(nextLast.getUTCFullYear(), nextLast.getUTCMonth(), nextLast.getUTCDate()), label: new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(first) };
}
function localDay(value: string) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value)); }
const kinds = { assignment_due: { label: "Tugas", icon: ClipboardList }, exam_start: { label: "Ujian", icon: GraduationCap }, announcement: { label: "Pengumuman", icon: BellRing } };

export function LearningCalendarWorkspace({ mode }: { mode: "teacher" | "student" }) {
  const teacher = mode === "teacher";
  const [monthOffset, setMonthOffset] = useState(0);
  const [filter, setFilter] = useState("all");
  const window = useMemo(() => monthWindow(monthOffset), [monthOffset]);
  const calendar = useLearningCalendar(window.from, window.to);
  const events = (calendar.data ?? []).filter((event) => filter === "all" || event.kind === filter);
  const groups = new Map<string, typeof events>();
  for (const event of events) { const key = localDay(event.starts_at); groups.set(key, [...(groups.get(key) ?? []), event]); }
  return <RoleBoundary allow={teacher ? ["teacher", "curriculum"] : ["student"]}><div className="space-y-7">
    <PageHeader eyebrow={teacher ? "Pembelajaran · Jadwal course" : "Ruang belajar · Agenda"} title={teacher ? "Kalender pembelajaran" : "Agenda belajar"} description={teacher ? "Tenggat tugas, jadwal ujian, dan pengumuman terjadwal pada course Anda." : "Satukan tenggat tugas, ujian, dan informasi kelas dalam satu agenda."} icon={CalendarDays} actions={<div className="learning-calendar-controls"><Button variant="secondary" aria-label="Bulan sebelumnya" onClick={() => setMonthOffset((value) => value - 1)}><ArrowLeft size={16} aria-hidden="true" /></Button><strong>{window.label}</strong><Button variant="secondary" aria-label="Bulan berikutnya" onClick={() => setMonthOffset((value) => value + 1)}><ArrowRight size={16} aria-hidden="true" /></Button></div>} />
    <div className="learning-calendar-filters" role="group" aria-label="Filter jenis agenda">{[{ value: "all", label: "Semua" }, ...Object.entries(kinds).map(([value, item]) => ({ value, label: item.label }))].map((item) => <Button key={item.value} variant={filter === item.value ? "primary" : "secondary"} size="compact" aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}>{item.label}</Button>)}</div>
    {calendar.isError ? <ErrorState label="Agenda belajar belum dapat dimuat." onRetry={() => void calendar.refetch()} /> : null}
    {calendar.isLoading ? <div className="calendar-agenda-skeleton" aria-label="Memuat agenda">{[0,1,2].map((item) => <div className="calendar-agenda-row" key={item}><span className="record-skeleton-meta" /><span className="record-skeleton-line" /></div>)}</div> : null}
    {!calendar.isLoading && events.length === 0 ? <EmptyState title="Belum ada agenda pada rentang ini" description="Coba jenis agenda lain atau pindah ke bulan berikutnya." /> : null}
    <div className="learning-calendar-agenda">{Array.from(groups.entries()).sort(([a],[b]) => a.localeCompare(b)).map(([day, dayEvents]) => <section className="calendar-day-group" key={day}><h2>{new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" }).format(new Date(`${day}T12:00:00+07:00`))}</h2><div className="calendar-event-list">{dayEvents.map((event) => { const item = kinds[event.kind]; const Icon = item.icon; return <Link className="calendar-event-card" href={event.href as Route} key={`${event.kind}-${event.id}`}><span className="metric-icon"><Icon size={18} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="eyebrow">{item.label} · {event.course_name}</span><strong>{event.title}</strong><span>{formatWibDateTime(event.starts_at)}</span></span><ArrowRight size={16} aria-hidden="true" /></Link>; })}</div></section>)}</div>
  </div></RoleBoundary>;
}

