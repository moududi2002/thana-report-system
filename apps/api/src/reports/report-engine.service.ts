// apps/api/src/reports/report-engine.service.ts
import { Injectable } from "@nestjs/common";
import type { RegistryCell } from "@repo/contracts";
import { loadRegistry } from "@repo/report-template";
import {
  calculate,
  normalizeInput,
  REPORT_FORMULAS,
  type CalcResult,
  type NormalizeResult,
  type ReportValues,
} from "@repo/validation";

/** template-রেজিস্ট্রি ও সূত্র-ইঞ্জিনের একমাত্র প্রবেশপথ */
@Injectable()
export class ReportEngineService {
  /** কী → ইনপুট ঘর (শুধু রেজিস্ট্রির "input") */
  private readonly inputs = new Map<string, RegistryCell>();

  constructor() {
    for (const cells of Object.values(loadRegistry().pages)) {
      for (const c of cells) if (c.kind === "input") this.inputs.set(c.key, c);
    }
  }

  isInput(key: string): boolean {
    return this.inputs.has(key);
  }

  isFormula(key: string): boolean {
    return key in REPORT_FORMULAS;
  }

    finalize(data: ReportValues, overrides: ReportValues, extra: ReportValues = {}): CalcResult {
    return calculate({ values: { ...data, ...extra }, formulas: REPORT_FORMULAS, overrides });
  }

  normalize(key: string, raw: string): NormalizeResult {
    const cell = this.inputs.get(key);
    if (!cell) return { ok: false, value: raw, error: "অজানা ঘর" };
    return normalizeInput(cell.valueType ?? "int", raw, cell.decimals ?? 0);
  }

  private numericKeys?: string[];

  /** শাখা-সমষ্টির জন্য: সংখ্যাভিত্তিক ইনপুট ঘরের কী (সূত্র-ঘর বাদে) */
  numericInputKeys(): string[] {
    this.numericKeys ??= [...this.inputs.values()]
      .filter((c) => ["int", "decimal", "percent"].includes(c.valueType ?? "int") && !(c.key in REPORT_FORMULAS))
      .map((c) => c.key);
    return this.numericKeys;
  }
}
