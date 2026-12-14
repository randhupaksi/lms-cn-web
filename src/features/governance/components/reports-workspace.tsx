"use client";
import { DataTable } from "@/components/ui/data-table";
import { useState } from "react";
import { Download, ChartNoAxesCombined } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { RadixSelectField } from "@/components/ui/radix-select";
import { Pagination } from "@/components/ui/pagination";
import {
  useExportSchoolReports,
  useReportFilters,
  useSchoolReports,
} from "../use-governance";
import { useAuth } from "@/providers/auth-provider";
import { MutationFeedback, QueryState } from "./governance-shared";
import {
  FieldOptionsSkeleton,
  ReportsTableSkeleton,
} from "./governance-skeletons";

export function ReportsWorkspace() {
  const curriculum = useAuth().user?.role === "curriculum";
  const [year, setYear] = useState("");
  const [classId, setClassId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const filters = useReportFilters(!curriculum);
  const params = { year_id: year || undefined, class_id: classId || undefined };
  const query = useSchoolReports({ ...params, page, per_page: pageSize });
  const download = useExportSchoolReports();
  return (
    <div className="governance-workspace">
      <PageHeader
        eyebrow="Laporan sekolah"
        title="Pembelajaran dalam angka"
        description={
          curriculum
            ? "Lihat ringkasan pembelajaran untuk course dalam penugasan Anda."
            : "Bandingkan partisipasi, pengumpulan, dan hasil yang dipublikasikan di tiap course."
        }
        actions={!curriculum ? (
          <Button
            variant="secondary"
            disabled={download.isPending || !query.data?.meta.total}
            onClick={() => download.mutate(params)}
          >
            <Download size={17} aria-hidden="true" />
            {download.isPending ? "Menyiapkan…" : "Ekspor CSV"}
          </Button>
        ) : undefined}
      />
      <div className="governance-guidance">
        <ChartNoAxesCombined size={23} aria-hidden="true" />
        <p>
          {curriculum
            ? "Rerata memakai persentase hasil ujian yang sudah dipublikasikan pada course dalam penugasan Anda. Tanda - berarti belum ada hasil yang dapat dihitung."
            : "Rerata menggunakan persentase hasil ujian yang sudah dipublikasikan. Tanda - berarti belum ada hasil yang dapat dihitung. Ekspor mencakup seluruh course sesuai filter."}
        </p>
      </div>
      <section className="governance-section">
        <div className="governance-toolbar report-filter">
          {curriculum ? (
            <span className="text-sm text-muted">
              {query.data?.meta.total ?? "-"} course dalam penugasan Anda
            </span>
          ) : (
            <>
              <label className="field-label">
                Tahun ajaran
                <RadixSelectField
                  placeholder="Semua tahun ajaran"
                  value={year || "all"}
                  onValueChange={(value) => {
                    setYear(value === "all" ? "" : value);
                    setClassId("");
                    setPage(1);
                  }}
                  options={[
                    { value: "all", label: "Semua tahun ajaran" },
                    ...(filters.years.data ?? []).map((item) => ({
                      value: item.id,
                      label: item.name,
                    })),
                  ]}
                />
              </label>
              <label className="field-label">
                Kelas
                <RadixSelectField
                  placeholder="Semua kelas"
                  value={classId || "all"}
                  onValueChange={(value) => {
                    setClassId(value === "all" ? "" : value);
                    setPage(1);
                  }}
                  options={[
                    { value: "all", label: "Semua kelas" },
                    ...(filters.classes.data ?? [])
                      .filter((item) => !year || item.academic_year_id === year)
                      .map((item) => ({ value: item.id, label: item.name })),
                  ]}
                />
              </label>
              <span className="text-sm text-muted">
                {query.data?.meta.total ?? "-"} course
              </span>
            </>
          )}
        </div>
        {!curriculum ? (
          <>
            <QueryState
              query={filters.years}
              skeleton={<FieldOptionsSkeleton label="Memuat pilihan tahun ajaran" />}
            />
            <QueryState
              query={filters.classes}
              skeleton={<FieldOptionsSkeleton label="Memuat pilihan kelas" />}
            />
          </>
        ) : null}
        <QueryState query={query} skeleton={<ReportsTableSkeleton />} />
        {!curriculum ? (
          <MutationFeedback
            mutation={download}
            success="Laporan CSV siap diunduh."
          />
        ) : null}
        {query.data && (
          <>
            <DataTable caption="Laporan pembelajaran per course" className="report-table">
              <thead>
                <tr>
                  <th>Course / kelas</th>
                  <th>Siswa</th>
                  <th>Guru</th>
                  <th>Ujian</th>
                  <th>Attempt selesai</th>
                  <th>Hasil publik</th>
                  <th>Rerata</th>
                  <th>Di bawah referensi</th>
                  <th>Tugas</th>
                  <th>Perlu dinilai</th>
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name}</strong>
                      <p className="text-xs text-muted mt-1">
                        {row.class_name} · {row.year_name}
                      </p>
                    </td>
                    <td>{row.students}</td>
                    <td>{row.teachers}</td>
                    <td>{row.exams}</td>
                    <td>{row.submitted_attempts}</td>
                    <td>{row.published_results}</td>
                    <td>
                      <span className="report-score">
                        {row.average_score === null
                          ? "—"
                          : `${row.average_score.toFixed(1)}%`}
                      </span>
                    </td>
                    <td>
                      {row.below_reference}{" "}
                      <span className="text-xs text-muted">
                        (&lt;{row.passing_reference}%)
                      </span>
                    </td>
                    <td>{row.assignments}</td>
                    <td>{row.pending_grading}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            {query.data.data.length === 0 && (
              <p className="governance-empty">
                Belum ada course untuk filter ini.
              </p>
            )}
            <Pagination
              page={page}
              totalPages={query.data.meta.total_pages}
              totalItems={query.data.meta.total}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(value) => {
                setPageSize(value);
                setPage(1);
              }}
              disabled={query.isFetching}
            />
          </>
        )}
      </section>
    </div>
  );
}
