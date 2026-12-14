"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { RoleBoundary } from "@/components/role-boundary";
import { UserCreateForm } from "@/features/users/components/user-create-form";
import { UserDirectory } from "@/features/users/components/user-directory";
import { UserWorkbookActions } from "@/features/users/components/user-workbook-actions";
import { PageHeader } from "@/components/ui/page-header";
import { UsersRound, Plus } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";

export default function UsersPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Memuat direktori pengguna…</p>}>
      <UsersPageContent />
    </Suspense>
  );
}

function UsersPageContent() {
  const [editorOpen, setEditorOpen] = useState(false);
  const [directoryFilters, setDirectoryFilters] = useState({ search: "", role: "" });
  const actorRole = useAuth().user?.role;
  const targetClassGroupId = useSearchParams().get("targetClassGroupId") ?? "";
  return (
    <RoleBoundary allow={["superadmin", "admin"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Identitas & akses"
          title="Pengguna"
          description={actorRole === "admin" ? "Kelola akun Kepala Sekolah, Guru, Siswa, Admin, dan Kurikulum dalam satu direktori." : "Kelola akun Guru dan Siswa dalam satu direktori."}
          icon={UsersRound}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <UserWorkbookActions
                scope="managed"
                search={directoryFilters.search}
                role={directoryFilters.role || undefined}
              />
              <Button
                id="user-editor-trigger"
                aria-haspopup="dialog"
                aria-expanded={editorOpen}
                aria-controls={editorOpen ? "user-editor" : undefined}
                onClick={() => setEditorOpen(true)}
              >
                <Plus aria-hidden="true" size={17} /> Tambah pengguna
              </Button>
            </div>
          }
        />
        {editorOpen ? (
          <UserCreateForm onClose={() => setEditorOpen(false)} />
        ) : null}
        <UserDirectory
          onFiltersChange={setDirectoryFilters}
          targetClassGroupId={targetClassGroupId}
        />
      </div>
    </RoleBoundary>
  );
}
