import { getAllCountries } from "@/server/countries/queries";
import { HomeContent } from "@/components/HomeContent";

export default async function HomePage() {
  const countries = await getAllCountries();
  return <HomeContent popularCountries={countries.filter((c) => c.popular)} />;
}
