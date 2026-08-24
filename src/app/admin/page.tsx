import Link from "next/link";
import { getAllCountries } from "@/server/countries/queries";
import { getPublishedPosts } from "@/server/blog/queries";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const [countries, posts] = await Promise.all([getAllCountries(), getPublishedPosts()]);

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-foreground">Content</h1>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-foreground">Countries ({countries.length})</h2>
        <Link href="/admin/countries/new" className="text-sm font-semibold text-accent">
          + New country
        </Link>
      </div>
      <ul className="mt-4 divide-y divide-card-border rounded-card border border-card-border bg-surface">
        {countries.map((country) => (
          <li key={country.code}>
            <Link
              href={`/admin/countries/${country.code}`}
              className="flex items-center justify-between px-5 py-3 text-sm hover:bg-accent/5"
            >
              <span className="text-foreground">
                {country.flag} {country.name}
              </span>
              <span className="text-foreground-secondary">
                {country.fee} · {country.processing}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-foreground">Blog posts ({posts.length})</h2>
        <Link href="/admin/blog/new" className="text-sm font-semibold text-accent">
          + New post
        </Link>
      </div>
      <ul className="mt-4 divide-y divide-card-border rounded-card border border-card-border bg-surface">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link href={`/admin/blog/${post.slug}`} className="flex justify-between px-5 py-3 text-sm hover:bg-accent/5">
              <span className="text-foreground">{post.title}</span>
              <span className="text-foreground-secondary">{post.date}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
