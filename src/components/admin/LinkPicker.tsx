"use client";

import type { LinkSetting } from "@/data/types";
import { linkSettingOrDefault } from "@/lib/link-settings";

export type PickerOption = { value: string; label: string };

// One related-content section's setting in /admin: "Automatic" (the site picks)
// or a hand-picked, ordered list. Unticking "Automatic" with nothing picked
// hides the section on the page.
export function LinkPicker({
  label,
  autoHint,
  setting,
  options,
  max,
  onChange,
}: {
  label: string;
  autoHint: string;
  setting: LinkSetting | undefined;
  options: PickerOption[];
  max?: number;
  onChange: (next: LinkSetting) => void;
}) {
  const { auto, picks } = linkSettingOrDefault(setting);
  const labelFor = new Map(options.map((o) => [o.value, o.label]));
  const available = options.filter((o) => !picks.includes(o.value));
  const full = max !== undefined && picks.length >= max;

  function setPicks(next: string[]) {
    onChange({ auto, picks: next });
  }

  function move(index: number, by: -1 | 1) {
    const next = [...picks];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setPicks(next);
  }

  return (
    <div className="rounded-btn border border-card-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">{label}</span>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => onChange({ auto: e.target.checked, picks })}
            className="h-4 w-4"
          />
          Automatic
        </label>
      </div>

      {auto ? (
        <p className="mt-2 text-sm text-foreground-secondary">{autoHint}</p>
      ) : (
        <div className="mt-3 space-y-2">
          {picks.length === 0 && (
            <p className="text-sm text-foreground-secondary">Nothing picked: this section is hidden on the page.</p>
          )}
          {picks.map((value, index) => (
            <div
              key={value}
              className="flex items-center justify-between gap-3 rounded-btn border border-card-border px-3 py-2 text-sm"
            >
              <span className="min-w-0 truncate text-foreground">{labelFor.get(value) ?? `${value} (not found)`}</span>
              <span className="flex shrink-0 gap-3 text-xs">
                {index > 0 && (
                  <button type="button" onClick={() => move(index, -1)} className="text-foreground-secondary">
                    Move up
                  </button>
                )}
                {index < picks.length - 1 && (
                  <button type="button" onClick={() => move(index, 1)} className="text-foreground-secondary">
                    Move down
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPicks(picks.filter((p) => p !== value))}
                  className="text-difficulty-hard"
                >
                  Remove
                </button>
              </span>
            </div>
          ))}
          <select
            value=""
            disabled={full || available.length === 0}
            onChange={(e) => e.target.value && setPicks([...picks, e.target.value])}
            aria-label={`Add to ${label}`}
            className="w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground disabled:opacity-60"
          >
            <option value="">{full ? `Maximum of ${max} picked` : "+ Add…"}</option>
            {available.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
