// packages/contracts/src/report.ts
export type RegistryValueType = "int" | "decimal" | "percent" | "date" | "text" | "longtext";
export type RegistryKind = "input" | "meta" | "dynamic";
export type RegistryBind = "thanaName" | "sessionLabel" | "monthName";

export interface RegistryCell {
  /** "পেজ:k", যেমন "1:31"; template-এর data-p ও data-k থেকে */
  key: string;
  page: number;
  k: number;
  table: number;
  row: number;
  col: number;
  colspan: number;
  rowspan: number;
  kind: RegistryKind;
  section: number;
  bind?: RegistryBind;
  prefix?: string;
  valueType?: RegistryValueType;
  decimals?: number;
  rowLabel?: string;
  colPath?: string[];
  sample: string;
  flags: string[];
}

export interface RegistryStat {
  page: number;
  table: number;
  total: number;
  labels: number;
  input: number;
  meta: number;
  dynamic: number;
  numericNotInput: string[];
}

export interface Registry {
  source: string;
  pages: Record<string, RegistryCell[]>;
  cover: { className: string; sample: string }[];
  stats: RegistryStat[];
}