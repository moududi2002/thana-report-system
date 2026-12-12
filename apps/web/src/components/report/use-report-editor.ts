// apps/web/src/components/report/use-report-editor.ts
"use client";

import type { ExpenseItemDto, ReportDto, StaffEntryDto, TripEntryDto } from "@repo/contracts";
import { calculate, customExpenseTotal, expenseExtraValues, REPORT_FORMULAS } from "@repo/validation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";

export type SaveState = "saved" | "dirty" | "saving" | "error";

/** ফর্মে ব্যবহৃত কর্মী সারি (থানা কোড কেবল দেখানোর জন্য, পাঠানো হয় না) */
export type StaffForm = Omit<StaffEntryDto, "thanaCode"> & { thanaCode?: number };
/** ফর্মে ব্যবহৃত সফরের সারি; অপশন বাছা না হলে আইডি ফাঁকা */
export type TripForm = Pick<TripEntryDto, "roleId" | "purposeId" | "days" | "times">;

export const emptyStaff = (): StaffForm => ({
  name: "", instCategory: "", instSubCategory: "", classYear: "", subject: "", responsibility: "",
  workerSince: "", sector: "", subSector: "", bloodGroup: "", district: "", upazila: "",
});

const FORMULA_KEYS = new Set(Object.keys(REPORT_FORMULAS));

/** নাম-ছাড়া সারি সার্ভারে পাঠানো/মোটে ধরা হয় না; টাকা ফাঁকা থাকলে ০ */
const effectiveItems = (items: ExpenseItemDto[]): ExpenseItemDto[] =>
  items
    .filter((i) => i.label.trim() !== "")
    .map((i) => ({ label: i.label.trim(), amount: i.amount === "" ? "0" : i.amount }));

const effectiveStaff = (rows: StaffForm[]): StaffForm[] =>
  rows.filter((r) => r.name.trim() !== "").map((r) => ({ ...r, name: r.name.trim() }));

const effectiveTrips = (rows: TripForm[]): TripForm[] => rows.filter((r) => r.roleId && r.purposeId);

/** স্থানীয় ইনপুট + একই সূত্র-ইঞ্জিনে তাৎক্ষণিক গণনা + স্বয়ংক্রিয় সংরক্ষণ (৯০০ms পর) */
export function useReportEditor(report: ReportDto | undefined) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [expenseItems, setExpenseItemsState] = useState<ExpenseItemDto[]>([]);
  const [staff, setStaffState] = useState<StaffForm[]>([]);
  const [trips, setTripsState] = useState<TripForm[]>([]);
  const [state, setState] = useState<SaveState>("saved");
  const [invalidKeys, setInvalidKeys] = useState<Set<string>>(new Set());

  const loadedFor = useRef<string | undefined>(undefined);
  const baseUpdatedAt = useRef("");
  const dirtyValues = useRef<Record<string, string>>({});
  const dirtyOverrides = useRef<Record<string, string | null>>({});
  const dirtyLists = useRef({ items: false, staff: false, trips: false });
  const itemsRef = useRef<ExpenseItemDto[]>([]);
  const staffRef = useRef<StaffForm[]>([]);
  const tripsRef = useRef<TripForm[]>([]);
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
    staffRef.current = report.staffEntries.map(({ thanaCode: _t, ...rest }) => rest);
    setStaffState(staffRef.current);
    tripsRef.current = report.tripEntries.map(({ roleId, purposeId, days, times }) => ({ roleId, purposeId, days, times }));
    setTripsState(tripsRef.current);
  }, [report]);

  const hasDirty = () =>
    Object.keys(dirtyValues.current).length > 0 ||
    Object.keys(dirtyOverrides.current).length > 0 ||
    dirtyLists.current.items ||
    dirtyLists.current.staff ||
    dirtyLists.current.trips;

  /** ত্রুটির পর বাকি থাকা পরিবর্তন আছে কি (পুনরায় চেষ্টা না করে থামার জন্য) */
  const dirtyAfterError = () => hasDirty();

  const flush = useCallback(async (): Promise<void> => {
    if (!reportId || inflight.current) return;
    if (!hasDirty()) {
      setState("saved");
      return;
    }
    const values = dirtyValues.current;
    const ovr = dirtyOverrides.current;
    const lists = { ...dirtyLists.current };
    dirtyValues.current = {};
    dirtyOverrides.current = {};
    dirtyLists.current = { items: false, staff: false, trips: false };
    inflight.current = true;
    setState("saving");
    try {
      const res = await api<ReportDto>(`/reports/${reportId}`, {
        method: "PATCH",
        body: {
          values,
          overrides: ovr,
          baseUpdatedAt: baseUpdatedAt.current,
          ...(lists.items ? { expenseItems: effectiveItems(itemsRef.current) } : {}),
          ...(lists.staff ? { staffEntries: effectiveStaff(staffRef.current) } : {}),
          ...(lists.trips ? { tripEntries: effectiveTrips(tripsRef.current) } : {}),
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
      dirtyLists.current = {
        items: lists.items || dirtyLists.current.items,
        staff: lists.staff || dirtyLists.current.staff,
        trips: lists.trips || dirtyLists.current.trips,
      };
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
      dirtyLists.current.items = true;
      schedule();
    },
    [schedule],
  );

  const setStaff = useCallback(
    (next: StaffForm[]) => {
      staffRef.current = next;
      setStaffState(next);
      dirtyLists.current.staff = true;
      schedule();
    },
    [schedule],
  );

  const setTrips = useCallback(
    (next: TripForm[]) => {
      tripsRef.current = next;
      setTripsState(next);
      dirtyLists.current.trips = true;
      schedule();
    },
    [schedule],
  );

  const saveNow = useCallback(() => {
    clearTimeout(timer.current);
    void flush();
  }, [flush]);

  /** বাকি পরিবর্তন সংরক্ষণ করে শেষ হওয়া পর্যন্ত অপেক্ষা; সব সংরক্ষিত হলে true */
  const saveAndWait = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current);
    for (let i = 0; i < 100; i++) {
      if (inflight.current) {
        await new Promise((r) => setTimeout(r, 100));
        continue;
      }
      if (!hasDirty()) return true;
      await flush();
      if (!hasDirty() && !inflight.current) return true;
      if (dirtyAfterError()) return false;
    }
    return false;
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
    staff,
    trips,
    state,
    setValue,
    setOverride,
    setExpenseItems,
    setStaff,
    setTrips,
    saveNow,
    saveAndWait,
  };
}
