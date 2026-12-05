# Giá Tốt — Sàn thương mại điện tử

> **Mua đúng giá · Sắm thật vui.** Đồ án xây dựng sàn TMĐT nhiều người bán (kiểu Shopee) gồm 3 phân hệ: **Người mua**, **Kênh người bán** và **Quản trị**, dựa trên bộ thiết kế trong [`docs/thiet-ke`](docs/thiet-ke).

![Nhận diện thương hiệu](docs/thiet-ke/logo-gia-tot.png)

📘 **Hướng dẫn sử dụng chi tiết cho người mua, người bán và quản trị viên: [HUONG_DAN_SU_DUNG.md](HUONG_DAN_SU_DUNG.md)**

## Bản chạy thử

| | Link |
|---|---|
| Website | <https://giatot-bctm.vercel.app> |
| API | <https://giatot-api.onrender.com/api> (kiểm tra: [`/api/health`](https://giatot-api.onrender.com/api/health)) |
| Website (cục bộ) | <http://localhost:3000> |
| API (cục bộ) | <http://localhost:4000/api> (kiểm tra: [`/api/health`](http://localhost:4000/api/health)) |
| Mã nguồn | <https://github.com/anhnguyennxa/giatot> |

Hai địa chỉ cục bộ dùng được sau khi chạy hệ thống trên máy theo mục [Chạy trên máy](#chạy-trên-máy-development).

Đăng nhập bằng [tài khoản mẫu](#tài-khoản-mẫu-mật-khẩu-123456) (mật khẩu `123456`), ví dụ Quản trị: `admin@giatot.vn`.
API chạy gói miễn phí của Render nên tự ngủ khi không có truy cập: lần mở đầu tiên có thể mất 30-60 giây. Thanh toán VNPay và vận chuyển GHN đang ở chế độ giả lập, rút tiền ở chế độ demo.

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Ngôn ngữ | TypeScript |
| Backend | NestJS 11 (REST API, JWT, class-validator) |
| Frontend | Next.js 15 (App Router) + Tailwind CSS |
| Cơ sở dữ liệu | PostgreSQL (Prisma ORM), Redis (cache) |
| Tích hợp | VNPay Sandbox (thanh toán), GHN API (vận chuyển) |
| Triển khai | Docker / Docker Compose, Vercel (frontend), Render (backend + DB + Redis) |

## Chức năng

**Người mua** (`/`)
- Trang chủ: banner, danh mục, Flash Sale có đếm ngược, Giá Tốt Mall, gợi ý hôm nay
- Tìm kiếm có lịch sử & gợi ý, lọc theo giá / đánh giá / miễn phí vận chuyển, sắp xếp, phân trang
- Trang danh mục: danh mục con, thương hiệu nổi bật, lọc giá; trang cửa hàng; chi tiết sản phẩm (phân loại, số lượng, yêu thích, đánh giá, sản phẩm tương tự)
- Giỏ hàng nhóm theo shop → Thanh toán: địa chỉ theo danh mục tỉnh/quận/phường của **GHN**, **phí ship tính qua GHN**, voucher sàn/shop, **COD hoặc VNPay**
- Đơn mua theo trạng thái, theo dõi vận đơn GHN, thanh toán lại, hủy đơn, xác nhận đã nhận, đánh giá (+200 xu), trả hàng/hoàn tiền, mua lại
- Voucher & Xu (điểm danh 7 ngày), yêu thích, thông báo, hồ sơ & sổ địa chỉ

**Kênh người bán** (`/seller`)
- Đăng ký bán hàng (chờ admin duyệt), tổng quan doanh thu 7 ngày & việc cần xử lý
- Quản lý sản phẩm (thêm/sửa/ẩn/xóa, phân loại, ảnh), sản phẩm mới phải qua kiểm duyệt
- Xử lý đơn: xác nhận → **tạo vận đơn GHN** → giao cho GHN → đã giao; in phiếu giao hàng; hủy đơn; chấp nhận trả hàng
- Voucher của shop, tài chính & đối soát (phí sàn 7%), phân tích, cài đặt shop
- **Rút tiền**: thêm/đổi tài khoản ngân hàng nhận tiền, nhập số tiền (tối thiểu 50.000đ, không vượt số dư, có nút chọn nhanh / rút tất cả) → tiền bị tạm giữ ở trạng thái *Đang xử lý* chờ sàn duyệt, người bán có thể tự hủy khi chưa duyệt (tiền về ví ngay); lịch sử giao dịch có mã yêu cầu `RTxxxxx`, mã giao dịch ngân hàng và lọc theo loại

**Quản trị** (`/admin`)
- Tổng quan nền tảng (GMV 7 ngày), duyệt người bán & gắn nhãn Mall, khóa/mở khóa người dùng
- Danh mục / danh mục con / thương hiệu, duyệt hoặc gỡ sản phẩm
- Voucher sàn: tạo / **sửa** (tên, mã, loại, mức giảm, đơn tối thiểu, số lượt, hạn dùng, tạm dừng); mã không trùng, không đổi được mã khi đã có lượt dùng, số lượt không nhỏ hơn số đã dùng, mức giảm không vượt đơn tối thiểu
- Phân xử khiếu nại & hoàn tiền, báo cáo doanh thu (xuất CSV)
- Banner trang chủ: thêm / **sửa** (xem trước trực tiếp, chọn ảnh có sẵn, liên kết nhanh, ngày bắt đầu-kết thúc, ẩn/hiện), sắp xếp, xóa; trang chủ chỉ hiện banner đang trong thời gian chạy
- **Duyệt rút tiền** của người bán: hộp thoại chuyển khoản có **mã VietQR** (tạo ngay trên máy theo chuẩn NAPAS, quét bằng app ngân hàng là tự điền người nhận, số tiền, nội dung `GIATOT RTxxxxx`), nút sao chép từng thông tin; duyệt bắt buộc nhập **mã giao dịch ngân hàng**; hoặc từ chối kèm lý do (tiền tự hoàn lại ví shop); lọc theo trạng thái, tìm theo mã/shop/số TK/mã GD; người bán nhận thông báo kết quả

## Cấu trúc thư mục

```
GiaTot/
├── backend/            # NestJS API (cổng 4000, tiền tố /api)
│   ├── prisma/         # schema.prisma, migrations, seed.ts
│   └── src/
│       ├── auth/       # đăng ký, đăng nhập, JWT
│       ├── catalog/    # trang chủ, danh mục, tìm kiếm sản phẩm (cache Redis)
│       ├── account/    # giỏ hàng, địa chỉ, yêu thích, voucher, xu, thông báo
│       ├── orders/     # báo giá, đặt hàng, VNPay, đánh giá, trả hàng
│       ├── shipping/   # tích hợp GHN (có chế độ giả lập)
│       ├── seller/     # API kênh người bán
│       ├── admin/      # API quản trị
│       └── redis/      # CacheService (Redis, tự fallback bộ nhớ)
├── frontend/           # Next.js (cổng 3000)
│   └── src/app/
│       ├── (store)/    # các trang người mua
│       ├── seller/     # kênh người bán
│       └── admin/      # trang quản trị
├── docs/thiet-ke/      # mockup HTML gốc + logo
├── docker-compose.yml
└── render.yaml         # Render Blueprint
```

## Chạy trên máy (development)

Yêu cầu: Node.js 20+, Docker Desktop.

```bash
# 1. CSDL + Redis (PostgreSQL map ra cổng 5433 để tránh trùng Postgres cài sẵn)
docker compose up -d postgres redis

# 2. Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed          # dữ liệu mẫu
npm run start:dev        # http://localhost:4000/api

# 3. Frontend (terminal khác)
cd frontend
cp .env.example .env.local
npm install
npm run dev              # http://localhost:3000
```

Hoặc chạy toàn bộ bằng Docker: `docker compose up --build` (sau đó seed: `docker compose exec backend npm run db:seed`).

### Tài khoản mẫu (mật khẩu `123456`)

| Vai trò | Email |
|---|---|
| Người mua | `an@giatot.vn` |
| Người bán (Baseus Official Mall) | `lumen@giatot.vn` |
| Quản trị | `admin@giatot.vn` |

Mã voucher mẫu: `GIATOT50K`, `FREESHIP`, `GIAM40K`, `BASEUS50`, `YODY30`.

## Tích hợp VNPay Sandbox

1. Đăng ký tài khoản test tại <https://sandbox.vnpayment.vn/devreg/> để nhận `vnp_TmnCode` và `vnp_HashSecret`.
2. Điền vào `backend/.env`: `VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_RETURN_URL=<frontend>/payment/vnpay-return`.
3. Luồng: `POST /api/checkout` (paymentMethod `VNPAY`) → trả về `paymentUrl` đã ký HMAC-SHA512 → người dùng thanh toán → VNPay chuyển về `/payment/vnpay-return` → frontend gọi `GET /api/payments/vnpay/return` để xác thực chữ ký và cập nhật đơn.
4. **IPN** (server-to-server): khai báo URL `https://<api>/api/payments/vnpay/ipn` trong trang quản lý merchant sandbox. Xử lý idempotent, trả `RspCode` theo chuẩn VNPay.
5. Thẻ test: ngân hàng **NCB**, số thẻ `9704198526191432198`, tên `NGUYEN VAN A`, ngày phát hành `07/15`, OTP `123456`.
6. **Chưa có khóa?** Backend tự chạy **cổng VNPay giả lập**: link thanh toán trỏ tới `/payment/vnpay-mock` trên frontend (nhập thẻ test + OTP như trên, hoặc hủy giao dịch). Máy chủ ký kết quả theo đúng định dạng VNPay (`POST /api/payments/vnpay/mock`) rồi chuyển về `/payment/vnpay-return`, nên phần kiểm tra chữ ký và cập nhật đơn vẫn chạy như thật. Điền `VNP_TMN_CODE` / `VNP_HASH_SECRET` là tự chuyển sang cổng Sandbox thật.

## Chi trả rút tiền cho người bán

- Người bán gửi yêu cầu rút → tiền bị tạm giữ → admin vào **Duyệt rút tiền**, mở hộp thoại chuyển khoản (mã VietQR + thông tin sao chép nhanh, nội dung `GIATOT RTxxxxx`), chuyển tiền rồi nhập **mã giao dịch ngân hàng** để duyệt; hoặc từ chối kèm lý do (tiền hoàn về ví).
- **Chế độ demo (mặc định, `PAYOUT_MODE` để trống):** tài khoản ngân hàng trong dữ liệu mẫu là số giả, **không quét QR để chuyển tiền thật**. Trong hộp thoại bấm **Giả lập chuyển khoản** để tạo mã giao dịch `DEMO...` và tích xác nhận, rồi bấm *Xác nhận đã chuyển khoản*. Giao dịch được gắn nhãn "giả lập" ở cả hai phía.
- **Chế độ thật:** đặt `PAYOUT_MODE=live`; nút giả lập biến mất và máy chủ từ chối mã `DEMO...`.

## Tích hợp GHN (Giao Hàng Nhanh)

- Môi trường dev: <https://5sao.ghn.dev> → lấy **Token** và **ShopId**, điền `GHN_TOKEN`, `GHN_SHOP_ID`.
- API dùng: danh mục tỉnh/quận/phường (`/master-data/*`), tính phí (`/v2/shipping-order/fee`), tạo vận đơn khi người bán xác nhận (`/v2/shipping-order/create`), tra cứu (`/v2/shipping-order/detail`), hủy (`/v2/switch-status/cancel`).
- Webhook trạng thái: `POST /api/shipping/ghn/webhook` (cấu hình trong trang GHN) tự chuyển đơn sang *Đang giao* / *Hoàn thành*.
- **Chưa có token?** Backend tự chạy **chế độ giả lập** (dữ liệu địa chính mẫu, phí ship ước tính, mã vận đơn `GHNMOCK...`) để demo đầy đủ luồng. Khi bật GHN thật, người bán cần cập nhật `District ID / Ward Code` lấy hàng trong *Cài đặt shop* và người mua tạo lại địa chỉ.

## Redis

Dùng làm cache cho trang chủ, danh mục, kết quả tìm kiếm, chi tiết sản phẩm và danh mục địa chính GHN; tự xóa cache khi sản phẩm/kho/banner thay đổi. Nếu không cấu hình `REDIS_URL`, API vẫn chạy với cache trong bộ nhớ.

## Triển khai

Bản đang chạy: frontend <https://giatot-bctm.vercel.app> (Vercel), API <https://giatot-api.onrender.com/api> (Render, region Singapore). Mỗi lần push lên nhánh `main`, cả hai tự build và deploy lại.

### Backend + PostgreSQL + Redis → Render
1. Render Dashboard → **New → Blueprint** → chọn repo này (đọc `render.yaml`, tạo `giatot-api`, `giatot-db`, `giatot-redis`).
2. Điền các biến `sync: false`: `FRONTEND_URL` (domain Vercel, hiện là `https://giatot-bctm.vercel.app`), `VNP_RETURN_URL` (`https://giatot-bctm.vercel.app/payment/vnpay-return`), `VNP_*`, `GHN_*` (để trống = chế độ giả lập), `PAYOUT_MODE` (để trống = demo).
3. Container tự chạy `prisma migrate deploy` khi khởi động, rồi **tự nạp dữ liệu mẫu nếu DB chưa có người dùng nào** (gói free không có Shell). Tắt bằng `SEED_ON_EMPTY=false`.
4. Lưu ý: PostgreSQL gói free của Render hết hạn sau 30 ngày (bản hiện tại: 04/01/2027), cần nâng gói hoặc tạo DB mới.

### Frontend → Vercel
1. Import repo trên Vercel, **Root Directory = `frontend`** (Framework: Next.js).
2. Environment Variable: `NEXT_PUBLIC_API_URL=https://giatot-api.onrender.com/api`.
3. Cập nhật lại `FRONTEND_URL` và `VNP_RETURN_URL` trên Render theo domain Vercel.
4. Settings → Deployment Protection: để Vercel Authentication chỉ áp dụng cho Preview, nếu không người xem sẽ bị yêu cầu đăng nhập Vercel.

## API chính

| Nhóm | Endpoint |
|---|---|
| Xác thực | `POST /auth/register`, `POST /auth/login`, `GET/PATCH /auth/me` |
| Danh mục | `GET /home`, `GET /categories`, `GET /products?q=&categoryId=&sort=`, `GET /products/:id`, `GET /shops/:id` |
| Người mua | `/cart`, `/addresses`, `/wishlist`, `/vouchers`, `/check-in`, `/notifications` |
| Đặt hàng | `POST /checkout/quote`, `POST /checkout`, `GET /orders`, `POST /orders/:id/{cancel,received,pay,return}`, `POST /reviews` |
| Thanh toán | `GET /payments/vnpay/return`, `GET /payments/vnpay/ipn`, `POST /payments/vnpay/mock` (chế độ giả lập) |
| Vận chuyển | `GET /shipping/{provinces,districts,wards}`, `POST /shipping/fee`, `POST /shipping/ghn/webhook` |
| Người bán | `/seller/{overview,products,orders,vouchers,finance,analytics,shop}`, `PUT /seller/finance/bank`, `POST /seller/finance/withdraw`, `POST /seller/finance/withdrawals/:id/cancel` |
| Quản trị | `/admin/{overview,shops,users,categories,products,vouchers,returns,withdrawals,banners,reports}`, `POST /admin/withdrawals/:id/{approve,reject}`, `PATCH /admin/vouchers/:id` |
