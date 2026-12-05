'use client';

import { useState } from 'react';
import { PageTitle } from '@/components/DashboardShell';
import { Modal } from '@/components/Modal';
import { Loading } from '@/components/ui';
import { api, useApi } from '@/lib/api';
import { useApp } from '@/lib/app-context';
import { dateTime, vnd } from '@/lib/format';

interface Bank { bankName: string; bankAccount: string; bankHolder: string }
interface Tx { id: number; code?: string; type: string; amount: number; status: string; note: string; bankInfo: string | null; rejectReason: string | null; transferRef: string | null; processedAt: string | null; createdAt: string }
interface Finance {
  balance: number;
  pendingSettlement: number;
  feeThisMonth: number;
  feeRate: number;
  minWithdraw: number;
  withdrawing: { amount: number; count: number };
  bank: Bank | null;
  transactions: Tx[];
}

const BANKS = ['Vietcombank', 'VietinBank', 'BIDV', 'Agribank', 'Techcombank', 'MB Bank', 'ACB', 'VPBank', 'TPBank', 'Sacombank', 'VIB', 'SHB', 'HDBank', 'OCB', 'MSB', 'SeABank'];
const QUICK = [500_000, 1_000_000, 2_000_000];
const STATUS_COLOR: Record<string, string> = { 'Đang xử lý': 'text-warn', 'Từ chối': 'text-red-700', 'Hoàn tất': 'text-ok', 'Đã về ví': 'text-ok', 'Đã hủy': 'text-muted' };
const REFUNDED = ['Từ chối', 'Đã hủy'];
const TX_TABS: [string, string][] = [['', 'Tất cả'], ['WITHDRAW', 'Rút tiền'], ['SETTLEMENT', 'Đối soát'], ['FEE', 'Phí & hoàn tiền']];

const mask = (acc: string) => (acc.length <= 8 ? acc : `${acc.slice(0, 4)}${'*'.repeat(acc.length - 8)}${acc.slice(-4)}`);
/** Bỏ dấu và viết hoa tên chủ tài khoản như trên thẻ ngân hàng. */
const toHolder = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'D').replace(/[^A-Za-z ]/g, '').replace(/\s+/g, ' ').toUpperCase();

function BankForm({ initial, onSaved, onCancel }: { initial: Bank | null; onSaved: (b: Bank) => void; onCancel: () => void }) {
  const { toast } = useApp();
  const [f, setF] = useState<Bank>(initial ?? { bankName: '', bankAccount: '', bankHolder: '' });
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const b = await api<Bank>('/seller/finance/bank', { method: 'PUT', body: { ...f, bankHolder: f.bankHolder.trim() } });
      toast('Đã lưu tài khoản ngân hàng');
      onSaved(b);
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <label className="label">Ngân hàng
        <select required className="input" value={f.bankName} onChange={(e) => setF({ ...f, bankName: e.target.value })}>
          <option value="">Chọn ngân hàng</option>
          {BANKS.map((b) => <option key={b}>{b}</option>)}
        </select>
      </label>
      <label className="label">Số tài khoản
        <input required inputMode="numeric" pattern="\d{6,20}" title="6-20 chữ số" className="input" value={f.bankAccount} onChange={(e) => setF({ ...f, bankAccount: e.target.value.replace(/\D/g, '').slice(0, 20) })} placeholder="VD: 19034821000" />
      </label>
      <label className="label">Tên chủ tài khoản
        <input required minLength={3} className="input uppercase" value={f.bankHolder} onChange={(e) => setF({ ...f, bankHolder: toHolder(e.target.value) })} placeholder="NGUYEN VAN A" />
        <span className="text-xs">Viết IN HOA không dấu, đúng tên trên tài khoản ngân hàng.</span>
      </label>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost">Hủy</button>
        <button disabled={busy} className="btn-primary">{busy ? 'Đang lưu...' : 'Lưu tài khoản'}</button>
      </div>
    </form>
  );
}

function WithdrawForm({ data, onDone, onEditBank }: { data: Finance; onDone: () => void; onEditBank: () => void }) {
  const { toast } = useApp();
  const [raw, setRaw] = useState(String(data.balance));
  const [busy, setBusy] = useState(false);
  const amount = Number(raw || 0);
  const error = !amount ? 'Nhập số tiền cần rút'
    : amount < data.minWithdraw ? `Tối thiểu ${vnd(data.minWithdraw)}đ`
    : amount > data.balance ? `Vượt quá số dư (${vnd(data.balance)}đ)` : '';
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (error) return;
    setBusy(true);
    try {
      await api('/seller/finance/withdraw', { method: 'POST', body: { amount } });
      toast(`Đã gửi yêu cầu rút ${vnd(amount)}đ, chờ Giá Tốt duyệt`);
      onDone();
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  };
  const bank = data.bank!;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-3 rounded-md border border-line px-3.5 py-3 text-[13px]">
        <div className="flex flex-col">
          <span className="text-muted">Tài khoản nhận</span>
          <b>{bank.bankName} · {mask(bank.bankAccount)}</b>
          <span className="text-muted">{bank.bankHolder}</span>
        </div>
        <button type="button" onClick={onEditBank} className="text-brand hover:underline">Đổi</button>
      </div>
      <label className="label">Số tiền rút (đ)
        <input autoFocus inputMode="numeric" className="input text-lg font-semibold" value={amount ? vnd(amount) : ''} onChange={(e) => setRaw(e.target.value.replace(/\D/g, '').slice(0, 12))} placeholder="0" />
        <span className={`text-xs ${error ? 'text-red-700' : ''}`}>{error || `Số dư có thể rút: ${vnd(data.balance)}đ`}</span>
      </label>
      <div className="flex flex-wrap gap-2">
        {QUICK.filter((q) => q <= data.balance).map((q) => <button key={q} type="button" onClick={() => setRaw(String(q))} className="chip chip-off">{vnd(q)}đ</button>)}
        <button type="button" onClick={() => setRaw(String(data.balance))} className="chip chip-off">Rút tất cả</button>
      </div>
      <ul className="list-disc rounded-md bg-canvas py-3 pl-8 pr-3.5 text-xs leading-relaxed text-muted">
        <li>Miễn phí rút tiền, tối thiểu {vnd(data.minWithdraw)}đ mỗi lần.</li>
        <li>Giá Tốt duyệt và chuyển khoản trong 1-2 ngày làm việc.</li>
        <li>Có thể tự hủy khi yêu cầu chưa được duyệt; bị từ chối hoặc hủy thì tiền hoàn ngay vào ví shop.</li>
      </ul>
      <div className="flex justify-end gap-2">
        <button disabled={busy || !!error} className="btn-primary w-full disabled:opacity-50">{busy ? 'Đang gửi...' : `Xác nhận rút ${amount ? vnd(amount) + 'đ' : ''}`}</button>
      </div>
    </form>
  );
}

export default function SellerFinance() {
  const { toast } = useApp();
  const { data, reload } = useApi<Finance>('/seller/finance');
  const [modal, setModal] = useState<'' | 'withdraw' | 'bank'>('');
  const [afterBank, setAfterBank] = useState<'' | 'withdraw'>('');
  const [tab, setTab] = useState('');
  if (!data) return <Loading />;

  const canWithdraw = data.balance >= data.minWithdraw;
  const openWithdraw = () => {
    if (!data.bank) { setAfterBank('withdraw'); setModal('bank'); } else setModal('withdraw');
  };
  const txs = tab ? data.transactions.filter((t) => t.type === tab) : data.transactions;
  const cancel = async (t: Tx) => {
    if (!confirm(`Hủy yêu cầu ${t.code} và hoàn ${vnd(-t.amount)}đ về ví shop?`)) return;
    try { await api(`/seller/finance/withdrawals/${t.id}/cancel`, { method: 'POST' }); toast(`Đã hủy ${t.code}, tiền đã về ví`); reload(); } catch (e) { toast((e as Error).message); }
  };

  return (
    <>
      <PageTitle>Tài chính và đối soát</PageTitle>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
        <div className="flex flex-col gap-1.5 rounded-lg bg-brand p-5 text-white">
          <span className="text-[13px] opacity-90">Số dư có thể rút</span>
          <b className="text-2xl">{vnd(data.balance)}đ</b>
          <button disabled={!canWithdraw} onClick={openWithdraw} className="mt-1.5 self-start rounded-md bg-gold px-4 py-2 text-[13px] font-semibold text-ink disabled:opacity-50">Rút tiền</button>
          {!canWithdraw && <span className="text-xs opacity-90">Cần tối thiểu {vnd(data.minWithdraw)}đ để rút</span>}
        </div>
        <div className="card flex flex-col gap-1.5 p-5">
          <span className="text-[13px] text-muted">Đang rút</span>
          <b className="text-2xl">{vnd(data.withdrawing.amount)}đ</b>
          <span className="text-xs text-muted">{data.withdrawing.count ? `${data.withdrawing.count} yêu cầu chờ Giá Tốt duyệt` : 'Không có yêu cầu đang xử lý'}</span>
        </div>
        <div className="card flex flex-col gap-1.5 p-5">
          <span className="text-[13px] text-muted">Chờ đối soát</span>
          <b className="text-2xl">{vnd(data.pendingSettlement)}đ</b>
          <span className="text-xs text-muted">Về ví khi đơn giao thành công</span>
        </div>
        <div className="card flex flex-col gap-1.5 p-5">
          <span className="text-[13px] text-muted">Phí sàn tháng này</span>
          <b className="text-2xl">{vnd(data.feeThisMonth)}đ</b>
          <span className="text-xs text-muted">Phí cố định 5% + phí thanh toán 2% ({Math.round(data.feeRate * 100)}%)</span>
        </div>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex flex-col gap-0.5 text-[13px]">
          <span className="text-muted">Tài khoản ngân hàng nhận tiền</span>
          {data.bank ? (
            <b className="text-sm">{data.bank.bankName} · {mask(data.bank.bankAccount)} · {data.bank.bankHolder}</b>
          ) : (
            <span className="text-warn">Chưa có tài khoản. Thêm tài khoản để rút tiền.</span>
          )}
        </div>
        <button onClick={() => { setAfterBank(''); setModal('bank'); }} className="btn-outline">{data.bank ? 'Thay đổi' : '+ Thêm tài khoản'}</button>
      </div>

      <div className="flex flex-wrap gap-2">{TX_TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`pill ${tab === k ? 'pill-on' : 'pill-off'}`}>{l}</button>)}</div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[620px]">
          <thead><tr>{['Ngày', 'Nội dung', 'Trạng thái', 'Số tiền'].map((h) => <th key={h} className={`th ${h === 'Số tiền' ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
          <tbody>
            {txs.length === 0 && <tr><td colSpan={4} className="td py-8 text-center text-muted">Chưa có giao dịch</td></tr>}
            {txs.map((t) => (
              <tr key={t.id}>
                <td className="td whitespace-nowrap text-muted">{dateTime(t.createdAt)}</td>
                <td className="td">
                  <div>{t.note}{t.code && <span className="ml-1.5 text-xs text-muted">· {t.code}</span>}</div>
                  {t.bankInfo && <div className="text-xs text-muted">{t.bankInfo.replace(/\d{6,}/g, mask)}</div>}
                  {t.transferRef && <div className="text-xs text-ok">Mã giao dịch ngân hàng: {t.transferRef}{t.transferRef.startsWith('DEMO') ? ' (giả lập demo)' : ''}</div>}
                  {t.rejectReason && <div className="text-xs text-red-700">Lý do: {t.rejectReason}. Đã hoàn tiền vào ví.</div>}
                  {t.status === 'Đã hủy' && <div className="text-xs text-muted">Bạn đã hủy yêu cầu, tiền đã hoàn vào ví.</div>}
                </td>
                <td className={`td font-semibold ${STATUS_COLOR[t.status] ?? 'text-muted'}`}>
                  {t.status}
                  {t.processedAt && <div className="text-xs font-normal text-muted">{dateTime(t.processedAt)}</div>}
                  {t.type === 'WITHDRAW' && t.status === 'Đang xử lý' && <button onClick={() => cancel(t)} className="mt-1 block text-xs font-normal text-brand hover:underline">Hủy yêu cầu</button>}
                </td>
                <td className={`td text-right font-semibold ${t.amount > 0 ? 'text-ok' : ''} ${REFUNDED.includes(t.status) ? 'text-muted line-through' : ''}`}>{t.amount > 0 ? '+' : '-'}{vnd(Math.abs(t.amount))}đ</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal === 'bank' && (
        <Modal title={data.bank ? 'Đổi tài khoản ngân hàng' : 'Thêm tài khoản ngân hàng'} onClose={() => setModal('')}>
          <BankForm
            initial={data.bank}
            onCancel={() => setModal(afterBank && data.bank ? 'withdraw' : '')}
            onSaved={() => { reload(); setModal(afterBank || ''); }}
          />
        </Modal>
      )}
      {modal === 'withdraw' && data.bank && (
        <Modal title="Rút tiền về ngân hàng" onClose={() => setModal('')}>
          <WithdrawForm data={data} onEditBank={() => { setAfterBank('withdraw'); setModal('bank'); }} onDone={() => { setModal(''); reload(); }} />
        </Modal>
      )}
    </>
  );
}
