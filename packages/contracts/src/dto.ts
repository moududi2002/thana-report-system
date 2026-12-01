// packages/contracts/src/dto.ts
import type { Role } from "./enums";

export interface ThanaDto {
  id: string;
  branchId: string;
  code: number;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserDto {
  id: string;
  username: string;
  email: string | null;
  name: string;
  role: Role;
  thanaId: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface MeDto {
  id: string;
  username: string;
  name: string;
  email: string | null;
  role: Role;
  branchId: string;
  thanaId: string | null;
  thana: { id: string; code: number; name: string } | null;
  branch: { id: string; name: string };
}

export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  issues?: { path: string; message: string }[];
}