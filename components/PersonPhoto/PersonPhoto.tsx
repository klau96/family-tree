import Image from "next/image";

/** Fills its parent, which must be `relative`. Shows a silhouette if no photo. */
export function PersonPhoto({ src }: { src?: string }) {
  if (src) {
    // `unoptimized`: previews are local blob: URLs the image server can't fetch.
    return (
      <Image src={src} alt="" fill unoptimized draggable={false} className="object-cover" />
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-full p-1 text-stone-400">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0z" />
    </svg>
  );
}
