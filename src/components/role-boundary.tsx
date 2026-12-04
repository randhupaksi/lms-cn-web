"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/providers/auth-provider";
import { PermissionDeniedState } from "@/components/data-state";
import type { UserRole } from "@/types/api";
import { navigation } from "@/components/app-navigation";

export function RoleBoundary({
  allow,
  children,
}: Readonly<{ allow: UserRole[]; children: ReactNode }>) {
  const { user } = useAuth();
  if (!user || !allow.includes(user.role))
    return <PermissionDeniedState />;
  return children;
}

function rolesForRoute(pathname: string): UserRole[] | null {
  const roles = (Object.keys(navigation) as UserRole[]).filter((role) =>
    navigation[role].some(({ href }) => {
      const path = String(href);
      return pathname === path || pathname.startsWith(`${path}/`);
    }),
  );
  if (roles.length) return roles;
  if (/^\/student\/(attempts|receipts)(\/|$)/.test(pathname)) return ["student"];
  return null;
}

export function RoleRouteBoundary({
  pathname,
  children,
}: Readonly<{ pathname: string; children: ReactNode }>) {
  const { user } = useAuth();
  const allow = rolesForRoute(pathname);
  if (allow && (!user || !allow.includes(user.role)))
    return <PermissionDeniedState />;
  return children;
}
