"use client";

import type { ReactNode } from "react";

export function RepeatableList<T>({
  label,
  items,
  emptyItem,
  onChange,
  renderItem,
}: {
  label: string;
  items: T[];
  emptyItem: () => T;
  onChange: (next: T[]) => void;
  renderItem: (item: T, update: (next: T) => void) => ReactNode;
}) {
  function updateAt(index: number, next: T) {
    onChange(items.map((item, i) => (i === index ? next : item)));
  }

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">{label}</span>
        <button
          type="button"
          onClick={() => onChange([...items, emptyItem()])}
          className="text-sm font-semibold text-accent"
        >
          + Add
        </button>
      </div>
      <div className="mt-2 space-y-3">
        {items.map((item, index) => (
          <div key={index} className="rounded-btn border border-card-border p-3">
            {renderItem(item, (next) => updateAt(index, next))}
            <div className="mt-2 flex gap-3 text-xs">
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                className="text-difficulty-hard"
              >
                Remove
              </button>
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = [...items];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    onChange(next);
                  }}
                  className="text-foreground-secondary"
                >
                  Move up
                </button>
              )}
              {index < items.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = [...items];
                    [next[index], next[index + 1]] = [next[index + 1], next[index]];
                    onChange(next);
                  }}
                  className="text-foreground-secondary"
                >
                  Move down
                </button>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-foreground-secondary">None yet.</p>}
      </div>
    </div>
  );
}
