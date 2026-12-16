import type { MetadataRoute } from "next";
import { getAllCountries } from "@/server/countries/queries";
import { getPublishedPosts } from "@/server/blog/queries";

const BASE = "https://getvisaservices.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [countries, posts] = await Promise.all([getAllCountries(), getPublishedPosts()]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/countries`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/visa-consultant-gurgaon`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/services`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/blog`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const countryRoutes: MetadataRoute.Sitemap = countries.map((c) => ({
    url: `${BASE}/countries/${c.code}`,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const blogRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${BASE}/blog/${post.slug}`,
    changeFrequency: "yearly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...countryRoutes, ...blogRoutes];
}
