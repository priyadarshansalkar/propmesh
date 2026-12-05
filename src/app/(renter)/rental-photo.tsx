"use client";

import Image from "next/image";
import { useState, type ComponentProps } from "react";

type RentalPhotoProps = Pick<ComponentProps<typeof Image>, "alt" | "fill" | "width" | "height"> & {
  src?: string;
};

export function RentalPhoto({ src, alt, ...dimensions }: RentalPhotoProps) {
  const [failedSource, setFailedSource] = useState<string>();
  const listingSource = src && src !== failedSource ? src : undefined;

  return (
    <>
      <Image
        {...dimensions}
        src={listingSource ?? "/renter/apartment.jpg"}
        alt={listingSource ? alt : ""}
        unoptimized
        onError={listingSource ? () => setFailedSource(listingSource) : undefined}
      />
      {!listingSource && <span className="market-photo-caption">Illustrative photo</span>}
    </>
  );
}
