export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/** Mã đơn dạng GT + yyMMdd + 4 ký tự ngẫu nhiên, ví dụ GT261021A7K2. */
export function makeCode(prefix = 'GT'): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}${ymd}${rand}`;
}

export const PLATFORM_FEE_RATE = 0.07; // 5% phí cố định + 2% phí thanh toán

/** Rút tiền của người bán: mức tối thiểu mỗi lần và các trạng thái giao dịch rút. */
export const MIN_WITHDRAW = 50_000;
export const WITHDRAW_STATUS = { PENDING: 'Đang xử lý', DONE: 'Hoàn tất', REJECTED: 'Từ chối', CANCELLED: 'Đã hủy' } as const;
/** Mã yêu cầu rút tiền (RT00046) và nội dung chuyển khoản không dấu để đối chiếu sao kê. */
export const withdrawCode = (id: number) => `RT${String(id).padStart(5, '0')}`;
export const transferContent = (id: number) => `GIATOT ${withdrawCode(id)}`;
/** Chế độ demo chi trả (mặc định): cho phép mã giao dịch giả lập DEMO..., đặt PAYOUT_MODE=live để tắt. */
export const isPayoutDemo = () => process.env.PAYOUT_MODE !== 'live';

export function toInt(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}
