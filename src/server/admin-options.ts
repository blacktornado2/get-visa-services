import type { PickerOption } from "@/components/admin/LinkPicker";
import { getPublishedPosts } from "@/server/blog/queries";
import { getAllCountries } from "@/server/countries/queries";

// Choices for the /admin related-content pickers.
export async function getLinkPickerOptions(): Promise<{ postOptions: PickerOption[]; countryOptions: PickerOption[] }> {
  const [posts, countries] = await Promise.all([getPublishedPosts(), getAllCountries()]);
  return {
    postOptions: posts.map((p) => ({ value: p.slug, label: p.title })),
    countryOptions: [...countries]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => ({ value: c.code, label: `${c.flag} ${c.name}` })),
  };
}
