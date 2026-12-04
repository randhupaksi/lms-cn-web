"use client";

import { Button } from "@/components/ui/button";

export function SessionRecoveryPanel({
  message,
  actionLabel,
  pending,
  onRetry,
}: {
  message: string;
  actionLabel: string;
  pending: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      className="state-panel mx-auto flex max-w-xl flex-col items-center gap-4 px-6 py-8 text-center"
      role="alert"
      aria-live="assertive"
    >
      <p className="text-sm leading-6 text-foreground">{message}</p>
      <Button type="button" onClick={onRetry} disabled={pending}>
        {pending ? "Mencoba kembali." : actionLabel}
      </Button>
    </div>
  );
}
