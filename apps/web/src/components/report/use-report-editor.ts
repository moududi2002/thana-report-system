// apps/web/src/components/report/use-report-editor.ts
"use client";

import type { ExpenseItemDto, ReportDto } from "@repo/contracts";
import { calculate, customExpenseTotal, expenseExtraValues, REPORT_FORMULAS } from "@repo/validation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";

export type SaveState = "saved" | "dirty" | "saving" | "error";

const FORMULA_KEYS = new Set(Object.keys(REPORT_FORMULAS));

/** নাম-ছাড়া সারি সার্ভারে পাঠানো/মোটে ধরা হয় না; টাকা ফাঁকা থাকলে ০ */
const effectiveItems = (items: ExpenseItemDto[]): ExpenseItemDto[] =>
  items
    .filter((i) => i.label.trim() !== "")
    .map((i) => ({ label: i.label.trim(), amount: i.amount === "" ? "0" : i.amount }));

/** স্থানীয় ইনপুট + একই সূত্র-ইঞ্জিনে তাৎক্ষণিক গণনা + স্বয়ংক্রিয় সংরক্ষণ (৯০০ms পর) */
export function useReportEditor(report: ReportDto | undefined) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [expenseItems, setExpenseItemsState] = useState<ExpenseItemDto[]>([]);
  const [state, setState] = useState<SaveState>("saved");
  const [invalidKeys, setInvalidKeys] = useState<Set<string>>(new Set());

  const loadedFor = useRef<string | undefined>(undefined);
  const baseUpdatedAt = useRef("");
  const dirtyValues = useRef<Record<string, string>>({});
  const dirtyOverrides = useRef<Record<string, string | null>>({});
  const dirtyItems = useRef(false);
  const itemsRef = useRef<ExpenseItemDto[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inflight = useRef(false);
  const reportId = report?.id;

  // রিপোর্ট প্রথমবার এলে স্থানীয় অবস্থা বসাই
  useEffect(() => {
    if (!report || loadedFor.current === report.id) return;
    loadedFor.current = report.id;
    baseUpdatedAt.current = report.updatedAt;
    setInputs(report.inputs);
    setOverrides(report.overrides);
    itemsRef.current = report.expenseItems;
    setExpenseItemsState(report.expenseItems);
  }, [report]);

  const hasDirty = () =>
    Object.keys(dirtyValues.current).length > 0 ||
    Object.keys(dirtyOverrides.current).length > 0 ||
    dirtyItems.current;

  const flush = useCallback(async (): Promise<void> => {
    if (!reportId || inflight.current) return;
    if (!hasDirty()) {
      setState("saved");
      return;
    }
    const values = dirtyValues.current;
    const ovr = dirtyOverrides.current;
    const sendItems = dirtyItems.current;
    dirtyValues.current = {};
    dirtyOverrides.current = {};
    dirtyItems.current = false;
    inflight.current = true;
    setState("saving");
    try {
      const res = await api<ReportDto>(`/reports/${reportId}`, {
        method: "PATCH",
        body: {
          values,
          overrides: ovr,
          baseUpdatedAt: baseUpdatedAt.current,
          ...(sendItems ? { expenseItems: effectiveItems(itemsRef.current) } : {}),
        },
      });
      baseUpdatedAt.current = res.updatedAt;
      inflight.current = false;
      setInvalidKeys(new Set());
      if (hasDirty()) {
        setState("dirty");
        void flush();
      } else setState("saved");
    } catch (err) {
      inflight.current = false;
      dirtyValues.current = { ...values, ...dirtyValues.current };
      dirtyOverrides.current = { ...ovr, ...dirtyOverrides.current };
      if (sendItems) dirtyItems.current = true;
      setState("error");
      if (err instanceof ApiError && err.issues) setInvalidKeys(new Set(err.issues.map((i) => i.path)));
      toast.error(err instanceof ApiError ? err.message : "সংরক্ষণ করা যায়নি");
    }
  }, [reportId]);

  const schedule = useCallback(() => {
    setState("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 900);
  }, [flush]);

  const setValue = useCallback(
    (key: string, raw: string) => {
      setInputs((p) => ({ ...p, [key]: raw }));
      dirtyValues.current[key] = raw;
      schedule();
    },
    [schedule],
  );

  const setOverride = useCallback(
    (key: string, raw: string | null) => {
      setOverrides((p) => {
        const next = { ...p };
        if (raw === null) delete next[key];
        else next[key] = raw;
        return next;
      });
      dirtyOverrides.current[key] = raw;
      schedule();
    },
    [schedule],
  );

  const setExpenseItems = useCallback(
    (next: ExpenseItemDto[]) => {
      itemsRef.current = next;
      setExpenseItemsState(next);
      dirtyItems.current = true;
      schedule();
    },
    [schedule],
  );

  const saveNow = useCallback(() => {
    clearTimeout(timer.current);
    void flush();
  }, [flush]);

  // পাতা ছাড়ার সময় বাকি পরিবর্তন সংরক্ষণ ও সতর্কবার্তা
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (hasDirty() || inflight.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      clearTimeout(timer.current);
      if (hasDirty()) void flush();
    };
  }, [flush]);

  const effective = useMemo(() => effectiveItems(expenseItems), [expenseItems]);

  const calc = useMemo(
    () =>
      calculate({
        values: { ...inputs, ...expenseExtraValues(effective) },
        formulas: REPORT_FORMULAS,
        overrides,
      }),
    [inputs, overrides, effective],
  );

  return {
    values: calc.values,
    overriddenKeys: useMemo(() => new Set(calc.overridden), [calc.overridden]),
    formulaKeys: FORMULA_KEYS,
    invalidKeys,
    expenseItems,
    expenseTotal: customExpenseTotal(effective),
    state,
    setValue,
    setOverride,
    setExpenseItems,
    saveNow,
  };
}