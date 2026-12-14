"use client";

import * as Select from "@radix-ui/react-select";
import { Combobox } from "@base-ui/react/combobox";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import Link, { type LinkProps } from "next/link";
import type { Route } from "next";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  Search,
  type LucideIcon,
} from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";

type RadixSelectOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

export type RadixSelectEmptyState = {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    href: LinkProps<Route>["href"];
  };
};

type RadixSelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  options: RadixSelectOption[];
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  triggerClassName?: string;
  itemClassName?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  ariaInvalid?: boolean;
  selectedLabel?: string;
  emptyState?: RadixSelectEmptyState | null;
  showSelectionIndicator?: boolean;
  searchable?: boolean;
};

export function RadixSelectField({
  value,
  onValueChange,
  placeholder,
  selectedLabel,
  options,
  disabled,
  className,
  contentClassName,
  triggerClassName,
  itemClassName,
  ariaLabel,
  ariaDescribedBy,
  ariaInvalid,
  emptyState,
  searchable: searchableProp,
  showSelectionIndicator = true,
}: RadixSelectProps) {
  const [emptyOpen, setEmptyOpen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const searchable = searchableProp ?? options.length >= 8;

  if (searchable && options.length > 0) {
    return (
      <SearchableSelectField
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        selectedLabel={selectedLabel}
        options={options}
        disabled={disabled}
        className={className}
        contentClassName={contentClassName}
        triggerClassName={triggerClassName}
        itemClassName={itemClassName}
        showSelectionIndicator={showSelectionIndicator}
        ariaLabel={ariaLabel}
        ariaDescribedBy={ariaDescribedBy}
        ariaInvalid={ariaInvalid}
      />
    );
  }

  if (options.length === 0) {
    const EmptyIcon = emptyState?.icon ?? CircleHelp;
    const title = emptyState?.title ?? "Belum ada pilihan";
    const description =
      emptyState?.description ?? "Data yang dibutuhkan belum tersedia.";

    return (
      <PopoverPrimitive.Root open={emptyOpen} onOpenChange={setEmptyOpen}>
        <PopoverPrimitive.Trigger
          disabled={disabled}
          aria-label={ariaLabel ?? placeholder}
          aria-describedby={
            [ariaDescribedBy, emptyOpen ? descriptionId : undefined]
              .filter(Boolean)
              .join(" ") || undefined
          }
          aria-invalid={ariaInvalid || undefined}
          className={cn(
            "field-input group flex items-center justify-between text-left",
            "disabled:cursor-not-allowed disabled:opacity-60",
            !value && "text-muted-soft",
            triggerClassName,
            className,
          )}
        >
          <span className="truncate">{placeholder}</span>
          <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-aria-expanded:rotate-180" />
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Positioner
            side="bottom"
            align="start"
            sideOffset={8}
            className="isolate z-9999"
          >
            <PopoverPrimitive.Popup
              aria-labelledby={titleId}
              aria-describedby={descriptionId}
              className="overlay-surface w-[min(var(--anchor-width),28rem)] max-w-[calc(100vw-2rem)] p-4 text-foreground outline-none"
            >
              <div className="flex items-start gap-3">
                <span className="metric-icon shrink-0" aria-hidden="true">
                  <EmptyIcon size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p id={titleId} className="text-sm font-semibold">
                    {title}
                  </p>
                  <p
                    id={descriptionId}
                    className="mt-1 text-xs leading-5 text-muted"
                  >
                    {description}
                  </p>
                  {emptyState?.action ? (
                    <Link
                      href={emptyState.action.href}
                      onClick={() => setEmptyOpen(false)}
                      className={cn(
                        buttonVariants({
                          variant: "secondary",
                          size: "compact",
                        }),
                        "mt-3 flex w-full items-center justify-between gap-3 text-left",
                      )}
                    >
                      <span>{emptyState.action.label}</span>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              </div>
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  }

  return (
    <Select.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <Select.Trigger
        disabled={disabled}
        aria-label={ariaLabel ?? placeholder}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid || undefined}
        className={cn(
          "field-input group flex items-center justify-between text-left data-[placeholder]:text-muted-soft",
          triggerClassName,
          className,
        )}
      >
        <Select.Value placeholder={placeholder}>{selectedLabel}</Select.Value>
        <Select.Icon className="text-muted transition-transform group-data-[state=open]:rotate-180">
          <ChevronDown className="size-4" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={8}
          className={cn(
            "overlay-surface z-9999 w-(--radix-select-trigger-width) overflow-hidden p-2",
            contentClassName,
          )}
        >
          <Select.Viewport className="max-h-70 space-y-1 overscroll-contain">
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className={cn(
                  "group/item relative flex min-w-0 cursor-pointer select-none items-start gap-3 rounded-[var(--radius-sm)] border border-transparent px-3 py-3 text-sm text-foreground outline-none hover:border-primary/20 hover:bg-primary-soft data-[highlighted]:bg-primary-soft data-[state=checked]:border-primary/20 data-[state=checked]:bg-primary-soft data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
                  itemClassName,
                )}
              >
                <span
                  className={
                    showSelectionIndicator
                      ? "flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary"
                      : "hidden"
                  }
                >
                  <Select.ItemIndicator>
                    <Check className="size-3.5" />
                  </Select.ItemIndicator>
                </span>
                <div className="min-w-0 flex-1">
                  <Select.ItemText asChild>
                    <span className="block truncate">{option.label}</span>
                  </Select.ItemText>
                  {option.description ? (
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {option.description}
                    </span>
                  ) : null}
                </div>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

function SearchableSelectField({
  value,
  onValueChange,
  placeholder,
  selectedLabel,
  options,
  disabled,
  className,
  contentClassName,
  triggerClassName,
  itemClassName,
  showSelectionIndicator,
  ariaLabel,
  ariaDescribedBy,
  ariaInvalid,
}: Omit<RadixSelectProps, "emptyState" | "searchable">) {
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const selected = options.find((option) => option.value === value) ?? null;

  return (
    <Combobox.Root
      items={options}
      value={selected}
      inputValue={inputValue}
      onInputValueChange={setInputValue}
      onValueChange={(option) => {
        if (option) onValueChange(option.value);
        setOpen(false);
        setInputValue("");
      }}
      itemToStringLabel={(option) => `${option.label} ${option.description ?? ""}`}
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setInputValue("");
      }}
      disabled={disabled}
      autoHighlight={false}
    >
      <Combobox.Trigger
        type="button"
        aria-label={ariaLabel ?? placeholder}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid || undefined}
        className={cn(
          "field-input group flex items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-60",
          triggerClassName,
          className,
        )}
      >
        <span className="min-w-0 truncate">{selected?.label ?? selectedLabel ?? placeholder}</span>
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
            className={cn(
              "overlay-surface w-(--anchor-width) max-w-[calc(100vw-2rem)] space-y-2 p-3 outline-none",
              contentClassName,
            )}
          >
            <label className="sr-only" htmlFor={inputId}>
              Cari {placeholder.toLocaleLowerCase()}
            </label>
            <Combobox.InputGroup className="filter-search-control">
              <Search size={16} aria-hidden="true" className="size-4 shrink-0" />
              <Combobox.Input
                id={inputId}
                className="filter-search-input"
                placeholder={`Cari ${placeholder.toLocaleLowerCase()}`}
              />
            </Combobox.InputGroup>
            <Combobox.Empty>
              <p className="px-3 py-3 text-sm text-muted">
                {inputValue ? "Tidak ada pilihan yang cocok." : "Belum ada pilihan."}
              </p>
            </Combobox.Empty>
            <Combobox.List className="max-h-64 space-y-1 overflow-y-auto overscroll-contain outline-none">
              {(option: RadixSelectOption) => (
                <Combobox.Item
                  key={option.value}
                  value={option}
                  disabled={option.disabled}
                  className={cn(
                    "group/item relative flex min-w-0 cursor-pointer select-none items-start gap-3 rounded-[var(--radius-sm)] border border-transparent px-3 py-2.5 text-sm text-foreground outline-none hover:border-primary/20 hover:bg-primary-soft data-[highlighted]:bg-primary-soft data-[selected]:border-primary/20 data-[selected]:bg-primary-soft data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
                    itemClassName,
                  )}
                >
                  <span
                    className={
                      showSelectionIndicator
                        ? "flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary"
                        : "hidden"
                    }
                  >
                    <Combobox.ItemIndicator>
                      <Check className="size-3.5" />
                    </Combobox.ItemIndicator>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{option.label}</span>
                    {option.description ? (
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {option.description}
                      </span>
                    ) : null}
                  </span>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
