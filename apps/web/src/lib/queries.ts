// apps/web/src/lib/queries.ts
"use client";

import type { MeDto, ThanaDto, UserDto } from "@repo/contracts";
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