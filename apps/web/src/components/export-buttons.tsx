// apps/web/src/components/export-buttons.tsx
"use client";

import { Button } from "@repo/ui";
import { useState } from "react";
import { LuFileSpreadsheet, LuFileText } from "react-icons/lu";
import { toast } from "sonner";

/** Content-Disposition থেকে ফাইলের নাম (বাংলা নামসহ) */
function filenameOf(res: Response, fallback: string): string {
  const cd = res.headers.get("content-disposition") ?? "";
  const star = /filename\*=UTF-8''([^;]+)/i.exec(cd);
  if (star?.[1]) return decodeURIComponent(star[1]);
  const plain = /filename="([^"]+)"/i.exec(cd);
  return plain?.[1] ?? fallback;
}

/** PDF ও Excel নামানোর বাটন; path যেমন "/reports/<id>/export" */
export function ExportButtons({ path }: { path: string }) {
  const [busy, setBusy] = useState<"pdf" | "xlsx" | null>(null);

  async function download(format: "pdf" | "xlsx") {
    setBusy(format);
    try {
      const res = await fetch(`/api${path}?format=${format}`, { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
        const msg = Array.isArray(body?.message) ? body?.message.join(", ") : body?.message;
        toast.error(msg ?? "ফাইল তৈরি করা যায়নি");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filenameOf(res, `report.${format}`);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast.error("ফাইল নামানো যায়নি; সংযোগ দেখে আবার চেষ্টা করুন");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" loading={busy === "pdf"} disabled={busy !== null} onClick={() => download("pdf")}>
        {busy === "pdf" ? null : <LuFileText className="size-4" />} PDF
      </Button>
      <Button size="sm" variant="outline" loading={busy === "xlsx"} disabled={busy !== null} onClick={() => download("xlsx")}>
        {busy === "xlsx" ? null : <LuFileSpreadsheet className="size-4" />} Excel
      </Button>
    </div>
  );
}
