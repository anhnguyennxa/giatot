/**
 * Tạo chuỗi VietQR (chuẩn EMVCo của NAPAS 247) để app ngân hàng quét và tự điền
 * người nhận, số tiền, nội dung chuyển khoản. Chuỗi được dựng ngay trên máy, không gọi dịch vụ ngoài.
 */

/** Mã BIN ngân hàng theo NAPAS. */
export const BANK_BIN: Record<string, string> = {
  Vietcombank: '970436',
  VietinBank: '970415',
  BIDV: '970418',
  Agribank: '970405',
  Techcombank: '970407',
  'MB Bank': '970422',
  ACB: '970416',
  VPBank: '970432',
  TPBank: '970423',
  Sacombank: '970403',
  VIB: '970441',
  SHB: '970443',
  HDBank: '970437',
  OCB: '970448',
  MSB: '970426',
  SeABank: '970440',
};

const tlv = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`;

/** CRC16-CCITT (poly 0x1021, khởi tạo 0xFFFF) theo yêu cầu của EMVCo. */
function crc16(s: string) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Trả về null nếu ngân hàng chưa có trong bảng BIN. */
export function vietQrPayload({ bankName, account, amount, content }: { bankName: string; account: string; amount: number; content: string }) {
  const bin = BANK_BIN[bankName];
  if (!bin) return null;
  const merchant = tlv('00', 'A000000727') + tlv('01', tlv('00', bin) + tlv('01', account)) + tlv('02', 'QRIBFTTA');
  const body =
    tlv('00', '01') +
    tlv('01', '12') + // QR động: có số tiền cố định
    tlv('38', merchant) +
    tlv('53', '704') + // VND
    tlv('54', String(Math.round(amount))) +
    tlv('58', 'VN') +
    tlv('62', tlv('08', content.slice(0, 50))) +
    '6304';
  return body + crc16(body);
}
