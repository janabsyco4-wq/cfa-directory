"use client";

// Vercel's free image optimizer has a monthly limit; once it runs out every new photo fails
// (HTTP 402) and the site shows the logo instead. So photos never go through it:
// Cloudinary photos are resized by Cloudinary itself, and the site's own small files are
// served as they are.
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  const marker = "/image/upload/";
  if (src.startsWith("https://res.cloudinary.com/") && src.includes(marker)) {
    return src.replace(marker, `${marker}c_limit,w_${width},f_auto,q_auto/`);
  }
  return src;
}
