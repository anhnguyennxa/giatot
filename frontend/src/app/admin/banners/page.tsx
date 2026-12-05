'use client';

import { useState } from 'react';
import { BannerCard } from '@/components/BannerSlider';
import { PageTitle } from '@/components/DashboardShell';
import { Modal } from '@/components/Modal';
import { Loading, StatusBadge } from '@/components/ui';
import { api, useApi } from '@/lib/api';
import { useApp } from '@/lib/app-context';
import { date } from '@/lib/format';
import type { Banner } from '@/lib/types';

/** Ảnh banner có sẵn trong frontend/public/images/banners để chọn nhanh. */
const LIBRARY = ['maybelline', 'omo', 'fwee', 'thoi-trang', 'bidv', 'bitis-hunter', 'torriden', 'mall-1', 'mall-2', 'flash-sale'].map((n) => `/images/banners/${n}.jpg`);
/** Liên kết hay dùng. */
const LINKS: [string, string][] = [['/vouchers', 'Voucher'], ['/search?sort=bestseller', 'Bán chạy'], ['/search?mall=1', 'Giá Tốt Mall'], ['/search?sort=newest', 'Hàng mới']];

interface Form { title: string; subtitle: string; image: string; link: string; startsAt: string; endsAt: string; active: boolean }
const EMPTY: Form = { title: '', subtitle: '', image: '', link: '', startsAt: '', endsAt: '', active: true };

// Ô date dùng yyyy-mm-dd theo giờ máy; gửi lên ISO: bắt đầu 00:00, kết thúc 23:59:59 của ngày chọn.
const toInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const toIso = (d: string, end: boolean) => (d ? new Date(`${d}T${end ? '23:59:59' : '00:00:00'}`).toISOString() : null);

function status(b: Banner): [string, string] {
  const now = Date.now();
  if (!b.active) return ['Đã ẩn', 'text-muted'];
  if (b.startsAt && new Date(b.startsAt).getTime() > now) return [`Chờ chạy từ ${date(b.startsAt)}`, 'text-warn'];
  if (b.endsAt && new Date(b.endsAt).getTime() < now) return [`Hết hạn ${date(b.endsAt)}`, 'text-red-700'];
  return ['Đang chạy', 'text-ok'];
}

function BannerForm({ banner, side, onClose, onSaved }: { banner: Banner | null; side: boolean; onClose: () => void; onSaved: () => void }) {
  const { toast } = useApp();
  const [f, setF] = useState<Form>(
    banner
      ? { title: banner.title, subtitle: banner.subtitle ?? '', image: banner.image ?? '', link: banner.link ?? '', startsAt: toInput(banner.startsAt), endsAt: toInput(banner.endsAt), active: banner.active }
      : EMPTY,
  );
  const [busy, setBusy] = useState(false);
  const [imgError, setImgError] = useState(false);
  const set = (k: keyof Form, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const dateError = f.startsAt && f.endsAt && f.endsAt < f.startsAt ? 'Ngày kết thúc phải sau ngày bắt đầu' : '';
  const preview: Banner = { id: banner?.id ?? 0, position: 0, title: f.title || 'Tiêu đề banner', subtitle: f.subtitle || null, image: imgError ? null : f.image || null, link: null, active: true, startsAt: null, endsAt: null };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dateError) return;
    setBusy(true);
    const body = {
      title: f.title.trim(), subtitle: f.subtitle.trim() || null, image: f.image.trim() || null, link: f.link.trim() || null,
      startsAt: toIso(f.startsAt, false), endsAt: toIso(f.endsAt, true), ...(banner ? { active: f.active } : {}),
    };
    try {
      if (banner) await api(`/admin/banners/${banner.id}`, { method: 'PATCH', body });
      else await api('/admin/banners', { body });
      toast(banner ? 'Đã lưu thay đổi banner' : 'Đã thêm banner');
      onSaved();
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <Modal title={banner ? 'Sửa banner' : 'Thêm banner'} onClose={onClose} wide>
      <form onSubmit={save} className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] text-muted">Xem trước ({side ? 'banner phụ bên phải' : 'slider trang chủ'})</span>
          <div inert className={side ? 'mx-auto aspect-[2/1] w-full max-w-sm' : 'aspect-[10/3] w-full'}>
            <BannerCard b={preview} i={side ? 1 : 0} big={!side} className="pointer-events-none h-full" />
          </div>
          {imgError && <span className="text-xs text-red-700">Không tải được ảnh này, kiểm tra lại đường dẫn.</span>}
        </div>

        <label className="label">Tiêu đề (cũng là chữ thay thế cho ảnh)
          <input required minLength={3} className="input" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="VD: Phấn nước Maybelline · Ưu đãi đến 40%" />
        </label>
        <label className="label">Dòng phụ (nhóm, chỉ hiện khi banner không có ảnh)
          <input className="input" value={f.subtitle} onChange={(e) => set('subtitle', e.target.value)} placeholder="VD: Sắc đẹp" />
        </label>

        <div className="flex flex-col gap-1.5">
          <label className="label">Ảnh banner (tỉ lệ khoảng 10:3)
            <input className="input" value={f.image} onChange={(e) => { setImgError(false); set('image', e.target.value); }} placeholder="/images/banners/ten-anh.jpg hoặc https://..." />
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {LIBRARY.map((src) => (
              <button key={src} type="button" onClick={() => { setImgError(false); set('image', src); }} title={src}
                className={`h-11 w-28 flex-none overflow-hidden rounded border-2 ${f.image === src ? 'border-brand' : 'border-transparent hover:border-line'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
            {f.image && <button type="button" onClick={() => set('image', '')} className="flex-none px-2 text-xs text-muted hover:text-red-700">Bỏ ảnh</button>}
          </div>
          {/* Ảnh ẩn để phát hiện đường dẫn hỏng */}
          {f.image && !imgError && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={f.image} alt="" className="hidden" onError={() => setImgError(true)} />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="label">Liên kết khi bấm vào banner
            <input className="input" value={f.link} onChange={(e) => set('link', e.target.value)} placeholder="/category/12, /search?q=son hoặc https://..." />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {LINKS.map(([href, l]) => <button key={href} type="button" onClick={() => set('link', href)} className={`chip ${f.link === href ? 'chip-on' : 'chip-off'}`}>{l}</button>)}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="label">Bắt đầu chạy (để trống = ngay)
            <input type="date" className="input" value={f.startsAt} onChange={(e) => set('startsAt', e.target.value)} />
          </label>
          <label className="label">Kết thúc (để trống = không giới hạn)
            <input type="date" className="input" value={f.endsAt} min={f.startsAt || undefined} onChange={(e) => set('endsAt', e.target.value)} />
          </label>
        </div>
        {dateError && <span className="-mt-2 text-xs text-red-700">{dateError}</span>}

        {banner && (
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} className="accent-[#D9480F]" />
            Hiện banner trên trang chủ
          </label>
        )}

        <div className="flex justify-end gap-2 border-t border-line pt-3.5">
          <button type="button" onClick={onClose} className="btn-ghost">Hủy</button>
          <button disabled={busy || !!dateError} className="btn-primary disabled:opacity-50">{busy ? 'Đang lưu...' : banner ? 'Lưu thay đổi' : 'Thêm banner'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminBanners() {
  const { toast } = useApp();
  const { data, reload, setData } = useApi<Banner[]>('/admin/banners');
  const [editing, setEditing] = useState<Banner | 'new' | null>(null);

  // Giống trang chủ: khi có từ 3 banner, 2 banner cuối là banner phụ, còn lại chạy trong slider.
  const isSide = (i: number) => !!data && data.length >= 3 && i >= data.length - 2;
  const move = async (b: Banner, dir: number) => setData(await api<Banner[]>(`/admin/banners/${b.id}/move`, { body: { dir } }));
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); reload(); } catch (e) { toast((e as Error).message); } };

  return (
    <>
      <PageTitle actions={<button onClick={() => setEditing('new')} className="btn-primary">+ Thêm banner</button>}>Banner trang chủ</PageTitle>
      {!data ? <Loading /> : (
        <div className="flex flex-col gap-2.5">
          {data.map((b, i) => {
            const [st, stColor] = status(b);
            return (
              <div key={b.id} className={`card flex flex-wrap items-center gap-3.5 px-4 py-3.5 ${b.active ? '' : 'opacity-60'}`}>
                <button onClick={() => setEditing(b)} className="flex-none overflow-hidden rounded-md" aria-label={`Sửa banner ${b.title}`}>
                  {b.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.image} alt="" className="h-12 w-40 object-cover" />
                  ) : (
                    <div className={`flex h-12 w-40 items-end p-2 text-[11px] font-semibold ${isSide(i) ? 'bg-gold-light text-gold-dark' : 'bg-brand text-white'}`}>banner {i + 1}</div>
                  )}
                </button>
                <div className="flex flex-1 basis-56 flex-col gap-0.5">
                  <b className="text-sm">{b.title}</b>
                  <span className="text-xs text-muted">{isSide(i) ? 'Banner phụ bên phải' : `Slider · ảnh ${i + 1}`}{b.subtitle && ` · ${b.subtitle}`}{b.link && ` · ${b.link}`}</span>
                  <span className={`text-xs font-medium ${stColor}`}>
                    {st}{b.active && b.endsAt && new Date(b.endsAt).getTime() >= Date.now() && ` · đến ${date(b.endsAt)}`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button onClick={() => move(b, -1)} disabled={i === 0} className="h-9 w-9 rounded-md border border-line bg-white disabled:opacity-40" aria-label="Lên">↑</button>
                  <button onClick={() => move(b, 1)} disabled={i === data.length - 1} className="h-9 w-9 rounded-md border border-line bg-white disabled:opacity-40" aria-label="Xuống">↓</button>
                  <button onClick={() => setEditing(b)} className="btn-outline h-9 py-0">Sửa</button>
                  <StatusBadge on={b.active} onLabel="Đang hiện" offLabel="Đã ẩn" onClick={() => run(() => api(`/admin/banners/${b.id}`, { method: 'PATCH', body: { active: !b.active } }))} />
                  <button onClick={() => confirm(`Xóa banner "${b.title}"?`) && run(() => api(`/admin/banners/${b.id}`, { method: 'DELETE' }))} className="px-2 text-sm text-muted hover:text-red-700">Xóa</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {editing && (
        <BannerForm
          banner={editing === 'new' ? null : editing}
          side={editing === 'new' ? false : isSide(data?.findIndex((b) => b.id === editing.id) ?? 0)}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
    </>
  );
}
