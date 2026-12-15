"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Route } from "next";
import Link from "next/link";
import { Tooltip } from "@base-ui/react/tooltip";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type ActionTone = "neutral" | "info" | "success" | "warning" | "danger";

const actionToneClass: Record<ActionTone, string> = {
  neutral: "",
  info: "row-action-info",
  success: "row-action-success",
  warning: "row-action-warning",
  danger: "row-action-danger",
};

function ActionTooltip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Tooltip.Root>
      {children}
      <Tooltip.Portal>
        <Tooltip.Positioner
          side="top"
          sideOffset={8}
          className="action-tooltip-positioner"
        >
          <Tooltip.Popup className="action-tooltip">{label}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function ActionButton({
  label,
  icon: Icon,
  pending = false,
  tone = "neutral",
  disabled,
  className,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  label: string;
  icon: LucideIcon;
  pending?: boolean;
  tone?: ActionTone;
}) {
  return (
    <ActionTooltip label={pending ? "Memproses…" : label}>
      <Tooltip.Trigger
        render={
          <Button variant="ghost" size="icon" disabled={disabled || pending} />
        }
        className={cn(
          "row-action",
          actionToneClass[tone],
          className,
        )}
        aria-label={label}
        aria-busy={pending || undefined}
        {...props}
      >
        {pending ? (
          <LoaderCircle
            size={16}
            aria-hidden="true"
            className="animate-spin"
          />
        ) : (
          <Icon size={16} aria-hidden="true" />
        )}
      </Tooltip.Trigger>
    </ActionTooltip>
  );
}

export function ActionLink<T extends string>({
  label,
  icon: Icon,
  href,
  tone = "neutral",
}: {
  label: string;
  icon: LucideIcon;
  href: Route<T>;
  tone?: ActionTone;
}) {
  return (
    <ActionTooltip label={label}>
      <Tooltip.Trigger
        render={<Link href={href} />}
        className={cn("row-action", actionToneClass[tone])}
        aria-label={label}
      >
        <Icon size={16} aria-hidden="true" />
      </Tooltip.Trigger>
    </ActionTooltip>
  );
}
