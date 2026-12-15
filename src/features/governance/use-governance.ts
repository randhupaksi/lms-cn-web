"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import * as service from "@/services/governance.service";
import {
  listAcademicYears,
  listClassGroups,
} from "@/services/academics.service";

const root = ["governance"] as const;
function retryGovernanceRead(failureCount: number, error: unknown) {
  if (axios.isAxiosError(error) && error.response?.status === 403) return false;
  return failureCount < 1;
}
export function useGovernanceOverview() {
  return useQuery({
    queryKey: [...root, "overview"],
    queryFn: service.getOverview,
    refetchInterval: 60_000,
  });
}
export function useQuality() {
  return useQuery({
    queryKey: [...root, "quality"],
    queryFn: service.getQuality,
    retry: retryGovernanceRead,
  });
}
export function useReadiness(params: {
  page?: number;
  search?: string;
  per_page?: number;
}) {
  return useQuery({
    queryKey: [...root, "exams", params],
    queryFn: () => service.getExams(params),
    retry: retryGovernanceRead,
  });
}
export function useAgenda(from: string, to: string) {
  return useQuery({
    queryKey: [...root, "agenda", from, to],
    queryFn: () => service.getAgenda(from, to),
  });
}
export function useSchoolSettings() {
  return useQuery({
    queryKey: [...root, "settings"],
    queryFn: service.getSettings,
  });
}
export function useSettingHistory() {
  return useQuery({
    queryKey: [...root, "history"],
    queryFn: service.getSettingHistory,
  });
}
export function useSchoolReports(params: service.ReportFilter) {
  return useQuery({
    queryKey: [...root, "reports", params],
    queryFn: () => service.getReports(params),
    retry: retryGovernanceRead,
  });
}
export function useSystemReport(params: service.SystemReportFilter) {
  return useQuery({
    queryKey: [...root, "system-report", params],
    queryFn: () => service.getSystemReport(params),
    retry: retryGovernanceRead,
  });
}
export function useReportFilters(enabled = true) {
  return {
    years: useQuery({
      queryKey: ["academic-years"],
      queryFn: listAcademicYears,
      enabled,
    }),
    classes: useQuery({
      queryKey: ["class-groups"],
      queryFn: () => listClassGroups(),
      enabled,
    }),
  };
}
function useGovernanceMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all(
        [
          root,
          ["school-profile"],
          ["exams"],
          ["dashboard-summary"],
          ["dashboard-insights"],
        ].map((queryKey) => client.invalidateQueries({ queryKey })),
      );
    },
  });
}
export const useSaveSchoolSettings = () =>
  useGovernanceMutation(service.saveSettings);
export function useExportSchoolReports() {
  return useMutation({
    mutationFn: service.exportReports,
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "citra-negara-course-report.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
}
export function useExportSystemReport() {
  return useMutation({
    mutationFn: service.exportSystemReportWorkbook,
  });
}
