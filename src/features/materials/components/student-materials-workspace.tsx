"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { BookOpenText, CheckCircle2, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import { useAllCourses } from "@/features/academics";
import {
  useCompleteMaterial,
  useMaterials,
} from "@/features/materials/use-materials";
import { RadixSelectField } from "@/components/ui/radix-select";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { AsyncFeedback } from "@/components/async-feedback";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Pagination } from "@/components/ui/pagination";
import { cn } from "@/lib/cn";
import { MaterialAttachments } from "@/features/materials/components/material-attachments";
import {
  FilterOptionsSkeleton,
  ReadingWorkspaceSkeleton,
} from "@/components/ui/skeleton-patterns";
import { useToast } from "@/providers/toast-provider";
import { getApiErrorMessage } from "@/lib/api-error";

const PAGE_SIZE = 25;
const MaterialRichEditor = dynamic(
  () => import("@/features/materials/components/material-rich-editor").then((module) => module.MaterialRichEditor),
  { ssr: false, loading: () => <div className="material-rich-editor-loading" aria-label="Memuat materi" /> },
);
export function StudentMaterialsWorkspace() {
  const { success: notifySuccess, error: notifyError } = useToast();
  const courses = useAllCourses();
  const [courseFilter, setCourseFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState("");
  const readerHeading = useRef<HTMLHeadingElement>(null);
  const materials = useMaterials(
    courseFilter === "all" ? undefined : courseFilter,
    { search, status: "published", page, per_page: pageSize },
  );
  const complete = useCompleteMaterial();
  const items = materials.data?.data ?? [];
  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  const courseOptions =
    courses.data?.map((item) => ({ value: item.id, label: item.name })) ?? [];

  return (
    <RoleBoundary allow={["student"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Pembelajaran · Perpustakaan materi"
          title="Satu materi, satu fokus."
          description="Pilih materi, pelajari isinya, lalu tandai setelah selesai."
          icon={BookOpenText}
        />
        <FilterBar>
          <FilterSearch
            label="Cari materi"
            placeholder="Cari judul atau ringkasan materi…"
            value={search}
            onValueChange={(value) => {
              setSearch(value);
              setPage(1);
              setSelectedId("");
            }}
          />
          <label className="field-label">
            Course
            <RadixSelectField
              value={courseFilter}
              onValueChange={(value) => {
                setCourseFilter(value);
                setPage(1);
                setSelectedId("");
              }}
              placeholder="Semua course"
              options={[
                { value: "all", label: "Semua course" },
                ...courseOptions,
              ]}
            />
          </label>
        </FilterBar>
        {courses.isLoading ? (
          <FilterOptionsSkeleton label="Memuat pilihan course" />
        ) : null}
        {courses.isError ? (
          <ErrorState
            label="Pilihan course belum dapat dimuat."
            onRetry={() => void courses.refetch()}
          />
        ) : null}
        {materials.isLoading ? (
          <ReadingWorkspaceSkeleton label="Menyiapkan ruang baca" />
        ) : null}
        {materials.isError ? (
          <ErrorState
            label="Materi belum dapat dimuat."
            onRetry={() => void materials.refetch()}
          />
        ) : null}
        {!materials.isLoading && !materials.isError && !items.length ? (
          <EmptyState
            title={
              search || courseFilter !== "all"
                ? "Materi tidak ditemukan"
                : "Materi belum tersedia"
            }
            description={
              search || courseFilter !== "all"
                ? "Coba kata pencarian lain atau pilih semua course."
                : "Materi yang dipublikasikan guru akan tersedia di ruang baca ini."
            }
          />
        ) : null}
        {selected ? (
          <div className="reading-workspace">
            <section aria-label="Daftar materi" className="min-w-0">
              <div className="collection-heading mb-4">
                <h2 className="section-title">Daftar materi</h2>
                <span className="count-label">
                  {materials.data?.meta.total} materi
                </span>
              </div>
              <div className="reading-index">
                {items.map((material) => (
                  <button
                    key={material.id}
                    type="button"
                    aria-pressed={selected.id === material.id}
                    className={cn(
                      "reading-index-item",
                      selected.id === material.id &&
                        "reading-index-item-active",
                    )}
                    onClick={() => {
                      setSelectedId(material.id);
                      requestAnimationFrame(() =>
                        readerHeading.current?.focus(),
                      );
                    }}
                  >
                    <span className="text-xs text-muted">
                      {material.course_name ??
                        courses.data?.find(
                          (course) => course.id === material.course_id,
                        )?.name}{" "}
                      · Materi {material.position}
                    </span>
                    <span className="mt-2 block text-sm font-semibold leading-6">
                      {material.title}
                    </span>
                    <span className="mt-3 flex items-center gap-2 text-xs text-primary">
                      {material.completed_at ? (
                        <>
                          <CheckCircle2 aria-hidden="true" size={14} /> Selesai
                          dipelajari
                        </>
                      ) : (
                        <>
                          Baca materi{" "}
                          <ArrowRight aria-hidden="true" size={14} />
                        </>
                      )}
                    </span>
                  </button>
                ))}
              </div>
              {materials.data ? (
                <Pagination
                  page={page}
                  totalPages={materials.data.meta.total_pages}
                  totalItems={materials.data.meta.total}
                  pageSize={pageSize}
                  onPageChange={(value) => {
                    setPage(value);
                    setSelectedId("");
                  }}
                  onPageSizeChange={(value) => {
                    setPageSize(value);
                    setPage(1);
                    setSelectedId("");
                  }}
                />
              ) : null}
            </section>
            <article className="learning-reader">
              <div className="learning-reader-heading">
                <div>
                  <p className="eyebrow">Materi {selected.position}</p>
                  <h2
                    ref={readerHeading}
                    tabIndex={-1}
                    className="mt-3 text-xl font-semibold leading-8"
                  >
                    {selected.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {selected.description}
                  </p>
                </div>
                {selected.completed_at ? (
                  <StatusBadge tone="success">
                    <CheckCircle2 aria-hidden="true" size={14} /> Selesai
                  </StatusBadge>
                ) : null}
              </div>
              <div className="learning-reader-body">
                <MaterialRichEditor
                  key={selected.id}
                  value={selected.rich_content}
                  plainText={selected.content}
                  materialId={selected.id}
                  readOnly
                  label={`Isi materi ${selected.title}`}
                />
                {selected.estimated_minutes ? (
                  <p className="material-reading-time">Perkiraan waktu belajar {selected.estimated_minutes} menit</p>
                ) : null}
              </div>
              {selected.attachments?.length ? (
                <div className="px-6 pb-6">
                  <MaterialAttachments
                    materialId={selected.id}
                    attachments={selected.attachments}
                    autoPreviewImages
                  />
                </div>
              ) : null}
              <div className="learning-reader-footer">
                <p className="text-xs leading-5 text-muted">
                  {selected.completed_at
                    ? "Materi ini sudah Anda tandai selesai."
                    : "Sudah memahami materi ini? Catat progres belajar Anda."}
                </p>
                {!selected.completed_at ? (
                  <Button
                    onClick={() => complete.mutate(selected.id, {
                      onSuccess: () => notifySuccess(`Materi “${selected.title}” ditandai selesai.`),
                      onError: (error) => notifyError(getApiErrorMessage(error, `Materi “${selected.title}” belum dapat ditandai selesai. Periksa koneksi lalu coba lagi.`)),
                    })}
                    disabled={complete.isPending}
                  >
                    <CheckCircle2 aria-hidden="true" size={16} />
                    {complete.isPending && complete.variables === selected.id
                      ? "Menyimpan…"
                      : "Tandai selesai"}
                  </Button>
                ) : null}
              </div>
              {complete.variables === selected.id ? (
                <div className="px-6 pb-4">
                  <AsyncFeedback
                    error={complete.error}
                    isError={complete.isError}
                    isSuccess={complete.isSuccess}
                    errorMessage="Progres materi belum dapat disimpan."
                    successMessage="Progres belajar berhasil disimpan."
                  />
                </div>
              ) : null}
            </article>
          </div>
        ) : null}
      </div>
    </RoleBoundary>
  );
}
