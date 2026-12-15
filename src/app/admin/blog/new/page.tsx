import Link from "next/link";
import type { BlogPost } from "@/data/types";
import { getLinkPickerOptions } from "@/server/admin-options";
import { PostForm } from "@/components/admin/PostForm";
import { formatDisplayDate } from "@/lib/blog-dates";

export const dynamic = "force-dynamic";

export default async function NewPost() {
  const options = await getLinkPickerOptions();
  const todayIso = new Date().toISOString().slice(0, 10);
  const emptyPost: BlogPost = {
    slug: "",
    title: "",
    date: formatDisplayDate(todayIso),
    readTime: "",
    excerpt: "",
    imageSeed: "",
    content: [],
  };

  return (
    <div>
      <Link href="/admin" className="text-sm text-accent">
        ← All content
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-foreground">New post</h1>
      <div className="mt-6">
        <PostForm post={emptyPost} isFeatured={false} isNew {...options} />
      </div>
    </div>
  );
}
