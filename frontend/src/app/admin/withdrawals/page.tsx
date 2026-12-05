'use client';

import { useState } from 'react';
import { PageTitle } from '@/components/DashboardShell';
import { Empty, Loading, Stat } from '@/components/ui';
import { api, useApi } from '@/lib/api';
import { useApp } from '@/lib/app-context';
import { dateTime, vnd } from '@/lib/format';

interface Row {
  id: number; amount: number; status: string; note: string; bankInfo: string | null; rejectReason: string | null; processedAt: string | null; createdAt: string;
  shop: { id: number; name: string; balance: number; bank: string | null; owner: { name: string; email: string } };
}
interface Data { summary: { pendingCount: number; pendingAmount: number; doneMonthCount: number; doneMonthAmount: number }; rows: Row[] }

const TABS: [string, string][] = [['PENDING', 'Chờ duyệt'], ['DONE', 'Đã chuyển'], ['REJECTED', 'Đã từ chối'], ['', 'Tất cả']];
const ST: Record<string, [string, string]> = { 'Đang xử lý': ['Chờ duyệt', 'text-warn'], 'Hoàn tất': ['Đã chuyển khoản', 'text-ok'], 'Từ chối': ['Đã từ chối', 'text-red-700'] };
const REASONS = ['Thông tin tài khoản không khớp tên chủ shop', 'Shop đang có khiếu nại chưa xử lý', 'Nghi ngờ giao dịch bất thường'];

export default function AdminWithdrawals() {
  const { toast } = useApp();
  const [tab, setTab] = useState('PENDING');
  const [rejecting, setRejecting] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const { data, reload } = useApi<Data>(`/admin/withdrawals${tab ? `?status=${tab}` : ''}`);

  const approve = async (r: Row) => {
    if (!confirm(`Xác nhận đã chuyển ${vnd(r.amount)}đ cho ${r.shop.name}?\n${r.bankInfo ?? ''}`)) return;
    try { await api(`/admin/withdrawals/${r.id}/approve`, { method: 'POST' }); toast(`Đã duyệt rút ${vnd(r.amount)}đ cho ${r.shop.name}`); reload(); window.dispatchEvent(new Event('admin:todos')); } catch (e) { toast((e as Error).message); }
  };
  const reject = async (r: Row) => {
    try {
      await api(`/admin/withdrawals/${r.id}/reject`, { method: 'POST', body: { reason } });
      toast(`Đã từ chối, hoàn ${vnd(r.amount)}đ vào ví ${r.shop.name}`);
      setRejecting(null); setReason(''); reload(); window.dispatchEvent(new Event('admin:todos'));
    } catch (e) { toast((e as Error).message); }
  };

  return (
    <>
      <PageTitle>Duyệt rút tiền người bán</PageTitle>
      {data && (
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
          <Stat label="Yêu cầu chờ duyệt" value={data.summary.pendingCount} sub={`${vnd(data.summary.pendingAmount)}đ`} />
          <Stat label="Đã chuyển tháng này" value={`${vnd(data.summary.doneMonthAmount)}đ`} sub={`${data.summary.doneMonthCount} yêu cầu`} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">{TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`pill ${tab === k ? 'pill-on' : 'pill-off'}`}>{l}</button>)}</div>
      {!data ? <Loading /> : data.rows.length === 0 ? <Empty>Không có yêu cầu rút tiền</Empty> : (
        <div className="flex flex-col gap-2.5">
          {data.rows.map((r) => {
            const [label, color] = ST[r.status] ?? [r.status, 'text-muted'];
            return (
              <div key={r.id} className="card flex flex-col gap-3 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <b className="text-sm">RT-{String(r.id).padStart(5, '0')} · {r.shop.name}</b>
                  <b className={`text-[13px] ${color}`}>{label}</b>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] text-muted">
                  <span>Số tiền: <b className="text-base text-brand">{vnd(r.amount)}đ</b></span>
                  <span>Chủ shop: <b className="text-ink">{r.shop.owner.name}</b> ({r.shop.owner.email})</span>
                  <span>Gửi lúc: {dateTime(r.createdAt)}</span>
                  {r.processedAt && <span>Xử lý lúc: {dateTime(r.processedAt)}</span>}
                </div>
                <div className="rounded-md bg-canvas px-3.5 py-3 text-[13px] leading-relaxed">
                  <div>Tài khoản nhận: <b>{r.bankInfo ?? 'Không có'}</b></div>
                  {r.status === 'Đang xử lý' && <div className="text-muted">Số dư còn lại trong ví shop: {vnd(r.shop.balance)}đ</div>}
                  {r.rejectReason && <div className="text-red-700">Lý do từ chối: {r.rejectReason}</div>}
                </div>
                {r.status === 'Đang xử lý' && (rejecting === r.id ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap gap-2">{REASONS.map((x) => <button key={x} onClick={() => setReason(x)} className={`chip ${reason === x ? 'chip-on' : 'chip-off'}`}>{x}</button>)}</div>
                    <input autoFocus className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do từ chối (gửi cho người bán)" />
                    <div className="flex flex-wrap gap-2">
                      <button disabled={!reason.trim()} onClick={() => reject(r)} className="btn-danger disabled:opacity-50">Xác nhận từ chối và hoàn tiền</button>
                      <button onClick={() => { setRejecting(null); setReason(''); }} className="btn-ghost">Hủy</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => approve(r)} className="btn-primary">Đã chuyển khoản, duyệt</button>
                    <button onClick={() => { setRejecting(r.id); setReason(''); }} className="btn-danger">Từ chối</button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
