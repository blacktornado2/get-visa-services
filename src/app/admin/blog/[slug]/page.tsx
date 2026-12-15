import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostBySlug, getFeaturedPost } from "@/server/blog/queries";
import { getLinkPickerOptions } from "@/server/admin-options";
import { PostForm } from "@/components/admin/PostForm";

export const dynamic = "force-dynamic";

export default async function EditPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, featured, options] = await Promise.all([
    getPostBySlug(slug),
    getFeaturedPost(),
    getLinkPickerOptions(),
  ]);
  if (!post) notFound();

  return (
    <div>
      <Link href="/admin" className="text-sm text-accent">
        ← All content
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-foreground">{post.title}</h1>
      <div className="mt-6">
        <PostForm post={post} isFeatured={featured?.slug === post.slug} {...options} />
      </div>
    </div>
  );
}
