'use client';

import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { PageTitle } from '@/components/DashboardShell';
import { CopyButton, Modal } from '@/components/Modal';
import { Empty, Loading, Stat } from '@/components/ui';
import { api, useApi } from '@/lib/api';
import { useApp } from '@/lib/app-context';
import { dateTime, vnd } from '@/lib/format';
import { vietQrPayload } from '@/lib/vietqr';

interface Payee { bankName: string; bankAccount: string; bankHolder: string }
interface Row {
  id: number; code: string; transferContent: string; amount: number; status: string; note: string;
  bankInfo: string | null; payee: Payee | null; rejectReason: string | null; transferRef: string | null; processedAt: string | null; createdAt: string;
  shop: { id: number; name: string; balance: number; bank: string | null; owner: { name: string; email: string } };
}
interface Data { demo: boolean; summary: { pendingCount: number; pendingAmount: number; doneMonthCount: number; doneMonthAmount: number }; rows: Row[] }

const TABS: [string, string][] = [['PENDING', 'Chờ duyệt'], ['DONE', 'Đã chuyển'], ['REJECTED', 'Đã từ chối'], ['CANCELLED', 'Người bán hủy'], ['', 'Tất cả']];
const ST: Record<string, [string, string]> = {
  'Đang xử lý': ['Chờ duyệt', 'text-warn'],
  'Hoàn tất': ['Đã chuyển khoản', 'text-ok'],
  'Từ chối': ['Đã từ chối', 'text-red-700'],
  'Đã hủy': ['Người bán đã hủy', 'text-muted'],
};
const REASONS = ['Thông tin tài khoản không khớp tên chủ shop', 'Shop đang có khiếu nại chưa xử lý', 'Nghi ngờ giao dịch bất thường'];
const notifyTodos = () => window.dispatchEvent(new Event('admin:todos'));
const isDemoRef = (r?: string | null) => !!r && r.startsWith('DEMO');
/** Mã giao dịch giả lập: DEMO + thời gian + 3 số ngẫu nhiên, ví dụ DEMO261205154233817. */
function demoRef() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `DEMO${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${Math.floor(100 + Math.random() * 900)}`;
}

/** Hộp thoại chuyển khoản: QR VietQR, thông tin sao chép nhanh, nhập mã giao dịch để duyệt. */
function TransferDialog({ row, demo, onClose, onDone }: { row: Row; demo: boolean; onClose: () => void; onDone: () => void }) {
  const { toast } = useApp();
  const [qr, setQr] = useState<string | null>(null);
  const [ref, setRef] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const p = row.payee;
  const payload = useMemo(
    () => (p ? vietQrPayload({ bankName: p.bankName, account: p.bankAccount, amount: row.amount, content: row.transferContent }) : null),
    [p, row.amount, row.transferContent],
  );
  useEffect(() => {
    if (payload) QRCode.toDataURL(payload, { width: 220, margin: 1, errorCorrectionLevel: 'M' }).then(setQr).catch(() => setQr(null));
  }, [payload]);

  const refOk = /^[A-Za-z0-9.\-]{4,40}$/.test(ref.trim());
  // Demo: không chuyển tiền thật, chỉ tạo mã giao dịch giả lập và tích xác nhận giúp admin.
  const simulate = () => {
    setSimulating(true);
    setTimeout(() => {
      setRef(demoRef());
      setChecked(true);
      setSimulating(false);
      toast('Đã giả lập chuyển khoản thành công, bấm "Xác nhận đã chuyển khoản" để duyệt');
    }, 900);
  };
  const approve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refOk || !checked) return;
    setBusy(true);
    try {
      await api(`/admin/withdrawals/${row.id}/approve`, { method: 'POST', body: { reference: ref.trim() } });
      toast(`Đã duyệt ${row.code}: chuyển ${vnd(row.amount)}đ cho ${row.shop.name}`);
      onDone();
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  };

  const lines: [string, string, string?][] = p
    ? [['Ngân hàng', p.bankName], ['Số tài khoản', p.bankAccount, p.bankAccount], ['Chủ tài khoản', p.bankHolder, p.bankHolder], ['Số tiền', `${vnd(row.amount)}đ`, String(row.amount)], ['Nội dung', row.transferContent, row.transferContent]]
    : [];

  return (
    <Modal title={`Chuyển khoản ${row.code} · ${row.shop.name}`} onClose={onClose} wide>
      {demo && p && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-gold bg-gold-light px-3.5 py-3 text-[13px]">
          <span className="flex-1"><b>Chế độ demo:</b> tài khoản nhận là dữ liệu mẫu, <b>đừng quét QR để chuyển tiền thật</b>. Dùng nút giả lập để tạo mã giao dịch demo.</span>
          <button type="button" onClick={simulate} disabled={simulating || busy} className="btn-primary shrink-0 disabled:opacity-60">{simulating ? 'Đang chuyển khoản...' : 'Giả lập chuyển khoản'}</button>
        </div>
      )}
      {!p ? (
        <div className="rounded-md bg-red-50 px-3.5 py-3 text-[13px] text-red-700">Yêu cầu không có tài khoản nhận. Hãy từ chối để hoàn tiền cho người bán.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
          <div className="flex flex-col items-center gap-2">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`Mã VietQR chuyển ${vnd(row.amount)}đ`} className="h-[220px] w-[220px] rounded-md border border-line" />
            ) : (
              <div className="flex h-[220px] w-[220px] items-center justify-center rounded-md border border-dashed border-line p-4 text-center text-xs text-muted">
                {payload ? 'Đang tạo mã QR...' : `Chưa hỗ trợ QR cho ${p.bankName}, vui lòng chuyển thủ công`}
              </div>
            )}
            <span className="text-center text-xs text-muted">Quét bằng app ngân hàng: tự điền người nhận, số tiền và nội dung</span>
          </div>
          <div className="flex flex-col gap-2 text-[13px]">
            {lines.map(([k, v, copy]) => (
              <div key={k} className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0">
                <span className="text-muted">{k}</span>
                <span className="flex items-center gap-2 text-right">
                  <b className={k === 'Số tiền' ? 'text-base text-brand' : ''}>{v}</b>
                  {copy && <CopyButton value={copy} />}
                </span>
              </div>
            ))}
            <div className="rounded-md bg-canvas px-3 py-2 text-xs leading-relaxed text-muted">
              Ví shop hiện còn {vnd(row.shop.balance)}đ (số tiền rút đã được tạm giữ khi người bán gửi yêu cầu).
            </div>
          </div>
        </div>
      )}
      {p && (
        <form onSubmit={approve} className="flex flex-col gap-3 border-t border-line pt-4">
          <label className="label">Mã giao dịch ngân hàng (trên biên lai chuyển khoản)
            <input className="input uppercase" value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} placeholder="VD: FT26339123456" maxLength={40} />
            {ref && !refOk && <span className="text-xs text-red-700">Gồm 4-40 ký tự chữ, số, dấu chấm hoặc gạch ngang</span>}
            {isDemoRef(ref) && <span className="text-xs text-warn">Mã giao dịch giả lập (demo), người bán sẽ thấy ghi chú này.</span>}
          </label>
          <label className="flex items-start gap-2 text-[13px]">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 accent-[#D9480F]" />
            <span>Tôi đã chuyển đúng <b>{vnd(row.amount)}đ</b> vào tài khoản <b>{p.bankAccount}</b> ({p.bankName}).</span>
          </label>
          {(!refOk || !checked) && <span className="-mt-1 text-xs text-muted">{!refOk ? 'Nhập mã giao dịch ngân hàng' : 'Tích ô xác nhận'} để duyệt{demo ? ' (hoặc bấm Giả lập chuyển khoản ở trên)' : ''}.</span>}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-ghost">Để sau</button>
            <button disabled={busy || !refOk || !checked} className="btn-primary disabled:opacity-50">{busy ? 'Đang duyệt...' : 'Xác nhận đã chuyển khoản'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export default function AdminWithdrawals() {
  const { toast } = useApp();
  const [tab, setTab] = useState('PENDING');
  const [q, setQ] = useState('');
  const [paying, setPaying] = useState<Row | null>(null);
  const [rejecting, setRejecting] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const { data, reload } = useApi<Data>(`/admin/withdrawals${tab ? `?status=${tab}` : ''}`);

  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!data || !k) return data?.rows ?? [];
    return data.rows.filter((r) => [r.code, r.shop.name, r.shop.owner.email, r.transferRef ?? '', r.payee?.bankAccount ?? ''].some((v) => v.toLowerCase().includes(k)));
  }, [data, q]);

  const reject = async (r: Row) => {
    try {
      await api(`/admin/withdrawals/${r.id}/reject`, { method: 'POST', body: { reason } });
      toast(`Đã từ chối ${r.code}, hoàn ${vnd(r.amount)}đ vào ví ${r.shop.name}`);
      setRejecting(null); setReason(''); reload(); notifyTodos();
    } catch (e) { toast((e as Error).message); }
  };

  return (
    <>
      <PageTitle>Duyệt rút tiền người bán</PageTitle>
      {data?.demo && <div className="rounded-md border border-gold bg-gold-light px-4 py-2.5 text-[13px]">Đang ở <b>chế độ demo chi trả</b>: duyệt bằng nút &quot;Giả lập chuyển khoản&quot;, không cần chuyển tiền thật. Đặt <code>PAYOUT_MODE=live</code> ở backend để dùng chuyển khoản thật.</div>}
      {data && (
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
          <Stat label="Yêu cầu chờ duyệt" value={data.summary.pendingCount} sub={`${vnd(data.summary.pendingAmount)}đ cần chuyển`} />
          <Stat label="Đã chuyển tháng này" value={`${vnd(data.summary.doneMonthAmount)}đ`} sub={`${data.summary.doneMonthCount} yêu cầu`} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`pill ${tab === k ? 'pill-on' : 'pill-off'}`}>{l}</button>)}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã RT, shop, email, số TK, mã GD" className="input ml-auto max-w-xs py-1.5" />
      </div>
      {!data ? <Loading /> : rows.length === 0 ? <Empty>{q ? 'Không có yêu cầu khớp từ khóa' : 'Không có yêu cầu rút tiền'}</Empty> : (
        <div className="flex flex-col gap-2.5">
          {rows.map((r) => {
            const [label, color] = ST[r.status] ?? [r.status, 'text-muted'];
            const pending = r.status === 'Đang xử lý';
            return (
              <div key={r.id} className="card flex flex-col gap-3 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <b className="text-sm">{r.code} · {r.shop.name}</b>
                  <b className={`text-[13px] ${color}`}>{label}</b>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] text-muted">
                  <span>Số tiền: <b className="text-base text-brand">{vnd(r.amount)}đ</b></span>
                  <span>Chủ shop: <b className="text-ink">{r.shop.owner.name}</b> ({r.shop.owner.email})</span>
                  <span>Gửi lúc: {dateTime(r.createdAt)}</span>
                  {r.processedAt && <span>Xử lý lúc: {dateTime(r.processedAt)}</span>}
                </div>
                <div className="flex flex-col gap-1 rounded-md bg-canvas px-3.5 py-3 text-[13px] leading-relaxed">
                  {r.payee ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span>Tài khoản nhận: <b>{r.payee.bankName} · {r.payee.bankAccount} · {r.payee.bankHolder}</b></span>
                      {pending && <CopyButton value={r.payee.bankAccount} label="Chép số TK" />}
                    </div>
                  ) : <div>Tài khoản nhận: <b>Không có</b></div>}
                  {pending && <div className="text-muted">Nội dung chuyển khoản: <b className="text-ink">{r.transferContent}</b> · Ví shop còn {vnd(r.shop.balance)}đ</div>}
                  {r.transferRef && <div className="text-ok">Mã giao dịch ngân hàng: <b>{r.transferRef}</b>{isDemoRef(r.transferRef) && <span className="ml-1.5 rounded bg-gold-light px-1.5 text-xs text-ink">giả lập</span>}</div>}
                  {r.rejectReason && <div className="text-red-700">Lý do từ chối: {r.rejectReason}</div>}
                </div>
                {pending && (rejecting === r.id ? (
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
                    <button onClick={() => setPaying(r)} className="btn-primary">Chuyển khoản và duyệt</button>
                    <button onClick={() => { setRejecting(r.id); setReason(''); }} className="btn-danger">Từ chối</button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
      {paying && <TransferDialog row={paying} demo={!!data?.demo} onClose={() => setPaying(null)} onDone={() => { setPaying(null); reload(); notifyTodos(); }} />}
    </>
  );
}
