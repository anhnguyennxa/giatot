'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Banner } from '@/lib/types';

const FALLBACK_BG = [
  'bg-[linear-gradient(120deg,#D9480F,#F07A3C)] text-white',
  'bg-[linear-gradient(120deg,#FFC233,#FFD970)] text-ink',
  'bg-[linear-gradient(120deg,#1F1A17,#4A423D)] text-white',
];

/** Một banner: có ảnh thì hiện ảnh (ảnh đã có chữ), không có thì hiện tiêu đề trên nền màu. */
export function BannerCard({ b, i, className = '', big = false }: { b: Banner; i: number; className?: string; big?: boolean }) {
  return (
    <Link href={b.link || '/search'} className={`relative block overflow-hidden rounded-lg ${className}`} aria-label={b.title}>
      {b.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.image} alt={b.title} className="h-full w-full object-cover" draggable={false} />
      ) : (
        <div className={`flex h-full flex-col justify-end ${big ? 'p-6' : 'p-4'} ${FALLBACK_BG[i % FALLBACK_BG.length]}`}>
          <span className={big ? 'text-sm opacity-90' : 'text-xs opacity-80'}>{b.subtitle}</span>
          <b className={big ? 'mt-1 text-3xl font-extrabold' : 'text-lg'}>{b.title}</b>
        </div>
      )}
    </Link>
  );
}

/** Slider banner chính: tự chuyển 4 giây, dừng khi rê chuột, có nút trái/phải, chấm chỉ vị trí và vuốt trên điện thoại. */
export function BannerSlider({ banners, interval = 4000 }: { banners: Banner[]; interval?: number }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = banners.length;

  const go = useCallback((d: number) => setIdx((i) => (i + d + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => go(1), interval);
    return () => clearInterval(t);
  }, [n, paused, interval, go, idx]);

  if (n === 0) return null;

  return (
    <div
      className="group relative h-full overflow-hidden rounded-lg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        if (touchX.current !== null) {
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }
        touchX.current = null;
        setPaused(false);
      }}
      aria-roledescription="carousel"
    >
      <div className="flex h-full transition-transform duration-500 ease-out" style={{ transform: `translateX(-${idx * 100}%)` }}>
        {banners.map((b, i) => (
          <div key={b.id} className="h-full w-full flex-none" aria-hidden={i !== idx}>
            <BannerCard b={b} i={i} big className="h-full !rounded-none" />
          </div>
        ))}
      </div>
      {n > 1 && (
        <>
          <button onClick={() => go(-1)} aria-label="Banner trước" className="absolute left-0 top-1/2 flex h-12 w-8 -translate-y-1/2 items-center justify-center rounded-r-md bg-black/25 text-xl text-white opacity-0 transition group-hover:opacity-100 hover:bg-black/40">‹</button>
          <button onClick={() => go(1)} aria-label="Banner sau" className="absolute right-0 top-1/2 flex h-12 w-8 -translate-y-1/2 items-center justify-center rounded-l-md bg-black/25 text-xl text-white opacity-0 transition group-hover:opacity-100 hover:bg-black/40">›</button>
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5">
            {banners.map((b, i) => (
              <button key={b.id} onClick={() => setIdx(i)} aria-label={`Banner ${i + 1}`} className={`h-2 rounded-full transition-all ${i === idx ? 'w-5 bg-brand' : 'w-2 bg-white/70 hover:bg-white'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
