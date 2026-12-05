"use client";

import Image from "next/image";
import { Expand, X } from "lucide-react";
import { useRef } from "react";

export function RentalGallery({ image }: { image: string }) {
  const gallery = useRef<HTMLDialogElement>(null);
  return (
    <div className="market-gallery">
      <Image src={image} alt="Illustrative view of this sample home" fill preload sizes="(max-width: 750px) 94vw, 1200px" />
      <button type="button" className="market-outline" onClick={() => gallery.current?.showModal()}>
        <Expand size={17} aria-hidden="true" /> View photo
      </button>
      <dialog ref={gallery} className="market-gallery-dialog" aria-label="Property photo">
        <form method="dialog"><button className="market-icon-button" aria-label="Close photo"><X size={22} aria-hidden="true" /></button></form>
        <Image src={image} alt="Illustrative view of this sample home" width={720} height={720} />
        <p>1 / 1 · Illustrative image</p>
      </dialog>
    </div>
  );
}
