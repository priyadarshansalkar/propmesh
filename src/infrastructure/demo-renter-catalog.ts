import "server-only";
import { PropertyDetail } from "@propmesh/contracts/dtos";

// Reviewed public projection of eight fictional examples from the v1.0.0 seed.
// Demo references are independent of database IDs and never grant access to live records.
const samples = [
  {
    ref: "demo-cheras-2br",
    title: "2-bedroom in Cheras (sample)",
    area: "Cheras",
    beds: 2,
    rent: 1200,
    description: "Near the MRT and shops.",
  },
  {
    ref: "demo-bangsar-studio",
    title: "Studio in Bangsar (sample)",
    area: "Bangsar",
    beds: 0,
    rent: 1100,
    description: "Studio above shops, next to the main road.",
  },
  {
    ref: "demo-bangsar-1br",
    title: "1-bedroom in Bangsar (sample)",
    area: "Bangsar",
    beds: 1,
    rent: 1350,
    description: "Residential lane off a main road. Two schools within 1 km. Cafes and restaurants about 400 m away.",
  },
  {
    ref: "demo-titiwangsa-2br",
    title: "2-bedroom in Titiwangsa (sample)",
    area: "Titiwangsa",
    beds: 2,
    rent: 1600,
    description: "Family block near schools.",
  },
  {
    ref: "demo-bangsar-south-2br",
    title: "2-bedroom in Bangsar South (sample)",
    area: "Bangsar South",
    beds: 2,
    rent: 1750,
    description: "Condo near a mall.",
  },
  {
    ref: "demo-bangsar-2br",
    title: "2-bedroom in Bangsar (sample)",
    area: "Bangsar",
    beds: 2,
    rent: 1800,
    description: "Condo with pool and gym; residential area.",
  },
  {
    ref: "demo-bangsar-south-landed",
    title: "4-bedroom landed home in Bangsar South (sample)",
    area: "Bangsar South",
    beds: 4,
    rent: 5600,
    description: "Synthetic example; proximity computed from fixture places.",
  },
  {
    ref: "demo-titiwangsa-landed",
    title: "4-bedroom landed home in Titiwangsa (sample)",
    area: "Titiwangsa",
    beds: 4,
    rent: 5900,
    description: "Synthetic example; proximity computed from fixture places.",
  },
];

export const demoRenterCatalog = PropertyDetail.array().max(50).parse(
  samples.map(({ ref, title, area, beds, rent, description }) => ({
    card: {
      kind: "authorized",
      detail_ref: ref,
      title,
      area,
      beds,
      rent,
      relaxed_label: null,
      photo_refs: [],
    },
    address: null,
    description,
    revision: 0,
  })),
);
