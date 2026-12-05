'use client';

import { Suspense, useEffect, useState } from 'react';
import { Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { vnd } from '@/lib/format';

/*
 * Cổng VNPay giả lập để demo khi máy chủ chưa có khóa VNPay Sandbox.
 * Thông tin thẻ chỉ được so khớp với thẻ test ngay trên trình duyệt, không gửi đi đâu.
 * Máy chủ ký kết quả giống VNPay, sau đó chuyển về /payment/vnpay-return như cổng thật.
 */
const TEST = { card: '9704198526191432198', name: 'NGUYEN VAN A', date: '07/15', otp: '123456' };

function MockInner() {
  const [query, setQuery] = useState<Record<string, string> | null>(null);
  const [step, setStep] = useState<'card' | 'otp'>('card');
  const [form, setForm] = useState({ card: TEST.card, name: TEST.name, date: TEST.date, otp: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setQuery(Object.fromEntries(new URLSearchParams(window.location.search)));
  }, []);

  if (!query) return <Loading />;
  if (!query.vnp_TxnRef || !query.vnp_SecureHash) {
    return <div className="card mx-auto max-w-lg p-8 text-center text-sm">Link thanh toán không hợp lệ.</div>;
  }

  const amount = Number(query.vnp_Amount ?? 0) / 100;

  const finish = async (success: boolean) => {
    setBusy(true);
    setError('');
    try {
      const r = await api<{ returnUrl: string }>('/payments/vnpay/mock', { body: { query, success } });
      window.location.href = r.returnUrl;
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const next = () => {
    setError('');
    if (step === 'card') {
      if (form.card.replace(/\s/g, '') !== TEST.card || form.name.trim().toUpperCase() !== TEST.name || form.date.trim() !== TEST.date) {
        return setError('Thông tin thẻ không đúng. Dùng thẻ test NCB bên dưới.');
      }
      return setStep('otp');
    }
    if (form.otp.trim() !== TEST.otp) return setError('Mã OTP không đúng (OTP test: 123456).');
    finish(true);
  };

  const field = (key: 'card' | 'name' | 'date' | 'otp', label: string, placeholder = '') => (
    <label className="flex flex-col gap-1 text-[13px]">
      <span className="text-muted">{label}</span>
      <input
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        placeholder={placeholder}
        className="rounded-md border border-line px-3 py-2.5 text-sm outline-none focus:border-brand"
        inputMode={key === 'card' || key === 'otp' ? 'numeric' : undefined}
      />
    </label>
  );

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="rounded-lg border border-gold bg-gold-light px-4 py-3 text-[13px] leading-relaxed">
        <b>Cổng thanh toán giả lập (chế độ demo).</b> Máy chủ chưa cấu hình khóa VNPay Sandbox nên giao dịch được mô phỏng ngay trên Giá Tốt,
        không trừ tiền thật. Khi điền <code>VNP_TMN_CODE</code> / <code>VNP_HASH_SECRET</code>, bạn sẽ được chuyển sang cổng VNPay Sandbox thật.
      </div>

      <div className="card flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted">Thanh toán qua thẻ ATM nội địa · Ngân hàng NCB (test)</span>
            <span className="text-sm">{query.vnp_OrderInfo}</span>
            <span className="text-xs text-muted">Mã giao dịch: {query.vnp_TxnRef}</span>
          </div>
          <div className="text-right">
            <span className="block text-xs text-muted">Số tiền</span>
            <b className="text-2xl text-brand">{vnd(amount)}đ</b>
          </div>
        </div>

        {step === 'card' ? (
          <div className="flex flex-col gap-3">
            {field('card', 'Số thẻ', '9704 ...')}
            {field('name', 'Tên chủ thẻ (không dấu)')}
            {field('date', 'Ngày phát hành (MM/YY)')}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm">Mã OTP đã được gửi tới số điện thoại đăng ký thẻ (giả lập).</p>
            {field('otp', 'Nhập mã OTP', '6 chữ số')}
          </div>
        )}

        {error && <div className="rounded-md bg-brand-light px-3 py-2 text-[13px] text-brand-dark">{error}</div>}

        <div className="flex flex-wrap gap-2.5">
          <button disabled={busy} onClick={next} className="btn-primary flex-1 py-3">
            {busy ? 'Đang xử lý...' : step === 'card' ? 'Tiếp tục' : 'Xác nhận thanh toán'}
          </button>
          <button disabled={busy} onClick={() => finish(false)} className="btn-ghost py-3">Hủy giao dịch</button>
        </div>

        <p className="text-xs leading-relaxed text-muted">
          Thẻ test: NCB · {TEST.card} · {TEST.name} · {TEST.date} · OTP {TEST.otp}
        </p>
      </div>
    </div>
  );
}

export default function VnpayMockPage() {
  return <Suspense fallback={<Loading />}><MockInner /></Suspense>;
}
