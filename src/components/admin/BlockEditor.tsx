"use client";

import type { BlogBlock } from "@/data/types";
import { RepeatableList } from "./RepeatableList";

const INPUT = "w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground";

export function BlockEditor({ blocks, onChange }: { blocks: BlogBlock[]; onChange: (next: BlogBlock[]) => void }) {
  return (
    <RepeatableList
      label="Content"
      items={blocks}
      emptyItem={(): BlogBlock => ({ type: "paragraph", text: "" })}
      onChange={onChange}
      renderItem={(block, update) => (
        <div className="space-y-2">
          <select
            value={block.type}
            onChange={(e) => {
              const type = e.target.value as BlogBlock["type"];
              if (type === "list") update({ type, items: [""] });
              else if (type === "image") update({ type, seed: "", alt: "" });
              else if (type === "link") update({ type, text: "", href: "", newTab: false });
              else update({ type, text: "" });
            }}
            className={INPUT}
          >
            <option value="paragraph">Paragraph</option>
            <option value="heading">Heading</option>
            <option value="list">List</option>
            <option value="image">Image</option>
            <option value="link">Link</option>
          </select>

          {(block.type === "paragraph" || block.type === "heading") && (
            <textarea
              value={block.text}
              onChange={(e) => update({ ...block, text: e.target.value })}
              rows={block.type === "paragraph" ? 5 : 2}
              placeholder="Tip: [link text](https://example.com) renders as an inline link"
              className={INPUT}
            />
          )}

          {block.type === "list" && (
            <textarea
              value={block.items.join("\n")}
              onChange={(e) => update({ ...block, items: e.target.value.split("\n").filter(Boolean) })}
              rows={5}
              placeholder="One item per line"
              className={INPUT}
            />
          )}

          {block.type === "image" && (
            <div className="space-y-2">
              <input
                value={block.seed}
                onChange={(e) => update({ ...block, seed: e.target.value })}
                placeholder="Image URL or seed"
                className={INPUT}
              />
              <input
                value={block.alt}
                onChange={(e) => update({ ...block, alt: e.target.value })}
                placeholder="Alt text"
                className={INPUT}
              />
            </div>
          )}

          {block.type === "link" && (
            <div className="space-y-2">
              <input
                value={block.text}
                onChange={(e) => update({ ...block, text: e.target.value })}
                placeholder="Link text"
                className={INPUT}
              />
              <input
                value={block.href}
                onChange={(e) => update({ ...block, href: e.target.value })}
                placeholder="https://example.com or /contact"
                className={INPUT}
              />
              <label className="flex items-center gap-2 text-sm text-foreground-secondary">
                <input
                  type="checkbox"
                  checked={block.newTab}
                  onChange={(e) => update({ ...block, newTab: e.target.checked })}
                />
                Open in new tab
              </label>
            </div>
          )}
        </div>
      )}
    />
  );
}
