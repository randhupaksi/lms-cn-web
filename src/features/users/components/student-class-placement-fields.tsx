"use client";

import { RadixSelectField } from "@/components/ui/radix-select";
import type { ClassGroup, ClassMajor } from "@/types/lms";
import { ClassGroupPicker } from "./class-group-picker";

type StudentClassPlacementFieldsProps = {
  majorId: string;
  classGroupId: string;
  majors: ClassMajor[];
  classGroups: ClassGroup[];
  onMajorChange: (value: string) => void;
  onClassGroupChange: (value: string) => void;
  majorLoading?: boolean;
  majorLoadError?: boolean;
  classGroupsLoading?: boolean;
  classGroupsLoadError?: boolean;
  onRetryMajors?: () => void;
  onRetryClassGroups?: () => void;
  majorFieldError?: string;
  classGroupFieldError?: string;
  preserveCurrentInactiveMajor?: boolean;
  disabled?: boolean;
};

export function StudentClassPlacementFields({
  majorId,
  classGroupId,
  majors,
  classGroups,
  onMajorChange,
  onClassGroupChange,
  majorLoading = false,
  majorLoadError = false,
  classGroupsLoading = false,
  classGroupsLoadError = false,
  onRetryMajors,
  onRetryClassGroups,
  majorFieldError,
  classGroupFieldError,
  preserveCurrentInactiveMajor = false,
  disabled = false,
}: StudentClassPlacementFieldsProps) {
  const selectedMajor = majors.find((major) => major.id === majorId);
  const activeMajorIDs = new Set(
    majors.filter((major) => major.is_active).map((major) => major.id),
  );
  const availableClasses = classGroups.filter((classGroup) => {
    if (preserveCurrentInactiveMajor && classGroup.id === classGroupId) return true;
    return !classGroup.major_id || activeMajorIDs.has(classGroup.major_id);
  });
  const filteredClasses = majorId
    ? selectedMajor?.is_active === false
      ? availableClasses.filter((classGroup) => classGroup.id === classGroupId)
      : availableClasses.filter((classGroup) => classGroup.major_id === majorId)
    : availableClasses;
  const visibleMajors = majors
    .filter(
      (major) =>
        major.is_active ||
        (preserveCurrentInactiveMajor && major.id === majorId),
    )
    .map((major) => ({
      value: major.id,
      label: `${major.code} · ${major.name}${major.is_active ? "" : " · Nonaktif"}`,
    }));

  return (
    <div className="grid min-w-0 gap-4 md:col-span-2 md:grid-cols-2">
      <div className="field-label min-w-0">
        <span>Jurusan</span>
        <RadixSelectField
          value={majorId}
          onValueChange={(nextMajorId) => {
            const currentClass = classGroups.find(
              (classGroup) => classGroup.id === classGroupId,
            );
            onMajorChange(nextMajorId);
            if (currentClass && currentClass.major_id !== nextMajorId) {
              onClassGroupChange("");
            }
          }}
          placeholder={majorLoading ? "Memuat jurusan…" : "Pilih jurusan"}
          options={visibleMajors}
          disabled={disabled || majorLoading || majorLoadError}
          ariaInvalid={Boolean(majorFieldError)}
          searchable
          emptyState={{
            title: "Belum ada jurusan aktif",
            description: "Tambahkan atau aktifkan jurusan di Kelola Struktur.",
          }}
        />
        {selectedMajor?.is_active === false ? (
          <span className="text-xs text-warning" role="status">
            Jurusan nonaktif hanya dapat dipertahankan pada kelas yang sudah ditempati.
          </span>
        ) : (
          <span className="text-xs text-muted">
            Pilihan ini menyaring kelas; penempatan siswa tetap mengikuti kelas yang dipilih.
          </span>
        )}
        {majorLoadError ? (
          <span className="text-sm text-danger" role="alert">
            Daftar jurusan belum dapat dimuat. {onRetryMajors ? (
              <button
                type="button"
                className="font-semibold underline underline-offset-4"
                onClick={onRetryMajors}
              >
                Coba lagi
              </button>
            ) : null}
          </span>
        ) : null}
        {majorFieldError ? (
          <span className="text-sm text-danger" role="alert">
            {majorFieldError}
          </span>
        ) : null}
      </div>
      <div className="min-w-0">
        <ClassGroupPicker
          value={classGroupId}
          classGroups={filteredClasses}
          onChange={(nextClassGroupId) => {
            const selectedClass = classGroups.find(
              (classGroup) => classGroup.id === nextClassGroupId,
            );
            onClassGroupChange(nextClassGroupId);
            onMajorChange(selectedClass?.major_id ?? "");
          }}
          disabled={disabled || majorLoadError}
          loading={classGroupsLoading || majorLoading}
          loadError={classGroupsLoadError}
          onRetry={onRetryClassGroups}
          clearable
          fieldError={
            classGroupFieldError !== majorFieldError
              ? classGroupFieldError
              : undefined
          }
        />
        {majorId && selectedMajor?.is_active !== false && !filteredClasses.length ? (
          <p className="mt-2 text-xs text-muted" role="status">
            Belum ada kelas aktif untuk jurusan dan tahun ajaran yang dapat dipilih ini.
          </p>
        ) : null}
      </div>
    </div>
  );
}
