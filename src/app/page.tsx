import { getAllCountries } from "@/server/countries/queries";
import { getPublishedPosts } from "@/server/blog/queries";
import { HomeContent } from "@/components/HomeContent";

export default async function HomePage() {
  const [countries, posts] = await Promise.all([getAllCountries(), getPublishedPosts()]);
  return <HomeContent popularCountries={countries.filter((c) => c.popular)} posts={posts} />;
}
