import "server-only";
import { createHmac } from "node:crypto";
import { PropertyDetail } from "@propmesh/contracts/dtos";
import { z } from "zod";
import { readMongoConfig } from "./env";
import { getDatabase } from "./mongo";

const listingRow = z.object({
  _id: z.int().positive(),
  title: z.string(),
  area: z.string(),
  rent: z.number(),
  beds: z.number(),
  neighbourhood_summary: z.string().optional(),
});

export async function readRenterCatalog(brokerId: string, secret: string) {
  const { uri } = readMongoConfig();
  if (!/^mongodb:\/\/(?:[^@/?#]+@)?(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)) {
    throw new Error("Synthetic renter browsing requires loopback MongoDB");
  }
  const rows = await (await getDatabase()).collection<{ _id: number }>("listings").find({
    broker_id: brokerId,
    city: "Kuala Lumpur",
    transaction: "rent",
    property_type: { $in: ["apartment", "landed"] },
    status: "available",
    synthetic: true,
    "seed_source.dataset": "propmesh-kl-synthetic",
    "quality.status": "seeded_sample",
  }, {
    projection: { _id: 1, title: 1, area: 1, rent: 1, beds: 1, neighbourhood_summary: 1 },
  }).sort({ rent: 1, _id: 1 }).limit(50).toArray();

  return z.array(listingRow).parse(rows).map((row) => PropertyDetail.parse({
    card: {
      kind: "authorized",
      detail_ref: createHmac("sha256", secret).update(JSON.stringify(["synthetic-listing", brokerId, row._id])).digest("base64url"),
      title: row.title, area: row.area, rent: row.rent, beds: row.beds,
      relaxed_label: null, photo_refs: [],
    },
    description: row.neighbourhood_summary ?? null,
    address: null,
    revision: 0,
  }));
}
