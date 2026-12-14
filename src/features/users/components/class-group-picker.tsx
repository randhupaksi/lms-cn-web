"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, Search } from "lucide-react";
import { useId, useState } from "react";
import type { ClassGroup } from "@/types/lms";

type ClassOption = { value: string; label: string; searchLabel: string; disabled: boolean };

type ClassGroupPickerProps = {
  value: string;
  classGroups: ClassGroup[];
  onChange: (value: string) => void;
  disabled?: boolean;
  loading?: boolean;
  loadError?: boolean;
  onRetry?: () => void;
  clearable?: boolean;
  fieldError?: string;
  displayNameOnly?: boolean;
};

export function ClassGroupPicker({
  value,
  classGroups,
  onChange,
  disabled = false,
  loading = false,
  loadError = false,
  onRetry,
  clearable = false,
  fieldError,
  displayNameOnly = false,
}: ClassGroupPickerProps) {
  const inputId = useId();
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const options: ClassOption[] = classGroups.map((classGroup) => {
    const searchLabel = `${classGroup.name} - Tingkat ${classGroup.grade_level} - ${classGroup.academic_year_name || "Tahun ajaran"}${classGroup.academic_year_status === "inactive" ? " · Tahun ajaran nonaktif" : ""}`;
    return {
      value: classGroup.id,
      label: displayNameOnly ? classGroup.name : searchLabel,
      searchLabel,
      disabled: classGroup.academic_year_status === "inactive",
    };
  });
  const selected = options.find((option) => option.value === value) ?? null;
  const describedBy = [fieldError ? errorId : undefined]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="field-label min-w-0">
      <span>Kelas</span>
      <Combobox.Root
        items={options}
        value={selected}
        inputValue={inputValue}
        onInputValueChange={setInputValue}
        onValueChange={(option) => {
          if (option) onChange(option.value);
          setOpen(false);
          setInputValue("");
        }}
        itemToStringLabel={(option) => option.searchLabel}
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) setInputValue("");
        }}
        autoHighlight={false}
      >
        <Combobox.Trigger
          type="button"
          aria-label={selected ? `Kelas siswa: ${selected.label}` : "Pilih kelas siswa"}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={describedBy || undefined}
          disabled={disabled || (loading && classGroups.length === 0)}
          className="field-input group flex items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="min-w-0 truncate">
            {selected?.label ?? (value ? "Kelas tersimpan tidak tersedia" : "Pilih kelas (opsional)")}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted transition-transform group-data-[popup-open]:rotate-180"
          />
        </Combobox.Trigger>
        <Combobox.Portal>
          <Combobox.Positioner
            side="bottom"
            align="start"
            sideOffset={8}
            className="isolate z-9999 outline-none"
          >
            <Combobox.Popup
              initialFocus={false}
              className="overlay-surface w-(--anchor-width) max-w-[calc(100vw-2rem)] space-y-2 p-3 outline-none"
            >
              <label className="sr-only" htmlFor={inputId}>
                Cari kelas
              </label>
              <Combobox.InputGroup className="field-input flex items-center gap-2 focus-within:border-primary focus-within:bg-card focus-within:ring-2 focus-within:ring-primary/20">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted"
                />
                <Combobox.Input
                  id={inputId}
                  className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-medium text-foreground shadow-none outline-none placeholder:text-muted-soft focus:border-0 focus:outline-none focus:ring-0 focus:shadow-none"
                  placeholder={displayNameOnly ? "Cari nama kelas" : "Cari nama kelas atau tahun ajaran"}
                />
              </Combobox.InputGroup>
              {clearable && value ? (
                <button
                  type="button"
                  className="w-full rounded-[var(--radius-sm)] border border-border bg-card px-3 py-2.5 text-left text-sm text-muted transition-colors hover:border-primary/25 hover:bg-primary-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                    setInputValue("");
                  }}
                >
                  Lepas penetapan kelas
                </button>
              ) : null}
              {loading ? (
                <p className="px-3 py-2 text-sm text-muted" role="status">
                  Memuat daftar kelas.
                </p>
              ) : loadError ? (
                <div className="space-y-2 px-3 py-2 text-sm" role="alert">
                  <p className="text-danger">Daftar kelas belum dapat dimuat.</p>
                  {onRetry ? (
                    <button
                      type="button"
                      className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                      onClick={onRetry}
                    >
                      Coba lagi
                    </button>
                  ) : null}
                </div>
              ) : (
                <>
                  <Combobox.Empty>
                    <p className="px-3 py-3 text-sm text-muted">
                      {classGroups.length === 0
                        ? "Belum ada kelas yang dapat dipilih."
                        : "Tidak ada kelas yang cocok dengan pencarian."}
                    </p>
                  </Combobox.Empty>
                  <Combobox.List className="max-h-56 space-y-1 overflow-y-auto overscroll-contain outline-none">
                    {(option: ClassOption) => (
                      <Combobox.Item
                        key={option.value}
                        value={option}
                        disabled={option.disabled}
                        className="grid cursor-pointer grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-2 rounded-[var(--radius-sm)] border border-transparent px-3 py-2.5 text-sm text-foreground outline-none hover:border-primary/20 hover:bg-primary-soft data-[highlighted]:bg-primary-soft data-[selected]:border-primary/20 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
                      >
                        <Combobox.ItemIndicator className="flex size-5 items-center justify-center text-primary">
                          <Check size={15} aria-hidden="true" />
                        </Combobox.ItemIndicator>
                        <span className="col-start-2 min-w-0 whitespace-normal break-words leading-5">
                          {option.label}
                        </span>
                      </Combobox.Item>
                    )}
                  </Combobox.List>
                </>
              )}
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      {loading ? (
        <span className="text-xs text-muted" role="status">
          Memuat pilihan kelas.
        </span>
      ) : loadError ? (
        <span className="text-xs text-danger" role="alert">
          Daftar kelas gagal dimuat. Formulir tetap bisa disimpan tanpa kelas.
        </span>
      ) : classGroups.length === 0 ? (
        <span className="text-xs text-muted">
          Belum ada daftar kelas. Siswa tetap dapat dibuat tanpa penetapan kelas.
        </span>
      ) : null}
      {fieldError ? (
        <span id={errorId} className="text-sm text-danger" role="alert">
          {fieldError}
        </span>
      ) : null}
    </div>
  );
}
