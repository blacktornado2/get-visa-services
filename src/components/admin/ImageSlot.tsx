"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";

export function ImageSlot({
  label,
  value,
  prefix,
  onChange,
}: {
  label: string;
  value: string | null;
  prefix: string;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const blob = await upload(`${prefix}/${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/blob/upload",
      });
      onChange(blob.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">{label}</span>
      {value && <img src={value} alt="" className="mt-2 h-28 w-full rounded-btn object-cover" />}
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
        className="mt-2 w-full text-sm text-foreground-secondary"
      />
      {busy && <p className="text-xs text-foreground-secondary">Uploading…</p>}
      {error && <p className="text-xs text-difficulty-hard">{error}</p>}
    </div>
  );
}
