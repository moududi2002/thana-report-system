// apps/web/src/lib/queries.ts
"use client";

import type { MeDto, ReportDto, ReportSummaryDto, ThanaDto, TripOptionDto, UserDto } from "@repo/contracts";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

export const useMe = () =>
  useQuery({
    queryKey: ["me"],
    queryFn: () => api<MeDto>("/auth/me"),
    staleTime: 60_000,
    retry: false,
  });

export const useThanas = (includeInactive = false) =>
  useQuery({
    queryKey: ["thanas", includeInactive],
    queryFn: () => api<ThanaDto[]>(`/thanas${includeInactive ? "?includeInactive=true" : ""}`),
  });

export const useUsers = (enabled = true) =>
  useQuery({
    queryKey: ["users"],
    queryFn: () => api<UserDto[]>("/users"),
    enabled,
  });

export interface ReportFilters {
  year?: number;
  status?: string;
}

export const useReports = (filters: ReportFilters) =>
  useQuery({
    queryKey: ["reports", filters],
    queryFn: () => {
      const p = new URLSearchParams();
      if (filters.year) p.set("year", String(filters.year));
      if (filters.status) p.set("status", filters.status);
      const qs = p.toString();
      return api<ReportSummaryDto[]>(`/reports${qs ? `?${qs}` : ""}`);
    },
  });

export const useReport = (id: string) =>
  useQuery({
    queryKey: ["report", id],
    queryFn: () => api<ReportDto>(`/reports/${id}`),
    staleTime: Infinity,
    refetchOnMount: "always",
  });

export const useTripOptions = () =>
  useQuery({
    queryKey: ["trip-options"],
    queryFn: () => api<TripOptionDto[]>("/trip-options"),
    staleTime: 15_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
