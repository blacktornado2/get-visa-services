"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { BlogPost, BlogBlock } from "@/data/types";
import { upsertPost, deletePost } from "@/server/blog/actions";
import { Field, CheckField } from "./Field";
import { BlockEditor } from "./BlockEditor";
import { parseDisplayDate } from "@/lib/blog-dates";
import { LinkPicker, type PickerOption } from "./LinkPicker";
import { RELATED_LIMITS } from "@/lib/related-content";

export function PostForm({
  post,
  isFeatured,
  isNew = false,
  postOptions,
  countryOptions,
}: {
  post: BlogPost;
  isFeatured: boolean;
  isNew?: boolean;
  postOptions: PickerOption[];
  countryOptions: PickerOption[];
}) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<BlogBlock[]>(post.content);
  const [coveredCountries, setCoveredCountries] = useState(post.coveredCountries);
  const [morePosts, setMorePosts] = useState(post.morePosts);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    setStatus(null);
    const slug = String(formData.get("slug"));
    try {
      const result = await upsertPost(
        {
          slug,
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
          coveredCountries,
          morePosts,
        },
        isNew ? { requireNew: true } : undefined
      );
      if (result.ok && isNew) {
        router.push(`/admin/blog/${slug}`);
        return;
      }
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

  async function onDelete() {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    setDeleting(true);
    setStatus(null);
    try {
      const result = await deletePost(post.slug);
      if (result.ok) {
        router.push("/admin");
        return;
      }
      setStatus(result.error);
    } catch {
      setStatus("Your session has expired. Please log in again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form action={onSubmit} className="rounded-card border border-card-border bg-surface p-6">
      {!isNew && <input type="hidden" name="slug" value={post.slug} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {isNew && <Field label="Slug (lowercase letters, numbers, hyphens)" name="slug" defaultValue={post.slug} />}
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

      <div className="mt-8 space-y-4 border-t border-card-border pt-6">
        <p className="font-display text-lg font-semibold text-foreground">Related content</p>
        <LinkPicker
          label="Visas covered in this guide (countries)"
          autoHint="Lists every country this post links to or mentions by name."
          setting={coveredCountries}
          options={countryOptions}
          onChange={setCoveredCountries}
        />
        <LinkPicker
          label="More articles (blog posts)"
          autoHint="Shows 3 other posts: ones about the same countries first, then the newest."
          setting={morePosts}
          options={postOptions.filter((o) => o.value !== post.slug)}
          max={RELATED_LIMITS.morePosts}
          onChange={setMorePosts}
        />
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          type="submit"
          disabled={saving || deleting}
          className="rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : isNew ? "Create post" : "Save"}
        </button>
        {status && <span className="text-sm text-foreground-secondary">{status}</span>}
      </div>

      {!isNew && (
        <div className="mt-10 border-t border-card-border pt-6">
          <button
            type="button"
            onClick={onDelete}
            disabled={saving || deleting}
            className="rounded-btn border border-difficulty-hard px-6 py-2.5 text-sm font-semibold text-difficulty-hard disabled:opacity-60"
          >
            {deleting ? "Deleting…" : "Delete this post"}
          </button>
        </div>
      )}
    </form>
  );
}
