'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BannerCard, BannerSlider } from '@/components/BannerSlider';
import { Countdown, ErrorBox, Loading, ProductGrid, ProductImage } from '@/components/ui';
import { useApi } from '@/lib/api';
import { discountPct, initials, vnd } from '@/lib/format';
import type { Banner, Category, ProductCard, Shop } from '@/lib/types';

interface Home {
  banners: Banner[];
  categories: Category[];
  flash: ProductCard[];
  flashEndsAt: string;
  malls: Shop[];
  suggestions: ProductCard[];
}

const MALL_PAL = [['#FDEDE4', '#B23A0B'], ['#FFF3D1', '#8A6100'], ['#E7F5EC', '#15803D'], ['#EDE9F7', '#4B3A9C'], ['#E6F0FB', '#1F4E9C'], ['#F7E8F1', '#9A2F6B'], ['#F3EBE0', '#6B4524'], ['#E2F3F1', '#0F6B62']];
// Banner dọc khu Mall (ảnh lấy từ khu Mall trên Shopee, frontend/public/images/banners)
const MALL_BANNERS: Banner[] = [
  { id: -1, title: 'Săn deal siêu hot · Giảm đến 50%', subtitle: 'Giá Tốt Mall', image: '/images/banners/mall-1.jpg', link: '/search?mall=1', position: 0, active: true, startsAt: null, endsAt: null },
  { id: -2, title: 'Hàng mới về sàn · Voucher giảm 25%', subtitle: 'Giá Tốt Mall', image: '/images/banners/mall-2.jpg', link: '/search?mall=1&sort=newest', position: 1, active: true, startsAt: null, endsAt: null },
];
const SORTS =['Phổ biến', 'Mới nhất', 'Giá thấp', 'Giá cao'];

export default function HomePage() {
  const { data, error, loading } = useApi<Home>('/home');
  const [sort, setSort] = useState(0);

  const suggestions = useMemo(() => {
    const list = [...(data?.suggestions ?? [])];
    if (sort === 1) list.sort((a, b) => b.id - a.id);
    if (sort === 2) list.sort((a, b) => a.price - b.price);
    if (sort === 3) list.sort((a, b) => b.price - a.price);
    return list;
  }, [data, sort]);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={`Không tải được trang chủ: ${error}. Kiểm tra backend đã chạy chưa.`} />;

  // Banner phụ là 2 banner cuối (khi có từ 3 banner), các banner còn lại chạy trong slider.
  const sideCount = data.banners.length >= 3 ? 2 : 0;
  const slides = data.banners.slice(0, data.banners.length - sideCount);
  const side = data.banners.slice(data.banners.length - sideCount);

  return (
    <div className="flex flex-col gap-5">
      {data.banners.length > 0 && (
        <section className={`grid gap-2 ${side.length ? 'md:grid-cols-[2fr_1fr]' : ''}`}>
          <div className="aspect-[10/3] w-full">
            <BannerSlider banners={slides} />
          </div>
          {side.length > 0 && (
            <div className="hidden grid-rows-2 gap-2 md:grid">
              {side.map((b, i) => <BannerCard key={b.id} b={b} i={i + 1} className="h-full" />)}
            </div>
          )}
        </section>
      )}

      <section className="card p-4">
        <div className="section-title mb-3">Danh mục</div>
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(96px,1fr))' }}>
          {data.categories.map((c) => (
            <Link key={c.id} href={`/category/${c.id}`} className="flex flex-col items-center gap-2 rounded-lg px-1 py-2.5 hover:bg-brand-soft">
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image} alt="" className="h-[60px] w-[60px] rounded-full bg-canvas object-cover" />
              ) : (
                <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-brand-light font-bold text-brand">{initials(c.name).slice(0, 2)}</div>
              )}
              <div className="text-center text-xs">{c.name}</div>
            </Link>
          ))}
        </div>
      </section>

      {data.flash.length > 0 && (
        <section className="card p-4">
          <div className="mb-3.5 flex flex-wrap items-center gap-3.5">
            <b className="text-lg font-extrabold text-brand">⚡ FLASH SALE</b>
            <Countdown to={data.flashEndsAt} />
            <Link href="/search?sort=bestseller" className="ml-auto text-sm text-brand">Xem tất cả ›</Link>
          </div>
          <Link href="/search?sort=bestseller" className="mb-3.5 block overflow-hidden rounded-lg" aria-label="Flash Sale - Deal chớp nhoáng">
            {/* Ảnh banner lấy từ trang Flash Sale của Shopee */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/banners/flash-sale.jpg" alt="Flash Sale - Deal chớp nhoáng" className="aspect-[5/1] w-full object-cover" />
          </Link>
          <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))' }}>
            {data.flash.map((p) => {
              const soldPct = Math.min(95, Math.round((p.sold / (p.sold + p.stock + 1)) * 100));
              return (
                <Link key={p.id} href={`/product/${p.id}`} className="flex flex-col gap-1.5">
                  <div className="relative aspect-square overflow-hidden rounded-md">
                    <ProductImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                    <span className="absolute right-0 top-0 rounded-bl-md bg-gold-light px-1.5 py-0.5 text-xs font-semibold text-brand-dark">-{discountPct(p.price, p.originalPrice)}%</span>
                  </div>
                  <div className="font-semibold text-brand">{vnd(p.price)}đ</div>
                  <div className="relative h-4 overflow-hidden rounded-full bg-brand-light">
                    <div className="h-full bg-brand" style={{ width: `${soldPct}%` }} />
                    <span className="absolute inset-0 text-center text-[10px] font-semibold leading-4 text-white mix-blend-normal [text-shadow:0_0_2px_rgba(0,0,0,.4)]">Đã bán {p.sold}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {data.malls.length > 0 && (
        <section className="card p-4">
          <div className="mb-3.5 flex flex-wrap items-center gap-3">
            <b className="text-lg font-extrabold text-brand">GIÁ TỐT MALL</b>
            <span className="flex flex-wrap gap-3.5 text-xs text-muted"><span>✓ Chính hãng 100%</span><span>✓ Đổi trả 15 ngày</span><span>✓ Giao nhanh</span></span>
          </div>
          <div className="grid items-start gap-3 md:grid-cols-[minmax(0,280px)_1fr]">
            <div className="flex flex-col overflow-hidden rounded-lg bg-[linear-gradient(135deg,#FDEDE4,#FFF3D1)]">
              <div className="mx-auto aspect-[5/6] w-full max-w-[340px]">
                <BannerSlider banners={MALL_BANNERS} interval={5000} />
              </div>
              <div className="flex flex-col p-4">
                <span className="text-xs text-muted">Giá Tốt Mall</span>
                <b className="text-lg leading-snug text-brand">Thương hiệu chính hãng, ưu đãi đến 40%</b>
              </div>
            </div>
            <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))' }}>
              {data.malls.map((m, i) => {
                const [bg, fg] = MALL_PAL[i % MALL_PAL.length];
                return (
                  <Link key={m.id} href={`/shop/${m.id}`} className="flex flex-col overflow-hidden rounded-lg border border-line hover:border-brand">
                    <div className="relative h-20 bg-cover bg-center" style={m.cover ? { backgroundImage: `url(${m.cover})` } : { background: bg }}>
                      {m.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.logo} alt="" className="absolute -bottom-4 left-2.5 h-10 w-10 rounded-full border-2 border-white bg-white object-contain shadow" />
                      ) : (
                        <div className="absolute -bottom-4 left-2.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-base font-bold" style={{ background: fg, color: bg }}>{m.name[0]}</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5 px-2.5 pb-2 pt-5">
                      <span className="self-start rounded-sm bg-brand px-1.5 text-[10px] font-semibold text-white">Mall</span>
                      <span className="text-[13px] font-medium">{m.name}</span>
                      <span className="text-xs text-brand">★ {m.rating.toFixed(1)} · {m.city}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <b className="mr-2 text-[15px]">GỢI Ý HÔM NAY</b>
          {SORTS.map((l, i) => (
            <button key={l} onClick={() => setSort(i)} className={`pill ${sort === i ? 'pill-on' : 'pill-off'}`}>{l}</button>
          ))}
        </div>
        <ProductGrid items={suggestions} />
        <div className="mt-4 text-center">
          <Link href="/search" className="btn-ghost px-16">Xem thêm</Link>
        </div>
      </section>
    </div>
  );
}
