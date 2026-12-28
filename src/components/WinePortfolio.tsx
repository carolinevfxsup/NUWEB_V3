import React, { useEffect, useRef, useState } from 'react';

const BASE =
  'https://zccorgeihlvtpcsuuekp.supabase.co/storage/v1/object/public/assets/wine-gallery/web/';

interface WineManifestItem {
  f: string;
  w: number;
  h: number;
  tile: boolean;
}

function isValidManifestItem(value: unknown): value is WineManifestItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.f === 'string' &&
    item.f.length > 0 &&
    typeof item.w === 'number' &&
    item.w > 0 &&
    typeof item.h === 'number' &&
    item.h > 0 &&
    typeof item.tile === 'boolean'
  );
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectImages(manifest: WineManifestItem[]): WineManifestItem[] {
  const shuffled = shuffle(manifest);
  const selected: WineManifestItem[] = [];
  const seen = new Set<string>();
  let tileCount = 0;

  for (const item of shuffled) {
    if (selected.length >= 12) break;
    if (seen.has(item.f)) continue;
    if (item.tile) {
      if (tileCount >= 2) continue;
      tileCount++;
    }
    seen.add(item.f);
    selected.push(item);
  }

  return selected;
}

interface WinePortfolioCardProps {
  item: WineManifestItem;
  onError: (filename: string) => void;
}

const WinePortfolioCard: React.FC<WinePortfolioCardProps> = ({ item, onError }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, []);

  return (
    <div className="mb-3 break-inside-avoid overflow-hidden rounded-lg bg-neutral-100 border border-black/5 shadow-sm hover:shadow-md transition-all duration-500 group">
      <div
        className={`transition-opacity duration-500 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <img
          ref={imgRef}
          src={BASE + item.f}
          width={item.w}
          height={item.h}
          loading="lazy"
          decoding="async"
          alt="NuStudios wine imagery"
          onLoad={() => setIsLoaded(true)}
          onError={() => onError(item.f)}
          className="w-full h-auto block transition-transform duration-700 group-hover:scale-105"
        />
      </div>
    </div>
  );
};

export const WinePortfolio: React.FC = () => {
  const [items, setItems] = useState<WineManifestItem[]>([]);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const controller = new AbortController();

    async function loadManifest() {
      try {
        const res = await fetch(`${BASE}manifest.json`, {
          cache: 'no-cache',
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (!Array.isArray(data)) return;
        const valid = data.filter(isValidManifestItem);
        if (valid.length === 0) return;
        setItems(selectImages(valid));
      } catch {
        // Hide section if manifest fails to load or fetch is aborted
      }
    }

    loadManifest();
    return () => controller.abort();
  }, []);

  const visibleItems = items.filter((item) => !failed[item.f]);

  if (visibleItems.length === 0) {
    return null;
  }

  const markFailed = (filename: string) => {
    setFailed((prev) => (prev[filename] ? prev : { ...prev, [filename]: true }));
  };

  return (
    <section className="bg-white py-24 px-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-xs font-sans font-bold uppercase tracking-[0.2em] text-red-600 mb-4 block">
            From the studio
          </span>
          <h2 className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tighter text-black">
            Portfolio<span className="text-red-600">.</span>
          </h2>
        </div>

        <div className="columns-2 md:columns-3 gap-3">
          {visibleItems.map((item) => (
            <WinePortfolioCard key={item.f} item={item} onError={markFailed} />
          ))}
        </div>
      </div>
    </section>
  );
};
