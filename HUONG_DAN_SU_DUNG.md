# Hướng dẫn sử dụng Giá Tốt

Tài liệu này hướng dẫn cách truy cập và sử dụng sàn thương mại điện tử **Giá Tốt** cho cả ba vai trò: **Người mua**, **Người bán** và **Quản trị viên**. Hệ thống dùng được theo hai cách: mở bản đang chạy trên Internet, hoặc chạy cục bộ trên máy (local). Thông tin kỹ thuật chi tiết xem thêm ở [README.md](README.md).

## 1. Địa chỉ truy cập

### Bản chạy trên Internet

| Thành phần | Địa chỉ |
|---|---|
| Website | <https://giatot-bctm.vercel.app> |
| API | <https://giatot-api.onrender.com/api> (kiểm tra: <https://giatot-api.onrender.com/api/health>) |

API dùng gói miễn phí của Render nên tự ngủ khi không có truy cập: lần mở đầu tiên có thể mất 30–60 giây.

### Bản chạy cục bộ (local)

| Thành phần | Địa chỉ |
|---|---|
| Website (Frontend) | <http://localhost:3000> |
| API (Backend) | <http://localhost:4000/api> (kiểm tra: <http://localhost:4000/api/health>) |

Hai địa chỉ local chỉ mở được sau khi khởi động hệ thống theo [mục 2](#2-chạy-cục-bộ-trên-máy). Cơ sở dữ liệu PostgreSQL chạy ở cổng `5433`, Redis ở cổng `6379`; người dùng không cần mở hai cổng này.

## 2. Chạy cục bộ trên máy

**Yêu cầu:** Node.js 20 trở lên, Docker Desktop (đang mở).

### Cách 1: Chạy từng phần (khuyên dùng khi phát triển)

Mở PowerShell tại thư mục `GiaTot`.

**Bước 1. Khởi động cơ sở dữ liệu và Redis**

```powershell
docker compose up -d postgres redis
```

**Bước 2. Khởi động Backend** (cửa sổ PowerShell thứ nhất)

```powershell
cd backend
Copy-Item .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed
npm run start:dev
```

Khi thấy thông báo API đã chạy, mở <http://localhost:4000/api/health> để kiểm tra.

**Bước 3. Khởi động Frontend** (cửa sổ PowerShell thứ hai)

```powershell
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

Sau đó mở <http://localhost:3000>.

> Chỉ cần chạy `Copy-Item`, `npm install`, `npx prisma migrate deploy` và `npm run db:seed` ở **lần đầu**. Những lần sau chỉ cần `docker compose up -d postgres redis`, rồi `npm run start:dev` (backend) và `npm run dev` (frontend).
>
> `npm run db:seed` **xóa toàn bộ dữ liệu hiện có** rồi nạp lại dữ liệu mẫu. Chỉ chạy lại khi muốn đưa hệ thống về trạng thái ban đầu.

### Cách 2: Chạy toàn bộ bằng Docker

```powershell
docker compose up --build
```

Lần đầu, nạp dữ liệu mẫu bằng lệnh (ở cửa sổ khác):

```powershell
docker compose exec backend npm run db:seed
```

Website và API vẫn ở hai địa chỉ local: <http://localhost:3000> và <http://localhost:4000/api>.

### Dừng hệ thống

- Backend, Frontend chạy bằng npm: bấm `Ctrl + C` trong từng cửa sổ PowerShell.
- Cơ sở dữ liệu và Redis: `docker compose stop` (dữ liệu vẫn được giữ lại).

## 3. Tài khoản mẫu

Mật khẩu của tất cả tài khoản mẫu là `123456`. Trên trang **Đăng nhập** có sẵn danh sách tài khoản mẫu, bấm vào để điền nhanh email.

| Vai trò | Email | Trang chính |
|---|---|---|
| Người mua | `an@giatot.vn` | `/` (trang chủ) |
| Người bán (shop Baseus Official Mall) | `lumen@giatot.vn` | `/seller` |
| Quản trị viên | `admin@giatot.vn` | `/admin` |

**Mã voucher mẫu:** `GIATOT50K`, `FREESHIP`, `GIAM40K` (voucher sàn); `BASEUS50`, `BASEUS20` (shop Baseus); `YODY30` (shop YODY). Mỗi mã chỉ dùng được một lần cho mỗi tài khoản.

> Phiên đăng nhập lưu trong trình duyệt. Muốn dùng nhiều vai trò cùng lúc, mở mỗi tài khoản ở một cửa sổ riêng (ví dụ Chrome thường, Chrome ẩn danh và Microsoft Edge), nếu không tài khoản đăng nhập sau sẽ thay tài khoản trước.

## 4. Hướng dẫn cho Người mua

### 4.1. Đăng ký, đăng nhập

- Bấm **Đăng nhập** trên thanh đầu trang, nhập email và mật khẩu, bấm **Đăng nhập**.
- Chưa có tài khoản: vào trang **Đăng ký** (`/register`), điền thông tin để tạo tài khoản người mua mới.

### 4.2. Tìm và xem sản phẩm

1. Trang chủ có banner, danh mục, **Flash Sale** (có đếm ngược), Giá Tốt Mall và **Gợi ý hôm nay**.
2. Gõ từ khóa vào ô **Tìm sản phẩm, thương hiệu, cửa hàng** rồi bấm **Tìm**.
3. Ở trang kết quả, dùng khung **BỘ LỌC** (khoảng giá, đánh giá, miễn phí vận chuyển) và **Sắp xếp** (Phổ biến, Mới nhất, Bán chạy, Giá thấp, Giá cao).
4. Bấm vào sản phẩm để xem chi tiết: giá, tồn kho, phân loại, đánh giá, thông tin shop và sản phẩm tương tự. Bấm **♡ Yêu thích** để lưu lại.

### 4.3. Giỏ hàng và đặt hàng

1. Ở trang sản phẩm, chọn phân loại và số lượng, bấm **Thêm vào giỏ hàng** (hoặc **Mua ngay**).
2. Mở **Giỏ hàng** (biểu tượng giỏ trên đầu trang). Sản phẩm được nhóm theo từng shop. Tích chọn sản phẩm cần mua hoặc **Chọn tất cả**, bấm **Mua hàng**.
3. Ở trang **Thanh toán**:
   - Chọn **Địa chỉ nhận hàng** hoặc bấm **+ Thêm địa chỉ** (tỉnh/quận/phường theo danh mục của GHN).
   - Phí vận chuyển Giao Hàng Nhanh được tính riêng cho từng shop.
   - Ở khung **Voucher**, nhập mã rồi bấm **Áp dụng** (hoặc bấm chọn mã gợi ý). Bấm **Bỏ** để gỡ mã.
   - Chọn phương thức: **Thanh toán khi nhận hàng (COD)** hoặc **VNPay (ATM / QR / Thẻ quốc tế)**.
   - Bấm **ĐẶT HÀNG** (COD) hoặc **THANH TOÁN VNPAY**.
4. Đơn hàng được **tách theo từng shop**: mua từ hai shop sẽ có hai đơn.

### 4.4. Thanh toán VNPay

Khi chọn VNPay, hệ thống chuyển sang cổng thanh toán. Dùng thẻ test:

| Ngân hàng | Số thẻ | Tên chủ thẻ | Ngày phát hành | OTP |
|---|---|---|---|---|
| NCB | `9704198526191432198` | `NGUYEN VAN A` | `07/15` | `123456` |

Nhập thẻ, bấm **Tiếp tục**, nhập OTP, bấm **Xác nhận thanh toán**. Thanh toán xong, website hiện trang **Thanh toán thành công**.

Nếu máy chủ chưa cấu hình khóa VNPay, website mở **Cổng thanh toán giả lập** (có ghi chú màu vàng ở đầu trang); cách nhập thẻ và OTP giống hệt, không trừ tiền thật. Nếu thanh toán lỗi hoặc bị hủy, đơn ở trạng thái **Chờ thanh toán** và có nút **Thanh toán VNPay** để thanh toán lại.

### 4.5. Theo dõi đơn hàng

Vào **Đơn mua**. Các tab: Tất cả, Chờ thanh toán, Chờ xác nhận, Chờ lấy hàng, Đang giao, Hoàn thành, Đã hủy. Trên mỗi đơn:

| Nút | Khi nào dùng |
|---|---|
| **Theo dõi đơn hàng** | Xem các mốc trạng thái và mã vận đơn GHN |
| **Hủy đơn** | Khi đơn chưa được người bán xác nhận |
| **Đã nhận hàng** | Khi đơn đang giao và bạn đã nhận được hàng; đơn chuyển sang Hoàn thành |
| **Đánh giá** | Sau khi đơn hoàn thành: chọn số sao, viết nhận xét, bấm **Gửi đánh giá** (+200 xu) |
| **Trả hàng/Hoàn tiền** | Khi hàng có vấn đề: chọn lý do, mô tả, bấm **Gửi yêu cầu** |
| **Mua lại** | Thêm lại các sản phẩm của đơn cũ vào giỏ |

### 4.6. Tiện ích khác

- **Voucher & Xu:** xem kho voucher, lưu voucher, điểm danh hằng ngày (chuỗi 7 ngày) để nhận xu.
- **Yêu thích:** danh sách sản phẩm đã lưu.
- **Thông báo:** cập nhật trạng thái đơn hàng, khuyến mãi.
- **Tài khoản:** sửa hồ sơ, quản lý sổ địa chỉ.

## 5. Hướng dẫn cho Người bán

Vào **Kênh người bán** (đường dẫn `/seller`, hoặc bấm **Kênh người bán** ở góc trên trang chủ).

### 5.1. Đăng ký bán hàng

Tài khoản người mua có thể mở gian hàng: vào `/seller/register`, điền thông tin shop và gửi đăng ký. Gian hàng hoạt động sau khi Quản trị viên duyệt. Tài khoản mẫu `lumen@giatot.vn` đã có sẵn shop.

### 5.2. Tổng quan

Trang **Tổng quan** hiển thị doanh thu hôm nay, doanh thu 7 ngày, tổng đơn hàng, số dư ví shop, biểu đồ doanh thu và khung **Cần xử lý** (đơn chờ xác nhận, chờ lấy hàng, sản phẩm hết hàng, yêu cầu trả hàng).

### 5.3. Quản lý sản phẩm

- Vào **Sản phẩm** → **+ Thêm sản phẩm**: nhập tên, danh mục, giá, tồn kho, phân loại, ảnh, mô tả rồi lưu.
- Sản phẩm mới phải qua **kiểm duyệt** của Quản trị viên mới hiển thị cho người mua.
- Trong danh sách có thể sửa, ẩn hoặc xóa sản phẩm.

### 5.4. Xử lý đơn hàng

Vào **Đơn hàng**, chọn đơn cần xử lý. Trang chi tiết hiển thị người nhận, sản phẩm, **Phí sàn (7%)** và số tiền **Bạn nhận**.

| Trạng thái đơn | Nút cần bấm | Kết quả |
|---|---|---|
| Chờ xác nhận | **Xác nhận đơn** | Hệ thống tạo vận đơn GHN, hiện **Mã vận đơn GHN**, đơn chuyển sang Chờ lấy hàng |
| Chờ lấy hàng | **Giao cho GHN** | Đơn chuyển sang Đang giao |
| Đang giao | **Đã giao xong** | Đơn chờ người mua xác nhận đã nhận |

- **In phiếu giao hàng:** in phiếu có mã đơn và mã vận đơn GHN.
- **Hủy đơn:** nhập lý do hủy (ví dụ hết hàng).
- Yêu cầu trả hàng của người mua hiện trong chi tiết đơn, có nút đồng ý hoàn tiền.

Khi vận hành với GHN thật, các bước lấy hàng và giao hàng do GHN tự cập nhật qua webhook.

### 5.5. Voucher của shop, phân tích, cài đặt

- **Khuyến mãi:** tạo voucher riêng cho shop (mức giảm, đơn tối thiểu, số lượt, hạn dùng).
- **Phân tích:** doanh thu, đơn hàng, sản phẩm bán chạy theo 1, 7 hoặc 30 ngày.
- **Cài đặt shop:** thông tin shop, địa chỉ lấy hàng (District ID / Ward Code của GHN).

### 5.6. Tài chính và rút tiền

Tiền của đơn hàng chỉ được cộng vào ví shop **khi đơn hoàn thành**, sau khi trừ phí sàn 7%.

1. Vào **Tài chính**: xem **Số dư có thể rút**, **Đang rút**, **Chờ đối soát**, phí sàn và lịch sử giao dịch (lọc theo Tất cả, Rút tiền, Đối soát, Phí & hoàn tiền).
2. Lần đầu, bấm **+ Thêm tài khoản** để khai báo tài khoản ngân hàng nhận tiền (có thể **Thay đổi** sau).
3. Bấm **Rút tiền**, kiểm tra **Tài khoản nhận**, nhập số tiền (tối thiểu 50.000đ, không vượt số dư; có nút chọn nhanh và **Rút tất cả**), bấm **Xác nhận rút**.
4. Yêu cầu có mã `RTxxxxx`, trạng thái **Đang xử lý**; số tiền bị trừ khỏi ví ngay và chuyển sang ô **Đang rút**.
5. Khi sàn chưa duyệt, bấm **Hủy yêu cầu** để tiền quay về ví. Khi sàn duyệt, yêu cầu chuyển **Hoàn tất** kèm mã giao dịch ngân hàng; nếu bị từ chối, tiền tự hoàn về ví kèm lý do.

## 6. Hướng dẫn cho Quản trị viên

Vào **Trang quản trị** (đường dẫn `/admin`) bằng tài khoản `admin@giatot.vn`.

| Mục | Chức năng |
|---|---|
| **Tổng quan** | Số người dùng, người bán hoạt động, đơn hàng, GMV, biểu đồ 7 ngày và khung **Cần xử lý** |
| **Duyệt người bán** | Duyệt hoặc từ chối hồ sơ mở shop, gắn nhãn Mall |
| **Người dùng** | Tìm kiếm, khóa hoặc mở khóa tài khoản |
| **Danh mục và thương hiệu** | Thêm, sửa danh mục, danh mục con, thương hiệu |
| **Duyệt sản phẩm** | Bấm **Duyệt** cho sản phẩm mới, hoặc gỡ sản phẩm vi phạm |
| **Voucher sàn** | Tạo, sửa (tên, mã, loại, mức giảm, đơn tối thiểu, số lượt, hạn dùng), tạm dừng voucher |
| **Khiếu nại và hoàn tiền** | Phân xử yêu cầu trả hàng giữa người mua và người bán |
| **Duyệt rút tiền** | Chi trả cho người bán (xem bên dưới) |
| **Banner trang chủ** | Thêm, sửa (xem trước trực tiếp, ngày bắt đầu và kết thúc, ẩn/hiện), sắp xếp, xóa banner |
| **Báo cáo doanh thu** | Doanh thu theo danh mục, cửa hàng doanh thu cao; chọn Hôm nay, 7 ngày, 30 ngày; bấm **Xuất CSV** |

### Duyệt rút tiền cho người bán

1. Vào **Duyệt rút tiền**, tab **Chờ duyệt**. Có thể tìm theo mã RT, shop, email, số tài khoản hoặc mã giao dịch.
2. Ở yêu cầu cần chi trả, bấm **Chuyển khoản và duyệt**. Hộp thoại hiện **mã VietQR** có sẵn ngân hàng, số tài khoản, số tiền và nội dung `GIATOT RTxxxxx`, kèm nút sao chép từng thông tin.
3. Quét mã VietQR bằng ứng dụng ngân hàng để chuyển tiền, rồi nhập **mã giao dịch ngân hàng**, tích ô xác nhận và bấm **Xác nhận đã chuyển khoản**.
4. Muốn từ chối: bấm **Từ chối**, chọn hoặc nhập lý do, bấm **Xác nhận từ chối và hoàn tiền**; tiền tự hoàn về ví shop.

**Chế độ demo** (mặc định): tài khoản ngân hàng trong dữ liệu mẫu là số giả, **không quét QR để chuyển tiền thật**. Trong hộp thoại, bấm **Giả lập chuyển khoản** để hệ thống tự tạo mã giao dịch `DEMO...` và tích xác nhận, rồi bấm **Xác nhận đã chuyển khoản**.

## 7. Các chế độ giả lập

Khi chưa cấu hình khóa thật trong `backend/.env`, hệ thống tự chạy giả lập để vẫn demo được trọn luồng:

| Tích hợp | Biến cấu hình | Khi để trống |
|---|---|---|
| VNPay | `VNP_TMN_CODE`, `VNP_HASH_SECRET` | Dùng **Cổng thanh toán giả lập** `/payment/vnpay-mock`, kết quả vẫn được ký và kiểm tra như VNPay thật |
| Giao Hàng Nhanh | `GHN_TOKEN`, `GHN_SHOP_ID` | Dùng địa chính mẫu, phí ship ước tính, mã vận đơn `GHNMOCK...`, trang thanh toán ghi "(giả lập)" |
| Chi trả rút tiền | `PAYOUT_MODE` | Chế độ demo có nút **Giả lập chuyển khoản**; đặt `PAYOUT_MODE=live` để chạy thật |
| Redis | `REDIS_URL` | Dùng cache trong bộ nhớ, website vẫn chạy bình thường |

## 8. Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Bản Internet tải rất lâu ở lần mở đầu | Máy chủ Render đang ngủ; mở <https://giatot-api.onrender.com/api/health>, chờ 30–60 giây rồi tải lại website |
| <http://localhost:3000> không mở được | Kiểm tra cửa sổ chạy `npm run dev` còn hoạt động; chạy lại lệnh ở thư mục `frontend` |
| Website local mở được nhưng không có dữ liệu, báo lỗi kết nối | Backend chưa chạy hoặc lỗi: mở <http://localhost:4000/api/health>; nếu không phản hồi, chạy lại `npm run start:dev` ở thư mục `backend` |
| Backend báo không kết nối được cơ sở dữ liệu | Mở Docker Desktop, chạy `docker compose up -d postgres redis`, rồi khởi động lại backend |
| Báo trùng cổng 3000, 4000 hoặc 5433 | Tắt chương trình khác đang dùng cổng đó (hoặc tắt bản đang chạy trước đó) rồi chạy lại |
| Đăng nhập tài khoản này làm mất tài khoản kia | Mở mỗi vai trò ở một cửa sổ trình duyệt riêng (thường, ẩn danh, trình duyệt khác) |
| Mã voucher báo không dùng được | Mã đã được tài khoản này dùng, đơn chưa đạt giá trị tối thiểu, hoặc mã của shop khác; thử mã khác |
| Không bấm được **Rút tiền** | Số dư dưới 50.000đ hoặc chưa khai báo tài khoản ngân hàng nhận tiền |
| Muốn đưa dữ liệu về như ban đầu | Chạy `npm run db:seed` ở thư mục `backend` (xóa toàn bộ dữ liệu hiện có) |
