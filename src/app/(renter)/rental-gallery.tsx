"use client";

import { Expand, X } from "lucide-react";
import { useRef } from "react";
import { RentalPhoto } from "./rental-photo";

export function RentalGallery({ photos }: { photos: readonly string[] }) {
  const gallery = useRef<HTMLDialogElement>(null);
  const [cover] = photos;
  return (
    <div className="market-gallery">
      <RentalPhoto key={cover} src={cover} alt="Property photo" fill />
      {cover && (
        <>
          <button type="button" className="market-outline" onClick={() => gallery.current?.showModal()}>
            <Expand size={17} aria-hidden="true" /> {photos.length === 1 ? "View photo" : "View photos"}
          </button>
          <dialog ref={gallery} className="market-gallery-dialog" aria-label="Property photos">
            <form method="dialog"><button className="market-icon-button" aria-label="Close gallery"><X size={22} aria-hidden="true" /></button></form>
            {photos.map((photo, index) => (
              <RentalPhoto key={photo} src={photo} alt={`Property photo ${index + 1}`} width={720} height={720} />
            ))}
          </dialog>
        </>
      )}
    </div>
  );
}
