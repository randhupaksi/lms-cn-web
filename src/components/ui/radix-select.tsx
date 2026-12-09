"use client";

import * as Select from "@radix-ui/react-select";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import Link, { type LinkProps } from "next/link";
import type { Route } from "next";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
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
  emptyState?: RadixSelectEmptyState | null;
};

export function RadixSelectField({
  value,
  onValueChange,
  placeholder,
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
}: RadixSelectProps) {
  const [emptyOpen, setEmptyOpen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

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
        <Select.Value placeholder={placeholder} />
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
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary">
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
