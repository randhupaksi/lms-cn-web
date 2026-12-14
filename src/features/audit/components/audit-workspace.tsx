"use client";
import { FilterBar } from "@/components/ui/filter-bar";

import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/data-state";
import { RoleBoundary } from "@/components/role-boundary";
import { useAuditEvents } from "@/features/audit/use-audit";
import { PageHeader } from "@/components/ui/page-header";
import { ShieldCheck } from "lucide-react";
import { DataTable, DataTableShell } from "@/components/ui/data-table";
import { DataTableSkeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { ProfileInitials } from "@/components/ui/profile-initials";
import { formatWibDateTime } from "@/lib/date-time";

const PAGE_SIZE = 25;

export function AuditWorkspace() {
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const events = useAuditEvents({ action, entity_type: entityType, page, per_page: pageSize });
  return (
    <RoleBoundary allow={["superadmin", "principal", "admin"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Administrasi · Jejak aktivitas"
          title="Audit aktivitas"
          description="Tinjau catatan tindakan sekolah terbaru dalam log yang hanya dapat dibaca."
          icon={ShieldCheck}
        />
        <FilterBar>
          <label className="field-label">
            Jenis tindakan
            <input
              className="field-input"
              value={action}
              onChange={(event) => {
                setAction(event.target.value);
                setPage(1);
              }}
              placeholder="Contoh: exam.published"
            />
          </label>
          <label className="field-label">
            Jenis entitas
            <input
              className="field-input"
              value={entityType}
              onChange={(event) => {
                setEntityType(event.target.value);
                setPage(1);
              }}
              placeholder="Contoh: exam atau assignment"
            />
          </label>
        </FilterBar>
        {events.isLoading && (
          <DataTableShell>
            <DataTableSkeleton
              label="Memuat audit aktivitas"
              className="audit-table"
              rows={6}
              columns={[
                { label: "Waktu", kind: "text" },
                { label: "Aktor", kind: "stack" },
                { label: "Action", kind: "stack" },
                { label: "Entitas", kind: "text" },
                { label: "ID", kind: "text" },
              ]}
            />
          </DataTableShell>
        )}
        {events.isError && (
          <ErrorState
            label="Audit aktivitas belum dapat dimuat."
            onRetry={() => void events.refetch()}
          />
        )}
        {events.data?.data.length === 0 && (
          <EmptyState
            title="Tidak ada aktivitas"
            description="Belum ada event yang sesuai dengan filter tersebut."
          />
        )}
        {events.data && events.data.data.length > 0 && (
          <DataTableShell>
            <DataTable caption="Riwayat tindakan administrasi terbaru" className="audit-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Aktor</th>
                  <th>Action</th>
                  <th>Entitas</th>
                  <th>ID</th>
                </tr>
              </thead>
              <tbody>
                {events.data.data.map((event) => (
                  <tr key={event.id}>
                    <td>
                      {formatWibDateTime(event.created_at)}
                    </td>
                    <td>
                      <span className="inline-flex min-w-0 items-center gap-3">
                        <ProfileInitials name={event.actor_name || "Sistem"} />
                        <span>{event.actor_name || "Sistem"}</span>
                      </span>
                    </td>
                    <td className="font-semibold">{event.action}</td>
                    <td>{event.entity_type}</td>
                    <td className="font-mono text-xs">
                      {event.entity_id ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination
              page={events.data.meta.page}
              totalPages={events.data.meta.total_pages}
              totalItems={events.data.meta.total}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(value) => {
                setPageSize(value);
                setPage(1);
              }}
              disabled={events.isFetching}
              label="Navigasi halaman audit aktivitas"
            />
          </DataTableShell>
        )}
      </div>
    </RoleBoundary>
  );
}
