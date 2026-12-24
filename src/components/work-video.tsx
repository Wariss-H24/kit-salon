"use client";

import { useEffect, useRef } from "react";

/** Vidéo muette, lue seulement quand elle est à l'écran. Reste fixe si la personne a réduit les animations. */
export function WorkVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([e]) => { if (e?.isIntersecting) video.play().catch(() => {}); else video.pause(); }, { threshold: 0.4 });
    seen.observe(video);
    return () => seen.disconnect();
  }, []);
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none" aria-hidden="true" className="absolute inset-0 size-full object-cover" />;
}
