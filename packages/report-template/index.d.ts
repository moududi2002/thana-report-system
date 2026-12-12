// packages/report-template/index.d.ts
import type { Registry } from "@repo/contracts";

export declare const templatePath: string;
export declare const registryPath: string;
export declare const fontsDir: string;
export declare function loadTemplate(): unknown;
export declare function loadRegistry(): Registry;