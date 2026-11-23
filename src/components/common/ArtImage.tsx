import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * VOIDCASTER v4 — graceful art loader (SPEC-v4 §6, owner: UI).
 *
 * Renders the first candidate URL that actually loads and the `fallback` node
 * until then (and forever, if every candidate 404s). Two guarantees matter:
 *
 *  1. **Identical to v3 with no image files.** While no image has loaded the
 *     component renders exactly the `fallback` node in the normal flow; the
 *     `<img>` is a 1×1 transparent probe positioned out of flow, so it cannot
 *     shift a single pixel of layout. Once an image loads, the probe becomes
 *     the real `<img className={className}>` and the fallback disappears.
 *  2. **One 404 per URL per 30 s.** Failed URLs go into a module-level map with
 *     a timestamp, so a card that appears fifty times does not fire fifty
 *     requests for the same missing file, while a transient network error
 *     (dev-server restart, flaky connection) is retried later.
 */
const failedUrls = new Map<string, number>();
/** A failure is forgotten after this long, so a dev-server restart or a flaky
 *  connection cannot hide an existing image for the rest of the session. */
const FAILURE_TTL_MS = 30_000;
const hasFailed = (url: string): boolean => {
  const at = failedUrls.get(url);
  if (at === undefined) return false;
  if (Date.now() - at > FAILURE_TTL_MS) {
    failedUrls.delete(url);
    return false;
  }
  return true;
};

/** 1×1, invisible, out of flow: loads the file without touching the layout. */
const PROBE_STYLE: React.CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  opacity: 0,
  pointerEvents: 'none'
};

export interface ArtImageProps {
  /** Ordered candidate URLs (see `src/art/artPaths.ts`). */
  sources: string[];
  alt: string;
  /** Classes for the `<img>` once an image has loaded — it is the frame. */
  className?: string;
  /** Rendered until an image loads; permanent when every candidate fails. */
  fallback?: React.ReactNode;
  style?: React.CSSProperties;
  /** `false` renders the image eagerly (above-the-fold art such as a boss intro). */
  lazy?: boolean;
}

export const ArtImage: React.FC<ArtImageProps> = ({
  sources,
  alt,
  className,
  fallback = null,
  style,
  lazy = true
}) => {
  const key = sources.join('|');
  // Bumping this re-evaluates the candidate list after an error.
  const [attempt, setAttempt] = useState(0);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // A new candidate list (different card / enemy) restarts the resolution.
  useEffect(() => {
    setAttempt(0);
  }, [key]);

  const src = useMemo(
    () => sources.find((url) => !hasFailed(url)),
    // `attempt` is intentionally part of the deps: it is the retry trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, attempt]
  );

  // Data URLs and cached images may finish before the first effect runs.
  // Never erase a successful onLoad merely because the source key just mounted.
  useEffect(() => {
    if (src && imageRef.current?.complete && imageRef.current.naturalWidth > 0) setLoadedSrc(src);
  }, [src]);

  if (!src) return <>{fallback}</>;

  // Inline data: URLs (e.g. code-native vector art) live in memory and never 404:
  // render them directly without the 1x1 lazy probe so cards and portraits never flash fallbacks.
  const isDataUri = src.startsWith('data:');
  const isLoaded = isDataUri || loadedSrc === src;

  return (
    <>
      {!isLoaded && fallback}
      <img
        ref={imageRef}
        key={src}
        src={src}
        alt={alt}
        loading={isDataUri || !lazy ? 'eager' : 'lazy'}
        decoding={isDataUri ? 'sync' : 'async'}
        draggable={false}
        onLoad={() => setLoadedSrc(src)}
        onError={() => {
          failedUrls.set(src, Date.now());
          setAttempt((a) => a + 1);
        }}
        className={isLoaded ? className : undefined}
        style={isLoaded ? style : PROBE_STYLE}
      />
    </>
  );
};

/** Test/debug helper: forget every recorded failure. */
export const resetArtFailures = () => failedUrls.clear();
