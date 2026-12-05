'use client';

import { useState } from 'react';
import { PageTitle } from '@/components/DashboardShell';
import { Modal } from '@/components/Modal';
import { Loading, StatusBadge } from '@/components/ui';
import { api, useApi } from '@/lib/api';
import { useApp } from '@/lib/app-context';
import { date, vnd } from '@/lib/format';
import type { Voucher } from '@/lib/types';

interface Form { name: string; code: string; discount: string; minOrder: string; quantity: string; kind: 'DISCOUNT' | 'SHIPPING'; expiresAt: string; active: boolean }
const EMPTY: Form = { name: '', code: '', discount: '', minOrder: '', quantity: '1000', kind: 'DISCOUNT', expiresAt: '', active: true };

// Ô date theo giờ máy (yyyy-mm-dd); hạn dùng tính đến 23:59:59 của ngày chọn.
const toInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const toIso = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null);
const today = () => toInput(new Date().toISOString());

function status(v: Voucher): [string, string] {
  if (!v.active) return ['Tạm dừng', 'text-muted'];
  if (v.expiresAt && new Date(v.expiresAt).getTime() < Date.now()) return ['Hết hạn', 'text-red-700'];
  if (v.used >= v.quantity) return ['Hết lượt', 'text-red-700'];
  return ['Đang chạy', 'text-ok'];
}

/** Kiểm tra phía giao diện, trùng với ràng buộc ở máy chủ. */
function validate(f: Form, used = 0, editing = false): string {
  if (f.name.trim().length < 3) return 'Tên chương trình tối thiểu 3 ký tự';
  if (f.code && !/^[A-Za-z0-9]{4,20}$/.test(f.code)) return 'Mã gồm 4-20 chữ cái hoặc số, không dấu, không khoảng trắng';
  const discount = +f.discount, minOrder = +f.minOrder || 0, quantity = +f.quantity;
  if (!discount || discount < 1000) return 'Mức giảm tối thiểu 1.000đ';
  if (f.kind === 'DISCOUNT' && minOrder > 0 && discount > minOrder) return 'Mức giảm không được lớn hơn đơn tối thiểu';
  if (!quantity || quantity < 1) return 'Số lượt tối thiểu là 1';
  if (quantity < used) return `Số lượt không được nhỏ hơn số đã dùng (${vnd(used)})`;
  if (!editing && f.expiresAt && f.expiresAt < today()) return 'Hạn sử dụng phải từ hôm nay trở đi';
  return '';
}

/** Các ô nhập dùng chung cho tạo và sửa voucher. */
function VoucherFields({ f, set, codeLocked }: { f: Form; set: (k: keyof Form, v: string | boolean) => void; codeLocked?: string }) {
  return (
    <>
      <label className="label">Tên chương trình
        <input required className="input" placeholder="VD: Giảm 50.000đ đơn từ 300K" value={f.name} onChange={(e) => set('name', e.target.value)} />
      </label>
      <label className="label">Mã voucher
        <input className="input font-mono uppercase" placeholder="Bỏ trống để tự sinh" value={f.code} maxLength={20} disabled={!!codeLocked}
          onChange={(e) => set('code', e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())} />
        {codeLocked && <span className="text-xs">{codeLocked}</span>}
      </label>
      <div className="flex gap-2">
        {([['DISCOUNT', 'Giảm giá'], ['SHIPPING', 'Vận chuyển']] as const).map(([k, l]) => (
          <button type="button" key={k} onClick={() => set('kind', k)} className={`pill flex-1 rounded-md ${f.kind === k ? 'pill-on' : 'pill-off'}`}>{l}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="label">{f.kind === 'SHIPPING' ? 'Giảm phí ship tối đa (đ)' : 'Mức giảm (đ)'}
          <input required type="number" min={1000} step={1000} className="input" placeholder="50000" value={f.discount} onChange={(e) => set('discount', e.target.value)} />
        </label>
        <label className="label">Đơn tối thiểu (đ)
          <input type="number" min={0} step={1000} className="input" placeholder="0" value={f.minOrder} onChange={(e) => set('minOrder', e.target.value)} />
        </label>
        <label className="label">Tổng số lượt
          <input required type="number" min={1} className="input" value={f.quantity} onChange={(e) => set('quantity', e.target.value)} />
        </label>
        <label className="label">Hạn sử dụng (trống = không hạn)
          <input type="date" className="input" value={f.expiresAt} onChange={(e) => set('expiresAt', e.target.value)} />
        </label>
      </div>
    </>
  );
}

function EditVoucher({ v, onClose, onSaved }: { v: Voucher; onClose: () => void; onSaved: () => void }) {
  const { toast } = useApp();
  const [f, setF] = useState<Form>({
    name: v.name, code: v.code, discount: String(v.discount), minOrder: String(v.minOrder), quantity: String(v.quantity), kind: v.kind, expiresAt: toInput(v.expiresAt), active: v.active,
  });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Form, val: string | boolean) => setF((x) => ({ ...x, [k]: val }));
  const error = validate(f, v.used, true);
  const changedMoney = +f.discount !== v.discount || (+f.minOrder || 0) !== v.minOrder || f.kind !== v.kind;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (error) return;
    setBusy(true);
    try {
      await api(`/admin/vouchers/${v.id}`, {
        method: 'PATCH',
        body: {
          name: f.name.trim(), discount: +f.discount, minOrder: +f.minOrder || 0, quantity: +f.quantity, kind: f.kind,
          active: f.active, ...(f.code && f.code !== v.code ? { code: f.code } : {}),
          // Chỉ gửi hạn dùng khi đổi ngày, để không làm lệch giờ hết hạn đang có.
          ...(f.expiresAt !== toInput(v.expiresAt) ? { expiresAt: toIso(f.expiresAt) } : {}),
        },
      });
      toast(`Đã lưu voucher ${f.code || v.code}`);
      onSaved();
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <Modal title={`Sửa voucher ${v.code}`} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5 rounded-md bg-canvas px-3.5 py-2.5 text-[13px]">
          <div className="flex justify-between"><span className="text-muted">Đã dùng</span><b>{vnd(v.used)} / {vnd(+f.quantity || 0)} lượt</b></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand" style={{ width: `${Math.min(100, (v.used / Math.max(1, +f.quantity || 1)) * 100)}%` }} /></div>
        </div>
        <VoucherFields f={f} set={set} codeLocked={v.used > 0 ? `Đã có ${vnd(v.used)} lượt dùng nên không đổi được mã.` : undefined} />
        <label className="flex items-center gap-2 text-[13px]">
          <input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} className="accent-[#D9480F]" />
          Đang chạy (bỏ chọn để tạm dừng)
        </label>
        {changedMoney && v.used > 0 && <div className="rounded-md bg-gold-light px-3 py-2 text-xs">Mức giảm mới chỉ áp dụng cho đơn đặt sau khi lưu; các đơn đã dùng voucher giữ nguyên.</div>}
        {error && <span className="text-xs text-red-700">{error}</span>}
        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <button type="button" onClick={onClose} className="btn-ghost">Hủy</button>
          <button disabled={busy || !!error} className="btn-primary disabled:opacity-50">{busy ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminVouchers() {
  const { toast } = useApp();
  const { data, reload } = useApi<Voucher[]>('/admin/vouchers');
  const [f, setF] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const set = (k: keyof Form, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const [tried, setTried] = useState(false);
  const error = validate(f);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (error) return;
    try {
      await api('/admin/vouchers', {
        body: { name: f.name.trim(), code: f.code || undefined, discount: +f.discount, minOrder: +f.minOrder || 0, quantity: +f.quantity || 1000, kind: f.kind, expiresAt: toIso(f.expiresAt) || undefined },
      });
      setF(EMPTY);
      setTried(false);
      toast('Đã tạo voucher sàn');
      reload();
    } catch (e2) { toast((e2 as Error).message); }
  };

  return (
    <>
      <PageTitle>Voucher sàn</PageTitle>
      <div className="flex flex-wrap items-start gap-3.5">
        <form onSubmit={create} className="card flex flex-1 basis-80 flex-col gap-3 p-5">
          <b>Tạo voucher</b>
          <VoucherFields f={f} set={set} />
          {tried && error && <span className="text-xs text-red-700">{error}</span>}
          <button className="btn-primary">Tạo voucher</button>
        </form>
        <div className="card flex flex-[1.5_1_380px] flex-col p-5">
          <b className="mb-2">Chương trình hiện có</b>
          {!data ? <Loading /> : data.map((v) => {
            const [st, color] = status(v);
            const pct = Math.min(100, (v.used / Math.max(1, v.quantity)) * 100);
            return (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line py-3.5">
                <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
                  <b className="text-sm">{v.name} <span className="font-mono text-xs text-brand">{v.code}</span></b>
                  <span className="text-xs text-muted">
                    {v.kind === 'SHIPPING' ? 'Vận chuyển' : 'Giảm giá'} · Giảm {vnd(v.discount)}đ · Đơn từ {vnd(v.minOrder)}đ{v.expiresAt && ` · HSD ${date(v.expiresAt)}`}
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand" style={{ width: `${pct}%` }} /></div>
                    <span className="whitespace-nowrap">Đã dùng {vnd(v.used)}/{vnd(v.quantity)}</span>
                    <span className={`whitespace-nowrap font-medium ${color}`}>· {st}</span>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => setEditing(v)} className="btn-outline h-9 py-0">Sửa</button>
                  <StatusBadge on={v.active} onLabel="Đang chạy" offLabel="Tạm dừng" onClick={async () => {
                    try { await api(`/admin/vouchers/${v.id}/toggle`, { method: 'POST' }); reload(); } catch (e) { toast((e as Error).message); }
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {editing && <EditVoucher v={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}
