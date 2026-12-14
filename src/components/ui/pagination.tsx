"use client";

import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { RadixSelectField } from "@/components/ui/radix-select";

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100] as const;

type PaginationProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  disabled?: boolean;
  label?: string;
};

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  disabled = false,
  label = "Navigasi halaman",
}: PaginationProps) {
  const safeTotal = Math.max(totalPages, 1);
  const currentPage = Math.min(Math.max(page, 1), safeTotal);
  const safeTotalItems = Math.max(totalItems, 0);
  const safePageSize = Math.max(pageSize, 1);
  const rangeStart =
    safeTotalItems === 0 ? 0 : (currentPage - 1) * safePageSize + 1;
  const rangeEnd = Math.min(currentPage * safePageSize, safeTotalItems);

  return (
    <nav
      className="grid grid-cols-1 items-center gap-3 border-t border-border p-4 text-sm sm:grid-cols-[minmax(0,1fr)_auto]"
      aria-label={label}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <div className="flex min-h-[2.875rem] items-center gap-3 rounded-xl border border-border bg-card px-3 py-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Baris
          </span>
          <RadixSelectField
            value={String(pageSize)}
            onValueChange={(value) => onPageSizeChange(Number(value))}
            placeholder="Jumlah baris"
            selectedLabel={String(pageSize)}
            options={PAGE_SIZE_OPTIONS.map((value) => ({
              value: String(value),
              label: String(value),
            }))}
            disabled={disabled}
            ariaLabel="Baris per halaman"
            showSelectionIndicator={false}
            contentClassName="p-1"
            itemClassName="justify-center px-2 text-center"
            triggerClassName="pagination-page-size-trigger"
          />
        </div>

        <div className="flex min-h-[2.875rem] items-center divide-x divide-border rounded-xl border border-border bg-card px-1">
          <div className="px-3 py-1">
            <span className="block text-xs font-semibold uppercase tracking-wide text-muted">
              Rentang
            </span>
            <span className="block font-semibold tabular-nums" aria-live="polite">
              {rangeStart}–{rangeEnd}
            </span>
          </div>
          <div className="px-3 py-1">
            <span className="block text-xs font-semibold uppercase tracking-wide text-muted">
              Total
            </span>
            <span className="block font-semibold tabular-nums text-primary">
              {safeTotalItems}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        <p className="text-muted" aria-live="polite">
          Halaman {currentPage} dari {safeTotal}
        </p>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          <Button
            variant="ghost"
            size="icon"
            className="pagination-chevron-button"
            aria-label="Halaman pertama"
            disabled={disabled || currentPage <= 1}
            onClick={() => onPageChange(1)}
          >
            <ChevronsLeft size={16} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="pagination-chevron-button"
            aria-label="Halaman sebelumnya"
            disabled={disabled || currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </Button>
          <span
            className="flex size-9 items-center justify-center rounded-lg bg-primary-soft font-semibold tabular-nums text-primary"
            aria-current="page"
          >
            {currentPage}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="pagination-chevron-button"
            aria-label="Halaman berikutnya"
            disabled={disabled || currentPage >= safeTotal}
            onClick={() => onPageChange(currentPage + 1)}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="pagination-chevron-button"
            aria-label="Halaman terakhir"
            disabled={disabled || currentPage >= safeTotal}
            onClick={() => onPageChange(safeTotal)}
          >
            <ChevronsRight size={16} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
