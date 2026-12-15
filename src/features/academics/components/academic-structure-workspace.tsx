"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api-error";
import { downloadAcademicStructureTemplate } from "@/services/academic-workbooks.service";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import {
  WorkbookActionButtons,
  WorkbookErrorLog,
  WorkbookFileField,
  WorkbookImportDialog,
  workbookIssuesFromError,
  validateXlsxFile,
  type WorkbookIssue,
} from "@/components/ui/workbook-import";
import { AcademicYearPanel } from "@/features/academics/components/academic-year-panel";
import { ClassMajorManager } from "@/features/academics/components/class-major-manager";
import { useImportAcademicStructureWorkbook } from "@/features/academics/use-academics";
import {
  StructureManager,
  type AcademicCategory as LegacyAcademicCategory,
} from "@/features/academics/components/structure-manager";

export type AcademicStructureCategory = "majors" | "classes" | "subjects";

const categories: { id: AcademicStructureCategory; label: string }[] = [
  { id: "majors", label: "Jurusan" },
  { id: "classes", label: "Kelas" },
  { id: "subjects", label: "Mata Pelajaran" },
];

export function AcademicStructureWorkspace({
  category,
  onCategoryChange,
  onOpenClassGroup,
}: {
  category: AcademicStructureCategory;
  onCategoryChange: (category: AcademicStructureCategory) => void;
  onOpenClassGroup?: (classGroupId: string) => void;
}) {
  const actorRole = useAuth().user?.role;
  const { success: notifySuccess, error: notifyError } = useToast();
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [selectedWorkbook, setSelectedWorkbook] = useState<File | null>(null);
  const [importFeedback, setImportFeedback] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [fileError, setFileError] = useState("");
  const [importIssues, setImportIssues] = useState<WorkbookIssue[]>([]);
  const importWorkbook = useImportAcademicStructureWorkbook();
  const canManageMajors = actorRole === "admin" || actorRole === "superadmin";
  const activeCategory: AcademicStructureCategory =
    actorRole && category === "majors" && !canManageMajors ? "classes" : category;
  const legacyCategory: LegacyAcademicCategory =
    activeCategory === "classes" ? "classes" : "subjects";

  useEffect(() => {
    if (activeCategory !== category) onCategoryChange(activeCategory);
  }, [activeCategory, category, onCategoryChange]);

  async function handleDownloadTemplate() {
    setDownloadingTemplate(true);
    try {
      await downloadAcademicStructureTemplate();
      notifySuccess("Template struktur akademik berhasil diunduh.");
    } catch (error) {
      notifyError(getApiErrorMessage(error, "Template struktur akademik belum dapat diunduh."));
    } finally {
      setDownloadingTemplate(false);
    }
  }

  async function handleImportWorkbook() {
    if (!selectedWorkbook) return;
    const validationError = validateXlsxFile(selectedWorkbook);
    if (validationError) {
      setFileError(validationError);
      notifyError(validationError);
      return;
    }
    setFileError("");
    setImportIssues([]);
    setImportFeedback("");
    try {
      const result = await importWorkbook.mutateAsync(selectedWorkbook);
      const message =
        `Impor selesai: ${result.majors_created} jurusan baru, ${result.classes_created} kelas baru, ${result.subjects_created} mata pelajaran baru. Baris yang sudah sama dilewati: ${result.majors_skipped} jurusan, ${result.classes_skipped} kelas, ${result.subjects_skipped} mata pelajaran.`;
      setImportFeedback(message);
      notifySuccess(message);
      setSelectedWorkbook(null);
      setImportOpen(false);
    } catch (error) {
      const message = getApiErrorMessage(error, "Workbook struktur akademik belum dapat diimpor.");
      setFileError(message);
      setImportIssues(workbookIssuesFromError(error, message));
      notifyError(message);
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Template struktur akademik</h2>
          <p className="mt-1 text-sm text-muted">Satu workbook berisi sheet Jurusan, Kelas, dan Mata Pelajaran.</p>
        </div>
        <WorkbookActionButtons
          onTemplate={() => void handleDownloadTemplate()}
          onImport={() => {
            setSelectedWorkbook(null);
            setFileError("");
            setImportIssues([]);
            setImportFeedback("");
            setImportOpen(true);
          }}
          templatePending={downloadingTemplate}
          importPending={importWorkbook.isPending}
          importPendingLabel="Mengimpor workbook…"
        />
      </div>
      {importFeedback ? <p className="text-sm text-success" role="status">{importFeedback}</p> : null}
      {importOpen ? (
        <WorkbookImportDialog
          id="academic-structure-workbook-import"
          eyebrow="Akademik · workbook"
          title="Impor struktur akademik"
          description="Workbook berisi sheet Jurusan, Kelas, dan Mata Pelajaran. Server memeriksa semua baris sebelum menyimpan; jika ada konflik, seluruh workbook ditolak."
          onClose={() => {
            if (!importWorkbook.isPending) setImportOpen(false);
          }}
          pending={importWorkbook.isPending}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setImportOpen(false)} disabled={importWorkbook.isPending}>Batal</Button>
              <Button type="button" onClick={() => void handleImportWorkbook()} disabled={!selectedWorkbook || importWorkbook.isPending}>
                {importWorkbook.isPending ? "Mengimpor…" : "Impor struktur"}
              </Button>
            </>
          }
        >
          <WorkbookFileField
            id="academic-structure-workbook-file"
            label="File struktur akademik"
            file={selectedWorkbook ?? undefined}
            error={fileError}
            disabled={importWorkbook.isPending}
            onFileChange={(file, error) => {
              setSelectedWorkbook(file ?? null);
              setFileError(error);
              setImportIssues([]);
              setImportFeedback("");
              if (error) notifyError(error);
            }}
          />
          <WorkbookErrorLog issues={importIssues} />
        </WorkbookImportDialog>
      ) : null}
      <div className="view-switcher" role="group" aria-label="Struktur akademik">
        {categories.filter((item) => canManageMajors || item.id !== "majors").map((item) => (
          <button
            key={item.id}
            type="button"
            className={activeCategory === item.id ? "view-switcher-active" : ""}
            aria-pressed={activeCategory === item.id}
            onClick={() => onCategoryChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {activeCategory === "majors" && canManageMajors ? <ClassMajorManager /> : null}
      {activeCategory !== "majors" ? (
        <>
          <StructureManager
            category={legacyCategory}
            onOpenClassGroup={onOpenClassGroup}
          />
          {activeCategory === "subjects" ? <AcademicYearPanel /> : null}
        </>
      ) : null}
    </section>
  );
}
