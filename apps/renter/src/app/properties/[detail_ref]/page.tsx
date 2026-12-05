import type { RentalQuery } from "../../../lib/rentals";
import { RentalDetail } from "./rental-detail";

export default async function PropertyPage({ params, searchParams }: {
  params: Promise<{ detail_ref: string }>;
  searchParams: Promise<RentalQuery>;
}) {
  const [{ detail_ref }, query] = await Promise.all([params, searchParams]);
  return <RentalDetail detailRef={detail_ref} query={query} />;
}
