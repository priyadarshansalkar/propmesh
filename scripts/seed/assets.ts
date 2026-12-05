import sharp from "sharp";
import { manifestChecksum, seedVersion, sha256, type Canonical } from "./catalog.ts";

const size = { width: 1200, height: 800 };
const maxInputBytes = 16 * 1024 * 1024;
const maxPixels = 25_000_000;
export type AssetPlan = ReturnType<typeof planImages>[number];

export function planImages(source: Canonical) {
  return source.images.listings.flatMap((listing) => listing.slots.map((slot) => ({
    listingId: listing.listing_id, slot: slot.slot, prompt: slot.prompt, alt: slot.alt,
    priority: source.images.priority_listing_ids.includes(listing.listing_id),
  })));
}

export interface ApprovedImageProvider {
  generateSyntheticImage(prompt: string): Promise<Uint8Array>;
}

export type Asset = Readonly<{
  path: string; sha256: string; bytes: Uint8Array; width: number; height: number;
}>;

export async function prepareImage(plan: AssetPlan, assetVersion: string, provider: ApprovedImageProvider): Promise<Asset> {
  if (!/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(assetVersion) || assetVersion === seedVersion ||
      !Number.isSafeInteger(plan.listingId) || plan.listingId <= 0 ||
      !["cover", "secondary"].includes(plan.slot)) {
    throw new Error("Expected a new immutable asset version and valid listing slot");
  }
  const input = await provider.generateSyntheticImage(plan.prompt);
  if (!input.length || input.length > maxInputBytes) throw new Error("Image exceeds input byte budget");
  const image = sharp(input, { limitInputPixels: maxPixels, failOn: "warning" });
  const metadata = await image.metadata();
  if (!metadata.format || !["jpeg", "png", "webp"].includes(metadata.format) || (metadata.pages ?? 1) !== 1) {
    throw new Error("Unsupported raster image format");
  }
  const bytes = await image.rotate().resize(size.width, size.height, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
  return { ...size, path: `images/${assetVersion}/${plan.listingId}/${plan.slot}.webp`, bytes, sha256: sha256(bytes) };
}

export async function buildPriorityAssetVersion(source: Canonical, assetVersion: string, provider: ApprovedImageProvider) {
  const assets: Asset[] = [];
  const entries = [];
  for (const slot of planImages(source).filter((entry) => entry.priority)) {
    const asset = await prepareImage(slot, assetVersion, provider);
    assets.push(asset);
    entries.push({
      listing_id: slot.listingId, slot: slot.slot, alt: slot.alt, path: asset.path,
      sha256: asset.sha256, width: asset.width, height: asset.height, synthetic: true,
    });
  }
  return { assets, manifest: { asset_version: assetVersion, seed_version: seedVersion,
    seed_manifest_sha256: manifestChecksum, entries } };
}

export interface PrivateBlobStore {
  checksum(path: string): Promise<string | null>;
  putIfAbsent(path: string, bytes: Uint8Array, options: {
    access: "private"; contentType: "image/webp"; allowOverwrite: false; addRandomSuffix: false;
  }): Promise<"created" | "already_exists">;
}

export async function publishMissingPrivateAssets(assets: readonly Asset[], store: PrivateBlobStore) {
  // Validate the complete batch before any external effect.
  const paths = new Set<string>();
  for (const asset of assets) {
    if (!/^images\/\d{1,6}\.\d{1,6}\.\d{1,6}\/[1-9][0-9]*\/(?:cover|secondary)\.webp$/.test(asset.path) ||
        asset.path.startsWith(`images/${seedVersion}/`) || paths.has(asset.path) ||
        !asset.bytes.length || asset.bytes.length > maxInputBytes || sha256(asset.bytes) !== asset.sha256) {
      throw new Error("Invalid immutable asset batch");
    }
    paths.add(asset.path);
    const meta = await sharp(asset.bytes, { limitInputPixels: maxPixels }).metadata();
    if (meta.format !== "webp" || meta.width !== size.width || meta.height !== size.height ||
        asset.width !== size.width || asset.height !== size.height || (meta.pages ?? 1) !== 1 ||
        meta.exif || meta.iptc || meta.xmp) throw new Error("Invalid prepared asset");
  }

  const existing = new Map<string, string | null>();
  for (const asset of assets) {
    const checksum = await store.checksum(asset.path);
    if (checksum !== null && checksum !== asset.sha256) throw new Error("Private asset checksum conflict");
    existing.set(asset.path, checksum);
  }
  for (const asset of assets) {
    if (existing.get(asset.path) !== null) continue;
    await store.putIfAbsent(asset.path, asset.bytes, {
      access: "private", contentType: "image/webp", allowOverwrite: false, addRandomSuffix: false,
    });
    if (await store.checksum(asset.path) !== asset.sha256) throw new Error("Private asset verification failed");
  }
}
