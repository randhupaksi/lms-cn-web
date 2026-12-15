"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CalendarOff,
  Clock3,
  Download,
  History,
  PauseCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/data-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { RadixSelectField } from "@/components/ui/radix-select";
import { StatusBadge } from "@/components/ui/status-badge";
import { DatePickerField } from "@/components/ui/date-picker";
import { RoleBoundary } from "@/components/role-boundary";
import { getApiErrorMessage } from "@/lib/api-error";
import { useToast } from "@/providers/toast-provider";
import { downloadBlob } from "@/lib/download-blob";
import { listUsers } from "@/services/users.service";
import { listScheduleCourseTeachers } from "@/services/schedules.service";
import {
  useCreateScheduleOverride,
  useCreateSchedulePlan,
  useCreateSchoolHoliday,
  useScheduleOverrideHistory,
  useScheduleCourseTeachers,
  useScheduleCourses,
  useScheduleOverrides,
  useSchedulePlans,
  useSchoolHolidays,
  useSetScheduleOverrideStatus,
  useSetSchedulePlanActive,
  useSetSchoolHolidayActive,
  useUpdateSchedulePlan,
} from "@/features/schedules/use-schedules";
import type { ScheduleOverride, SchedulePlan } from "@/types/lms";
import { createScheduleTemplateWorkbook } from "@/features/schedules/lib/schedule-template-workbook";
import styles from "./schedule.module.css";

type WorkspaceTab = "weekly" | "changes" | "holidays";
type SlotDraft = { weekday: number; starts_at: string; ends_at: string };
type PlanDraft = { course_id: string; teacher_id: string; effective_from: string; effective_until: string; slots: SlotDraft[] };
type OverrideDraft = { slot_id: string; original_date: string; override_type: ScheduleOverride["override_type"]; replacement_date: string; replacement_starts_at: string; replacement_ends_at: string; substitute_teacher_id: string; reason: string };
type StatusTarget = { kind: "plan" | "holiday" | "override"; id: string; label: string } | null;

const weekdayOptions = [
  { value: "1", label: "Senin" }, { value: "2", label: "Selasa" }, { value: "3", label: "Rabu" },
  { value: "4", label: "Kamis" }, { value: "5", label: "Jumat" }, { value: "6", label: "Sabtu" }, { value: "7", label: "Minggu" },
];
const overrideOptions = [
  { value: "cancelled", label: "Pertemuan dibatalkan" },
  { value: "rescheduled", label: "Pindah tanggal dan jam" },
  { value: "substitute", label: "Guru pengganti" },
];
const emptyOverride = (): OverrideDraft => ({ slot_id: "", original_date: wibToday(), override_type: "cancelled", replacement_date: "", replacement_starts_at: "", replacement_ends_at: "", substitute_teacher_id: "", reason: "" });
const emptyHoliday = () => ({ name: "", starts_on: "", ends_on: "" });

function wibToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function addDays(date: string, amount: number) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}
function formatDate(date: string) {
  if (!date) return "—";
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}
function weekdayLabel(day: number) { return weekdayOptions.find((option) => Number(option.value) === day)?.label ?? "Hari"; }
function futureWibDate(value: string) { return value <= wibToday() ? addDays(wibToday(), 1) : value; }

function useTeacherDirectory() {
  return useQuery({
    queryKey: ["schedule-teacher-directory"],
    queryFn: async () => {
      const users = [];
      let page = 1;
      let totalPages = 1;
      do {
        const result = await listUsers({ role: "teacher", scope: "managed", page, per_page: 100 });
        users.push(...result.data);
        totalPages = result.meta.total_pages;
        page += 1;
      } while (page <= totalPages);
      return users.filter((user) => user.status === "active");
    },
  });
}

function ScheduleHistory({ overrideID }: { overrideID: string }) {
  const history = useScheduleOverrideHistory(overrideID);
  if (history.isLoading) return <p className="text-sm text-muted" role="status">Memuat riwayat perubahan…</p>;
  if (history.isError) return <p className="feedback-message feedback-message-error" role="alert">Riwayat belum dapat dimuat.</p>;
  return <ol className={styles.historyList}>{(history.data ?? []).map((item) => <li key={item.id}>
    <strong>{item.action === "created" ? "Dibuat" : item.action === "updated" ? "Diperbarui" : "Perubahan dibatalkan"}</strong>
    <span>{item.actor_name || "Pengelola akademik"} · {formatDate(item.created_at.slice(0, 10))}</span>
  </li>)}</ol>;
}

export function ScheduleManagementWorkspace() {
  const { success: notifySuccess, error: notifyError } = useToast();
  const courses = useScheduleCourses();
  const teachers = useTeacherDirectory();
  const plans = useSchedulePlans();
  const overrides = useScheduleOverrides();
  const holidays = useSchoolHolidays();
  const createPlan = useCreateSchedulePlan();
  const updatePlan = useUpdateSchedulePlan();
  const setPlanActive = useSetSchedulePlanActive();
  const createOverride = useCreateScheduleOverride();
  const setOverrideStatus = useSetScheduleOverrideStatus();
  const createHoliday = useCreateSchoolHoliday();
  const setHolidayActive = useSetSchoolHolidayActive();
  const [tab, setTab] = useState<WorkspaceTab>("weekly");
  const [planSearch, setPlanSearch] = useState("");
  const [templatePending, setTemplatePending] = useState(false);
  const [templateError, setTemplateError] = useState("");
  const [planCourseFilter, setPlanCourseFilter] = useState("all");
  const [planStatusFilter, setPlanStatusFilter] = useState("all");
  const [overrideSearch, setOverrideSearch] = useState("");
  const [overrideCourseFilter, setOverrideCourseFilter] = useState("all");
  const [overrideTypeFilter, setOverrideTypeFilter] = useState("all");
  const [overrideStatusFilter, setOverrideStatusFilter] = useState("all");
  const [holidaySearch, setHolidaySearch] = useState("");
  const [holidayStatusFilter, setHolidayStatusFilter] = useState("all");
  const [holidayYearFilter, setHolidayYearFilter] = useState("all");
  const [planDialog, setPlanDialog] = useState(false);
  const [editing, setEditing] = useState<SchedulePlan | null>(null);
  const [planDraft, setPlanDraft] = useState<PlanDraft>({ course_id: "", teacher_id: "", effective_from: wibToday(), effective_until: "", slots: [{ weekday: 1, starts_at: "07:00", ends_at: "08:30" }] });
  const courseTeachers = useScheduleCourseTeachers(planDraft.course_id);
  const [overrideDialog, setOverrideDialog] = useState(false);
  const [overrideDraft, setOverrideDraft] = useState<OverrideDraft>(emptyOverride);
  const [holidayDialog, setHolidayDialog] = useState(false);
  const [holidayDraft, setHolidayDraft] = useState(emptyHoliday);
  const [statusTarget, setStatusTarget] = useState<StatusTarget>(null);
  const [historyID, setHistoryID] = useState("");
  const [notice, setNotice] = useState("");
  const [statusError, setStatusError] = useState("");

  const activeCourses = courses.data ?? [];
  const activePlans = useMemo(() => (plans.data ?? []).filter((plan) => plan.is_active), [plans.data]);

  const planCourseOptions = useMemo(() => {
    const options = new Map<string, { value: string; label: string }>();
    for (const plan of plans.data ?? []) {
      options.set(plan.course.id, {
        value: plan.course.id,
        label: plan.course.subject_code + " · " + plan.course.class_group_name + " · " + plan.course.name,
      });
    }
    return Array.from(options.values());
  }, [plans.data]);
  const visiblePlans = useMemo(() => {
    const query = planSearch.trim().toLocaleLowerCase();
    return (plans.data ?? []).filter((plan) => {
      const searchable = [
        plan.course.subject_code, plan.course.subject_name, plan.course.name,
        plan.course.class_group_name, plan.course.academic_year_name,
        plan.teacher.full_name, plan.teacher.identifier,
        ...plan.slots.map((slot) => weekdayLabel(slot.weekday) + " " + slot.starts_at + " " + slot.ends_at),
      ].join(" ").toLocaleLowerCase();
      return (
        searchable.includes(query) &&
        (planCourseFilter === "all" || plan.course.id === planCourseFilter) &&
        (planStatusFilter === "all" || (planStatusFilter === "active" ? plan.is_active : !plan.is_active))
      );
    });
  }, [plans.data, planSearch, planCourseFilter, planStatusFilter]);
  const overrideCourseOptions = useMemo(() => {
    const options = new Map<string, { value: string; label: string }>();
    for (const item of overrides.data ?? []) {
      options.set(item.course.id, {
        value: item.course.id,
        label: item.course.subject_code + " · " + item.course.class_group_name + " · " + item.course.name,
      });
    }
    return Array.from(options.values());
  }, [overrides.data]);
  const visibleOverrides = useMemo(() => {
    const query = overrideSearch.trim().toLocaleLowerCase();
    return (overrides.data ?? []).filter((item) => {
      const searchable = [
        item.course.subject_code, item.course.subject_name, item.course.name,
        item.course.class_group_name, item.course.academic_year_name,
        item.teacher.full_name, item.substitute_teacher?.full_name,
        item.reason, item.original_date, item.replacement_date ?? "",
        item.override_type,
      ].join(" ").toLocaleLowerCase();
      return (
        searchable.includes(query) &&
        (overrideCourseFilter === "all" || item.course.id === overrideCourseFilter) &&
        (overrideTypeFilter === "all" || item.override_type === overrideTypeFilter) &&
        (overrideStatusFilter === "all" || item.status === overrideStatusFilter)
      );
    });
  }, [overrides.data, overrideSearch, overrideCourseFilter, overrideTypeFilter, overrideStatusFilter]);
  const holidayYearOptions = useMemo(() => {
    const years = Array.from(new Set((holidays.data ?? []).map((holiday) => holiday.starts_on.slice(0, 4))));
    return years.sort().map((year) => ({ value: year, label: year }));
  }, [holidays.data]);
  const visibleHolidays = useMemo(() => {
    const query = holidaySearch.trim().toLocaleLowerCase();
    return (holidays.data ?? []).filter((holiday) => {
      const searchable = [holiday.name, holiday.starts_on, holiday.ends_on].join(" ").toLocaleLowerCase();
      return (
        searchable.includes(query) &&
        (holidayStatusFilter === "all" || (holidayStatusFilter === "active" ? holiday.is_active : !holiday.is_active)) &&
        (holidayYearFilter === "all" || holiday.starts_on.startsWith(holidayYearFilter))
      );
    });
  }, [holidays.data, holidaySearch, holidayStatusFilter, holidayYearFilter]);
  const isPlanPending = createPlan.isPending || updatePlan.isPending;
  const courseOptions = activeCourses.map((course) => ({ value: course.id, label: `${course.subject.code} · ${course.class_group.name} · ${course.name}` }));
  const teacherOptions = (teachers.data ?? []).map((teacher) => ({ value: teacher.id, label: `${teacher.full_name} · ${teacher.identifier}` }));
  const assignedTeacherOptions = (courseTeachers.data ?? []).map((teacher) => ({ value: teacher.id, label: `${teacher.full_name} · ${teacher.identifier}` }));
  const canSavePlan = editing
    ? assignedTeacherOptions.some((teacher) => teacher.value === editing.teacher.id)
    : Boolean(planDraft.course_id && planDraft.teacher_id && assignedTeacherOptions.some((teacher) => teacher.value === planDraft.teacher_id));
  const slotOptions = activePlans.flatMap((plan) => plan.slots.map((slot) => ({
    value: slot.id,
    label: `${plan.course.subject_name} · ${plan.course.class_group_name} · ${plan.teacher.full_name} · ${weekdayLabel(slot.weekday)} ${slot.starts_at}–${slot.ends_at}`,
  })));

  async function downloadPlanTemplate() {
    if (templatePending) return;
    setTemplatePending(true);
    setTemplateError("");
    try {
      let scheduleCourses = courses.data;
      if (!scheduleCourses || courses.isError) {
        const refreshed = await courses.refetch();
        if (refreshed.error) throw refreshed.error;
        scheduleCourses = refreshed.data;
      }
      if (!scheduleCourses?.length) {
        setTemplateError("Belum ada course aktif yang dapat dipilih untuk pola jadwal.");
        return;
      }

      const teachersByCourse = new Map<string, Awaited<ReturnType<typeof listScheduleCourseTeachers>>>();
      const batchSize = 6;
      for (let index = 0; index < scheduleCourses.length; index += batchSize) {
        const batch = scheduleCourses.slice(index, index + batchSize);
        const results = await Promise.all(
          batch.map(async (course) => ({
            courseId: course.id,
            teachers: await listScheduleCourseTeachers(course.id),
          })),
        );
        for (const result of results) teachersByCourse.set(result.courseId, result.teachers);
      }

      const eligibleCourses = scheduleCourses.filter(
        (course) => (teachersByCourse.get(course.id)?.length ?? 0) > 0,
      );
      if (eligibleCourses.length === 0) {
        setTemplateError("Belum ada course aktif dengan guru pengampu yang terdaftar.");
        return;
      }

      const workbook = createScheduleTemplateWorkbook(eligibleCourses, teachersByCourse);
      downloadBlob(workbook, "template-pola-jadwal-mingguan.xlsx");
    } catch (error) {
      setTemplateError(
        getApiErrorMessage(error, "Template belum dapat disiapkan. Periksa koneksi, lalu coba lagi."),
      );
    } finally {
      setTemplatePending(false);
    }
  }

  function openPlanForm(plan?: SchedulePlan) {
    setNotice("");
    setEditing(plan ?? null);
    setPlanDraft(plan ? {
      course_id: plan.course.id,
      teacher_id: plan.teacher.id,
      effective_from: futureWibDate(plan.effective_from),
      effective_until: plan.effective_until ?? "",
      slots: plan.slots.map(({ weekday, starts_at, ends_at }) => ({ weekday, starts_at, ends_at })),
    } : { course_id: "", teacher_id: "", effective_from: wibToday(), effective_until: "", slots: [{ weekday: 1, starts_at: "07:00", ends_at: "08:30" }] });
    createPlan.reset(); updatePlan.reset();
    setPlanDialog(true);
  }

  function submitPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPlanPending || planDraft.slots.length === 0) return;
    const input = { ...planDraft, effective_until: planDraft.effective_until || undefined, slots: planDraft.slots };
    const courseName = activeCourses.find((course) => course.id === planDraft.course_id)?.name ?? "Course terpilih";
    const onSuccess = () => { setPlanDialog(false); setEditing(null); setNotice("Versi jadwal mingguan berhasil disimpan."); notifySuccess(`Jadwal mingguan ${courseName} berhasil ${editing ? "diperbarui" : "ditambahkan"}.`); };
    const onError = (error: Error) => notifyError(getApiErrorMessage(error, `Jadwal mingguan untuk ${courseName} belum dapat disimpan. Periksa guru, slot, masa berlaku, dan kemungkinan bentrok.`));
    if (editing) updatePlan.mutate({ id: editing.id, input }, { onSuccess, onError });
    else createPlan.mutate(input, { onSuccess, onError });
  }

  function submitOverride(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = {
      slot_id: overrideDraft.slot_id,
      original_date: overrideDraft.original_date,
      override_type: overrideDraft.override_type,
      reason: overrideDraft.reason.trim(),
      ...(overrideDraft.override_type === "rescheduled" ? { replacement_date: overrideDraft.replacement_date, replacement_starts_at: overrideDraft.replacement_starts_at, replacement_ends_at: overrideDraft.replacement_ends_at } : {}),
      ...(overrideDraft.override_type === "substitute" ? { substitute_teacher_id: overrideDraft.substitute_teacher_id } : {}),
    };
    createOverride.mutate(input, {
      onSuccess: () => { setOverrideDialog(false); setOverrideDraft(emptyOverride()); setNotice("Perubahan jadwal tersimpan tanpa mengubah pola mingguan."); notifySuccess(`Perubahan jadwal ${formatDate(overrideDraft.original_date)} berhasil disimpan.`); },
      onError: (error) => notifyError(getApiErrorMessage(error, `Perubahan jadwal ${formatDate(overrideDraft.original_date)} belum dapat disimpan. Periksa slot, tanggal pengganti, guru pengganti, dan alasannya.`)),
    });
  }

  function openHolidayForm() {
    setNotice("");
    setHolidayDraft(emptyHoliday());
    createHoliday.reset();
    setHolidayDialog(true);
  }

  function closeHolidayForm() {
    if (createHoliday.isPending) return;
    setHolidayDialog(false);
    setHolidayDraft(emptyHoliday());
    createHoliday.reset();
  }

  function submitHoliday(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createHoliday.isPending) return;
    createHoliday.mutate({ ...holidayDraft, name: holidayDraft.name.trim() }, {
      onSuccess: () => { setHolidayDialog(false); setHolidayDraft(emptyHoliday()); setNotice("Hari libur sekolah berhasil ditambahkan."); notifySuccess(`Hari libur ${holidayDraft.name.trim()} berhasil ditambahkan.`); },
      onError: (error) => notifyError(getApiErrorMessage(error, `Hari libur ${holidayDraft.name.trim() || "ini"} belum dapat ditambahkan. Periksa nama dan rentang tanggalnya.`)),
    });
  }

  function confirmStatusChange() {
    if (!statusTarget) return;
    setStatusError("");
    const onSuccess = () => { notifySuccess(`Status ${statusTarget.label} berhasil diperbarui.`); setStatusTarget(null); setNotice("Status jadwal berhasil diperbarui."); };
    const onError = (error: Error) => {
      const label = statusTarget.label;
      const message = getApiErrorMessage(error, `Status ${statusTarget.kind === "plan" ? "jadwal mingguan" : statusTarget.kind === "holiday" ? "hari libur" : "perubahan tanggal"} ${label} belum dapat diperbarui. Muat ulang daftar lalu coba lagi.`);
      setStatusError(message);
      notifyError(message);
    };
    if (statusTarget.kind === "plan") setPlanActive.mutate({ id: statusTarget.id, is_active: false }, { onSuccess, onError });
    if (statusTarget.kind === "holiday") setHolidayActive.mutate({ id: statusTarget.id, is_active: false }, { onSuccess, onError });
    if (statusTarget.kind === "override") setOverrideStatus.mutate({ id: statusTarget.id, status: "cancelled" }, { onSuccess, onError });
  }

  const statusPending = setPlanActive.isPending || setHolidayActive.isPending || setOverrideStatus.isPending;

  return (
    <RoleBoundary allow={["superadmin", "principal", "curriculum", "admin"]}>
      <div className={styles.workspace}>
        <PageHeader eyebrow="Akademik · Operasional" title="Jadwal mengajar" description="Atur jadwal mingguan dan perubahan per tanggal pada course yang sudah ada." icon={CalendarDays} />
        {notice ? <p className="feedback-message feedback-message-success" role="status">{notice}</p> : null}
        <div className={styles.contextNote}><ShieldCheck aria-hidden="true" size={18} /><p>Jadwal mengikuti guru, kelas, mapel, course, dan tahun ajaran yang telah terdaftar. Jam disimpan sebagai waktu sekolah WIB.</p></div>
        <div className="view-switcher" role="group" aria-label="Bagian pengelolaan jadwal">
          {([
            { id: "weekly", label: "Jadwal mingguan", icon: CalendarDays },
            { id: "changes", label: "Perubahan tanggal", icon: RefreshCw },
            { id: "holidays", label: "Hari libur", icon: CalendarOff },
          ] as const).map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={tab === id} className={tab === id ? "view-switcher-active" : ""} onClick={() => setTab(id)}><Icon size={16} aria-hidden="true" />{label}</button>)}
        </div>

        {tab === "weekly" ? <section className={styles.section}>
          <div className={styles.sectionHeading}><div><h2 className="section-title">Pola mengajar</h2><p className="section-description">Satu pola dapat berisi beberapa hari. Perubahan pola membuat versi baru agar jadwal sebelumnya tetap terbaca.</p></div><div className={styles.sectionHeadingActions}><Button type="button" variant="secondary" onClick={() => void downloadPlanTemplate()} disabled={templatePending || courses.isLoading}><Download size={16} aria-hidden="true" />{templatePending ? "Menyiapkan…" : "Template Excel"}</Button><Button onClick={() => openPlanForm()}><Plus size={16} aria-hidden="true" />Tambah jadwal</Button></div></div>
          {templateError ? <p className="feedback-message feedback-message-error" role="alert">{templateError}</p> : null}
          <FilterBar
            search={
              <FilterSearch
                label="Cari jadwal"
                placeholder="Cari course, kelas, guru, atau slot…"
                value={planSearch}
                onValueChange={setPlanSearch}
              />
            }
            filters={[
              <label className="field-label" key="course">
                Course
                <RadixSelectField
                  value={planCourseFilter}
                  onValueChange={setPlanCourseFilter}
                  placeholder="Semua course"
                  options={[{ value: "all", label: "Semua course" }, ...planCourseOptions]}
                />
              </label>,
              <label className="field-label" key="status">
                Status
                <RadixSelectField
                  value={planStatusFilter}
                  onValueChange={setPlanStatusFilter}
                  placeholder="Semua status"
                  options={[
                    { value: "all", label: "Semua status" },
                    { value: "active", label: "Aktif" },
                    { value: "inactive", label: "Nonaktif" },
                  ]}
                />
              </label>,
            ] as const}
          />
          {plans.isLoading ? <p className="p-5 text-sm text-muted" role="status">Memuat pola jadwal mengajar…</p> : null}
          {plans.isError ? <div className="p-5"><ErrorState label="Jadwal belum dapat dimuat. Periksa koneksi, lalu coba lagi." onRetry={() => void plans.refetch()} /></div> : null}
          {!plans.isLoading && !plans.isError && (plans.data?.length ?? 0) === 0 ? <EmptyState title="Belum ada jadwal mingguan" description="Pilih course dan guru yang sudah ditetapkan, lalu susun hari serta jam mengajarnya." action={<Button onClick={() => openPlanForm()}><Plus size={15} aria-hidden="true" />Buat jadwal pertama</Button>} /> : null}
          {(plans.data?.length ?? 0) > 0 && visiblePlans.length === 0 ? <EmptyState title="Tidak ada jadwal sesuai filter" description="Ubah pencarian atau filter untuk melihat pola jadwal lain." /> : null}
          {visiblePlans.length > 0 ? <div className={styles.planGrid}>{visiblePlans.map((plan) => <article className={`${styles.planCard} panel`} key={plan.id}>
            <div className={styles.planCardHeader}><div className={styles.planIcon}><CalendarDays size={19} aria-hidden="true" /></div><div className={styles.planCardTitle}><p className="eyebrow">{plan.course.subject_code} · {plan.course.academic_year_name}</p><h3>{plan.course.name}</h3><p>{plan.course.class_group_name} <span aria-hidden="true">·</span> {plan.teacher.full_name}</p></div><StatusBadge tone={plan.is_active ? "success" : "neutral"}>{plan.is_active ? "Aktif" : "Riwayat"}</StatusBadge></div>
            <div className={styles.slotList}>{plan.slots.map((slot) => <div className={styles.slotRow} key={slot.id}><span>{weekdayLabel(slot.weekday)}</span><strong><Clock3 size={15} aria-hidden="true" />{slot.starts_at}–{slot.ends_at}</strong></div>)}</div>
            <div className={styles.planFooter}><span>Berlaku {formatDate(plan.effective_from)}{plan.effective_until ? ` – ${formatDate(plan.effective_until)}` : " · tanpa batas sampai tahun ajaran berakhir"}</span><div>{plan.is_active ? <><Button variant="secondary" onClick={() => openPlanForm(plan)}><RefreshCw size={15} aria-hidden="true" />Buat revisi</Button><Button variant="ghost" onClick={() => setStatusTarget({ kind: "plan", id: plan.id, label: plan.course.name })}><PauseCircle size={15} aria-hidden="true" />Nonaktifkan</Button></> : null}</div></div>
          </article>)}</div> : null}
        </section> : null}

        {tab === "changes" ? <section className={styles.section}>
          <div className={styles.sectionHeading}><div><h2 className="section-title">Pengecualian satu tanggal</h2><p className="section-description">Batalkan pertemuan, pindahkan hari/jam, atau tetapkan guru pengganti. Pola mingguan dan membership course tetap utuh.</p></div><Button onClick={() => { setOverrideDraft(emptyOverride()); createOverride.reset(); setOverrideDialog(true); }} disabled={slotOptions.length === 0}><Plus size={16} aria-hidden="true" />Catat perubahan</Button></div>
          <FilterBar
            search={
              <FilterSearch
                label="Cari perubahan"
                placeholder="Cari course, guru, alasan, atau tanggal…"
                value={overrideSearch}
                onValueChange={setOverrideSearch}
              />
            }
            filters={[
              <label className="field-label" key="course">
                Course
                <RadixSelectField
                  value={overrideCourseFilter}
                  onValueChange={setOverrideCourseFilter}
                  placeholder="Semua course"
                  options={[{ value: "all", label: "Semua course" }, ...overrideCourseOptions]}
                />
              </label>,
              <label className="field-label" key="type">
                Jenis perubahan
                <RadixSelectField
                  value={overrideTypeFilter}
                  onValueChange={setOverrideTypeFilter}
                  placeholder="Semua jenis"
                  options={[{ value: "all", label: "Semua jenis" }, ...overrideOptions]}
                />
              </label>,
              <label className="field-label" key="status">
                Status
                <RadixSelectField
                  value={overrideStatusFilter}
                  onValueChange={setOverrideStatusFilter}
                  placeholder="Semua status"
                  options={[
                    { value: "all", label: "Semua status" },
                    { value: "active", label: "Berlaku" },
                    { value: "cancelled", label: "Dibatalkan" },
                  ]}
                />
              </label>,
            ] as const}
          />
          {overrides.isLoading ? <p className="p-5 text-sm text-muted" role="status">Memuat perubahan jadwal…</p> : null}
          {overrides.isError ? <div className="p-5"><ErrorState label="Perubahan jadwal belum dapat dimuat. Periksa koneksi, lalu coba lagi." onRetry={() => void overrides.refetch()} /></div> : null}
          {!overrides.isLoading && !overrides.isError && (overrides.data?.length ?? 0) === 0 ? <EmptyState title="Belum ada perubahan tanggal" description="Jika ada kelas yang perlu dibatalkan, dipindah, atau diampu guru pengganti, catat di sini agar tampilan guru tetap konsisten." action={slotOptions.length ? <Button onClick={() => { setOverrideDraft(emptyOverride()); setOverrideDialog(true); }}><Plus size={15} aria-hidden="true" />Catat perubahan pertama</Button> : null} /> : null}
          {(overrides.data?.length ?? 0) > 0 && visibleOverrides.length === 0 ? <EmptyState title="Tidak ada perubahan sesuai filter" description="Ubah pencarian atau filter untuk melihat perubahan lain." /> : null}
          {visibleOverrides.length > 0 ? <DataTableShell><DataTable caption="Daftar perubahan tanggal jadwal mengajar" className={styles.overrideTable}><thead><tr><th>Tanggal asal</th><th>Course & kelas</th><th>Jenis perubahan</th><th>Status</th><th className="action-column">Aksi</th></tr></thead><tbody>{visibleOverrides.map((item) => <tr key={item.id}><td><strong>{formatDate(item.original_date)}</strong><br /><span className="text-sm text-muted">{item.original_starts_at}–{item.original_ends_at}</span></td><td><strong>{item.course.subject_name}</strong><div className="mt-1 flex min-w-0 items-center gap-2 text-sm text-muted"><span>{item.course.class_group_name}</span><span aria-hidden="true">·</span><ProfileInitials name={item.teacher.full_name} className="size-8" /><span>{item.teacher.full_name}</span></div></td><td>{item.override_type === "cancelled" ? "Pertemuan dibatalkan" : item.override_type === "rescheduled" ? `Pindah ke ${formatDate(item.replacement_date ?? "")} · ${item.replacement_starts_at}–${item.replacement_ends_at}` : <span className="inline-flex items-center gap-2">Guru pengganti{item.substitute_teacher ? <><span aria-hidden="true">·</span><ProfileInitials name={item.substitute_teacher.full_name} className="size-8" /><span>{item.substitute_teacher.full_name}</span></> : " · —"}</span>}<br /><span className="text-sm text-muted">{item.reason}</span></td><td><StatusBadge tone={item.status === "active" ? "warning" : "neutral"}>{item.status === "active" ? "Berlaku" : "Dibatalkan"}</StatusBadge></td><td className="action-column"><div className="record-actions"><ActionButton icon={History} tone="success" label={`Lihat riwayat ${item.course.subject_name}`} onClick={() => setHistoryID(item.id)} />{item.status === "active" ? <ActionButton icon={RotateCcw} tone="warning" label={`Batalkan penyesuaian ${item.course.subject_name}`} onClick={() => setStatusTarget({ kind: "override", id: item.id, label: item.course.subject_name })} /> : null}</div></td></tr>)}</tbody></DataTable></DataTableShell> : null}
        </section> : null}

        {tab === "holidays" ? <section className={styles.section}>
          <div className={`${styles.sectionHeading} ${styles.holidaySectionHeading}`}><div><h2 className="section-title">Hari libur sekolah</h2><p className="section-description">Tanggal aktif ini menyembunyikan pertemuan rutin dalam jadwal guru. Hari libur tidak menjalankan alur presensi.</p></div><Button onClick={openHolidayForm}><Plus size={16} aria-hidden="true" />Tambah hari libur</Button></div>
          <FilterBar
            search={
              <FilterSearch
                label="Cari hari libur"
                placeholder="Cari nama atau tanggal…"
                value={holidaySearch}
                onValueChange={setHolidaySearch}
              />
            }
            filters={[
              <label className="field-label" key="status">
                Status
                <RadixSelectField
                  value={holidayStatusFilter}
                  onValueChange={setHolidayStatusFilter}
                  placeholder="Semua status"
                  options={[
                    { value: "all", label: "Semua status" },
                    { value: "active", label: "Aktif" },
                    { value: "inactive", label: "Nonaktif" },
                  ]}
                />
              </label>,
              <label className="field-label" key="year">
                Tahun mulai
                <RadixSelectField
                  value={holidayYearFilter}
                  onValueChange={setHolidayYearFilter}
                  placeholder="Semua tahun"
                  options={[{ value: "all", label: "Semua tahun" }, ...holidayYearOptions]}
                />
              </label>,
            ] as const}
          />
          {holidays.isLoading ? <p className="p-5 text-sm text-muted" role="status">Memuat kalender libur…</p> : null}
          {holidays.isError ? <div className="p-5"><ErrorState label="Hari libur belum dapat dimuat. Periksa koneksi, lalu coba lagi." onRetry={() => void holidays.refetch()} /></div> : null}
          {holidays.isSuccess && (holidays.data?.length ?? 0) === 0 ? <EmptyState title="Belum ada hari libur" description="Hari libur sekolah yang ditambahkan akan tampil di sini." /> : null}
          {(holidays.data?.length ?? 0) > 0 && visibleHolidays.length === 0 ? <EmptyState title="Tidak ada hari libur sesuai filter" description="Ubah pencarian atau filter untuk melihat hari libur lain." /> : null}
          {visibleHolidays.length > 0 ? <DataTableShell><DataTable caption="Daftar hari libur sekolah"><thead><tr><th>Hari libur</th><th>Rentang tanggal</th><th>Status</th><th className="action-column">Aksi</th></tr></thead><tbody>{visibleHolidays.map((holiday) => <tr key={holiday.id}><td className="font-semibold">{holiday.name}</td><td>{formatDate(holiday.starts_on)} – {formatDate(holiday.ends_on)}</td><td><StatusBadge tone={holiday.is_active ? "success" : "neutral"}>{holiday.is_active ? "Aktif" : "Nonaktif"}</StatusBadge></td><td className="action-column">{holiday.is_active ? <ActionButton icon={PauseCircle} tone="warning" label={`Nonaktifkan hari libur ${holiday.name}`} onClick={() => setStatusTarget({ kind: "holiday", id: holiday.id, label: holiday.name })} /> : <span className="text-xs text-muted">Riwayat tersimpan</span>}</td></tr>)}</tbody></DataTable></DataTableShell> : null}
        </section> : null}

        {planDialog ? <FormDialog id="schedule-plan-form-dialog" icon={CalendarDays} eyebrow={editing ? "Versi jadwal baru" : "Jadwal mingguan"} title={editing ? "Revisi pola mengajar" : "Tambah jadwal mengajar"} description="Slot disimpan mengikuti Course yang dipilih. Mengubah pola membuat periode baru dan mempertahankan riwayat lama." onClose={() => { if (!isPlanPending) setPlanDialog(false); }} dismissible={!isPlanPending} footer={<><Button variant="secondary" onClick={() => setPlanDialog(false)} disabled={isPlanPending}>Batal</Button><Button form="schedule-plan-form" type="submit" disabled={isPlanPending || courses.isLoading || courseTeachers.isLoading || !canSavePlan}><Save size={16} aria-hidden="true" />{isPlanPending ? "Menyimpan…" : "Simpan jadwal"}</Button></>}>
          <form id="schedule-plan-form" className="form-grid" onSubmit={submitPlan}>
            {editing ? <div className="md:col-span-2"><p className="field-label">Course dan guru</p><p className="mt-2 text-sm">{editing.course.subject_name} · {editing.course.class_group_name} · {editing.teacher.full_name}</p></div> : <>
              <label className="field-label md:col-span-2">Course, kelas, dan mapel<RadixSelectField value={planDraft.course_id} onValueChange={(course_id) => setPlanDraft({ ...planDraft, course_id, teacher_id: "" })} placeholder="Pilih course aktif" options={courseOptions} emptyState={{ icon: CalendarDays, title: "Course belum tersedia", description: "Buat course aktif dan lengkapi tahun ajaran serta mapelnya sebelum menyusun jadwal.", action: { label: "Buka data akademik", href: "/admin/academics" } }} /></label>
              <label className="field-label md:col-span-2">Guru pengampu<RadixSelectField value={planDraft.teacher_id} onValueChange={(teacher_id) => setPlanDraft({ ...planDraft, teacher_id })} placeholder={planDraft.course_id ? "Pilih guru yang ditugaskan ke course ini" : "Pilih course terlebih dahulu"} options={assignedTeacherOptions} disabled={!planDraft.course_id || courseTeachers.isLoading} emptyState={{ icon: ShieldCheck, title: planDraft.course_id ? "Belum ada guru yang ditugaskan" : "Pilih course terlebih dahulu", description: planDraft.course_id ? "Tetapkan guru sebagai anggota course pada bagian Akademik. Jadwal tidak mengubah keanggotaan course." : "Daftar guru mengikuti course yang dipilih.", action: { label: "Kelola penugasan course", href: "/admin/academics" } }} /></label>
              {courseTeachers.isError ? <p className="feedback-message feedback-message-error md:col-span-2" role="alert">Penugasan guru untuk course ini belum dapat dimuat. Tutup formulir lalu coba lagi.</p> : null}
            </>}
            <label className="field-label">Mulai berlaku<DatePickerField label="Tanggal mulai jadwal" value={planDraft.effective_from} onChange={(effective_from) => setPlanDraft({ ...planDraft, effective_from })} required /></label>
            <label className="field-label">Berakhir (opsional)<DatePickerField label="Tanggal akhir jadwal" value={planDraft.effective_until} onChange={(effective_until) => setPlanDraft({ ...planDraft, effective_until })} /></label>
            <div className={`${styles.slotEditor} md:col-span-2`}>
              <div className={styles.sectionHeading}><div><h3>Slot mingguan</h3><p className="text-sm text-muted">Rentang jam memakai WIB. Jam yang tepat berurutan, seperti 08.30–09.00 setelah 07.00–08.30, tetap diperbolehkan.</p></div><Button type="button" variant="secondary" onClick={() => setPlanDraft({ ...planDraft, slots: [...planDraft.slots, { weekday: 1, starts_at: "08:30", ends_at: "09:30" }] })}><Plus size={15} aria-hidden="true" />Tambah</Button></div>
              {planDraft.slots.map((slot, index) => <div className={styles.slotEditorRow} key={`slot-${index}`}>
                <label className="field-label">Hari<RadixSelectField value={String(slot.weekday)} onValueChange={(value) => setPlanDraft({ ...planDraft, slots: planDraft.slots.map((item, itemIndex) => itemIndex === index ? { ...item, weekday: Number(value) } : item) })} placeholder="Pilih hari" options={weekdayOptions} /></label>
                <label className="field-label">Mulai<input className="field-input" type="time" value={slot.starts_at} onChange={(event) => setPlanDraft({ ...planDraft, slots: planDraft.slots.map((item, itemIndex) => itemIndex === index ? { ...item, starts_at: event.target.value } : item) })} required /></label>
                <label className="field-label">Selesai<input className="field-input" type="time" value={slot.ends_at} onChange={(event) => setPlanDraft({ ...planDraft, slots: planDraft.slots.map((item, itemIndex) => itemIndex === index ? { ...item, ends_at: event.target.value } : item) })} required /></label>
                <Button type="button" variant="ghost" aria-label={`Hapus slot ${weekdayLabel(slot.weekday)}`} disabled={planDraft.slots.length === 1} onClick={() => setPlanDraft({ ...planDraft, slots: planDraft.slots.filter((_, itemIndex) => itemIndex !== index) })}><Trash2 size={16} aria-hidden="true" /></Button>
              </div>)}
            </div>
            {(createPlan.isError || updatePlan.isError) ? <p className="feedback-message feedback-message-error md:col-span-2" role="alert">{getApiErrorMessage(createPlan.error ?? updatePlan.error, "Jadwal belum dapat disimpan. Periksa kemungkinan bentrok guru, kelas, dan tahun ajaran.")}</p> : null}
            {(courses.isError || teachers.isError) ? <p className="feedback-message feedback-message-error md:col-span-2" role="alert">Daftar course atau guru belum dapat dimuat. Tutup formulir, lalu muat ulang halaman.</p> : null}
            {!courses.isLoading && !teachers.isLoading && (!activeCourses.length || !teacherOptions.length) ? <p className="md:col-span-2 text-sm text-muted">Siapkan course aktif dan akun guru aktif terlebih dahulu pada bagian Akademik.</p> : null}
          </form>
        </FormDialog> : null}

        {overrideDialog ? <FormDialog id="schedule-override-form-dialog" icon={RefreshCw} eyebrow="Perubahan satu pertemuan" title="Atur perubahan jadwal" description="Perubahan ini berlaku hanya pada tanggal yang dipilih. Pola rutin dan akses course tetap sama." onClose={() => { if (!createOverride.isPending) setOverrideDialog(false); }} dismissible={!createOverride.isPending} footer={<><Button variant="secondary" onClick={() => setOverrideDialog(false)} disabled={createOverride.isPending}>Batal</Button><Button form="schedule-override-form" type="submit" disabled={createOverride.isPending || !slotOptions.length}><Save size={16} aria-hidden="true" />{createOverride.isPending ? "Menyimpan…" : "Simpan perubahan"}</Button></>}>
          <form id="schedule-override-form" className="form-grid" onSubmit={submitOverride}>
            <label className="field-label md:col-span-2">Slot jadwal aktif<RadixSelectField value={overrideDraft.slot_id} onValueChange={(slot_id) => setOverrideDraft({ ...overrideDraft, slot_id })} placeholder="Pilih kelas dan waktu asal" options={slotOptions} /></label>
            <label className="field-label">Tanggal pertemuan<DatePickerField label="Tanggal pertemuan asal" value={overrideDraft.original_date} onChange={(original_date) => setOverrideDraft({ ...overrideDraft, original_date })} required /></label>
            <label className="field-label">Jenis perubahan<RadixSelectField value={overrideDraft.override_type} onValueChange={(override_type) => setOverrideDraft({ ...overrideDraft, override_type: override_type as OverrideDraft["override_type"] })} placeholder="Pilih jenis perubahan" options={overrideOptions} /></label>
            {overrideDraft.override_type === "rescheduled" ? <>
              <label className="field-label">Tanggal pengganti<DatePickerField label="Tanggal pengganti" value={overrideDraft.replacement_date} onChange={(replacement_date) => setOverrideDraft({ ...overrideDraft, replacement_date })} required /></label>
              <label className="field-label">Mulai<input className="field-input" type="time" value={overrideDraft.replacement_starts_at} onChange={(event) => setOverrideDraft({ ...overrideDraft, replacement_starts_at: event.target.value })} required /></label>
              <label className="field-label">Selesai<input className="field-input" type="time" value={overrideDraft.replacement_ends_at} onChange={(event) => setOverrideDraft({ ...overrideDraft, replacement_ends_at: event.target.value })} required /></label>
            </> : null}
            {overrideDraft.override_type === "substitute" ? <label className="field-label md:col-span-2">Guru pengganti<RadixSelectField value={overrideDraft.substitute_teacher_id} onValueChange={(substitute_teacher_id) => setOverrideDraft({ ...overrideDraft, substitute_teacher_id })} placeholder="Pilih guru aktif" options={teacherOptions.filter((teacher) => teacher.value !== (plans.data ?? []).find((plan) => plan.slots.some((slot) => slot.id === overrideDraft.slot_id))?.teacher.id)} /></label> : null}
            <label className="field-label md:col-span-2">Alasan perubahan<textarea className="field-input min-h-24 resize-y" value={overrideDraft.reason} onChange={(event) => setOverrideDraft({ ...overrideDraft, reason: event.target.value })} placeholder="Contoh: guru mengikuti kegiatan sekolah pada tanggal tersebut" maxLength={500} required /></label>
            {createOverride.isError ? <p className="feedback-message feedback-message-error md:col-span-2" role="alert">{getApiErrorMessage(createOverride.error, "Perubahan belum dapat disimpan. Pastikan tanggal, slot, dan waktu pengganti tidak bertabrakan.")}</p> : null}
            {!slotOptions.length ? <p className="md:col-span-2 text-sm text-muted">Tambahkan jadwal mingguan aktif terlebih dahulu.</p> : null}
          </form>
        </FormDialog> : null}

        {holidayDialog ? <FormDialog id="schedule-holiday-form-dialog" icon={CalendarOff} eyebrow="Kalender sekolah" title="Tambah hari libur" description="Hari libur aktif menyembunyikan pertemuan rutin dalam rentang tanggal yang dipilih." onClose={closeHolidayForm} dismissible={!createHoliday.isPending} footer={<><Button variant="secondary" onClick={closeHolidayForm} disabled={createHoliday.isPending}>Batal</Button><Button form="schedule-holiday-form" type="submit" disabled={createHoliday.isPending}><Save size={16} aria-hidden="true" />{createHoliday.isPending ? "Menyimpan…" : "Simpan"}</Button></>}>
          <form id="schedule-holiday-form" className="form-grid" onSubmit={submitHoliday}>
            <label className="field-label md:col-span-2">Nama hari libur<input className="field-input" placeholder="Contoh: Libur akhir semester" value={holidayDraft.name} onChange={(event) => setHolidayDraft({ ...holidayDraft, name: event.target.value })} maxLength={120} required /></label>
            <label className="field-label">Mulai<DatePickerField label="Tanggal mulai libur" value={holidayDraft.starts_on} onChange={(starts_on) => setHolidayDraft({ ...holidayDraft, starts_on })} required /></label>
            <label className="field-label">Selesai<DatePickerField label="Tanggal akhir libur" value={holidayDraft.ends_on} onChange={(ends_on) => setHolidayDraft({ ...holidayDraft, ends_on })} required /></label>
            <p className="text-sm text-muted md:col-span-2">Rentang libur yang tumpang tindih perlu digabung atau dinonaktifkan terlebih dahulu.</p>
            {createHoliday.isError ? <p className="feedback-message feedback-message-error md:col-span-2" role="alert">{getApiErrorMessage(createHoliday.error, "Hari libur belum dapat disimpan.")}</p> : null}
          </form>
        </FormDialog> : null}

        {historyID ? <FormDialog id="schedule-override-history-dialog" icon={History} eyebrow="Jejak perubahan" title="Riwayat penyesuaian" description="Setiap pembaruan dan pembatalan override dicatat untuk menjaga konteks perubahan." onClose={() => setHistoryID("")} footer={<Button variant="secondary" onClick={() => setHistoryID("")}>Tutup</Button>}><ScheduleHistory overrideID={historyID} /></FormDialog> : null}

        <ConfirmationDialog open={Boolean(statusTarget)} onOpenChange={(open) => { if (!open && !statusPending) { setStatusTarget(null); setStatusError(""); } }} title={statusTarget?.kind === "override" ? "Batalkan penyesuaian?" : statusTarget?.kind === "holiday" ? "Nonaktifkan hari libur?" : "Nonaktifkan pola jadwal?"} description={statusTarget?.kind === "override" ? <>Penyesuaian <strong>{statusTarget.label}</strong> akan dibatalkan. Data perubahan dan riwayatnya tetap tersimpan.</> : <>Data <strong>{statusTarget?.label}</strong> akan berhenti berlaku. Riwayat yang sudah tercatat tetap tersimpan.</>} icon={statusTarget?.kind === "override" ? RotateCcw : PauseCircle} intent={statusTarget?.kind === "override" ? "neutral" : "danger"} confirmLabel={statusTarget?.kind === "override" ? "Batalkan penyesuaian" : "Nonaktifkan"} confirmVariant="danger" pending={statusPending} pendingLabel="Menyimpan…" onConfirm={confirmStatusChange}>{statusError ? <p className="feedback-message feedback-message-error" role="alert">{statusError}</p> : null}</ConfirmationDialog>
      </div>
    </RoleBoundary>
  );
}
