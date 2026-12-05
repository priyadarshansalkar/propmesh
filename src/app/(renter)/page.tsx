import { RentalHome } from "./rental-home";
import type { RentalQuery } from "./_lib/rentals";

export default async function Home({ searchParams }: { searchParams: Promise<RentalQuery> }) {
  return <RentalHome queryParams={await searchParams} />;
}
