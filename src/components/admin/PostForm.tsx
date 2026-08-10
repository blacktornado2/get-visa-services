"use client";

import { useState } from "react";
import type { BlogPost, BlogBlock } from "@/data/types";
import { upsertPost } from "@/server/blog/actions";
import { Field, CheckField } from "./Field";
import { BlockEditor } from "./BlockEditor";
import { parseDisplayDate } from "@/lib/blog-dates";

export function PostForm({ post, isFeatured }: { post: BlogPost; isFeatured: boolean }) {
  const [blocks, setBlocks] = useState<BlogBlock[]>(post.content);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    setStatus(null);
    try {
      const result = await upsertPost({
        slug: post.slug,
        title: String(formData.get("title")),
        excerpt: String(formData.get("excerpt")),
        readTime: String(formData.get("readTime")),
        publishedAt: String(formData.get("publishedAt")),
        heroImageUrl: String(formData.get("heroImageUrl")) || null,
        content: blocks,
        // No draft workflow exists anywhere in this admin — every post is
        // published on save. A "Published" checkbox here would be a control
        // that looks functional but silently discards its own state, since
        // nothing reads isPublished back into the form.
        isPublished: true,
        isFeatured: formData.get("isFeatured") === "on",
      });
      setStatus(result.ok ? "Saved" : result.error);
    } catch {
      // upsertPost's assertAdmin() throws rather than returning a result —
      // reachable if the session cookie expired or the password was rotated
      // while this form was open.
      setStatus("Your session has expired. Please log in again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form action={onSubmit} className="rounded-card border border-card-border bg-surface p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Title" name="title" defaultValue={post.title} />
        <Field label="Read time" name="readTime" defaultValue={post.readTime} />
        <Field label="Published date" name="publishedAt" type="date" defaultValue={parseDisplayDate(post.date)} />
        <Field label="Hero image URL or seed" name="heroImageUrl" defaultValue={post.imageSeed} />
        <Field label="Excerpt" name="excerpt" defaultValue={post.excerpt} />
      </div>
      <div className="mt-4 flex gap-6">
        <CheckField label="Featured" name="isFeatured" defaultChecked={isFeatured} />
      </div>

      <BlockEditor blocks={blocks} onChange={setBlocks} />

      <div className="mt-6 flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {status && <span className="text-sm text-foreground-secondary">{status}</span>}
      </div>
    </form>
  );
}
