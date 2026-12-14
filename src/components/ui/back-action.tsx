"use client";

import type { ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type BackActionProps = {
  onBack?: () => void;
  className?: string;
  variant?: ComponentProps<typeof Button>["variant"];
};

export function BackAction({ onBack, className, variant = "secondary" }: BackActionProps) {
  const router = useRouter();

  return (
    <Button
      className={cn("w-fit", className)}
      variant={variant}
      onClick={onBack ?? (() => router.back())}
    >
      <ArrowLeft aria-hidden="true" size={16} />
      Kembali
    </Button>
  );
}
