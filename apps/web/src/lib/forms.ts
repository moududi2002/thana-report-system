// apps/web/src/lib/forms.ts
type Issue = { path: ReadonlyArray<PropertyKey> | string; message: string };

/** Zod বা API-র issues থেকে { ফিল্ড: বার্তা } তৈরি */
export function toFieldErrors(issues: Issue[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key =
      typeof issue.path === "string"
        ? (issue.path.split(".")[0] ?? "_")
        : String(issue.path[0] ?? "_");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}