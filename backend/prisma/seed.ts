/* Dữ liệu mẫu cho Giá Tốt. Chạy: npm run db:seed (xóa sạch dữ liệu cũ trước khi tạo). */
import { Brand, Category, PrismaClient, Product, Shop } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const img = (seed: string | number) => `https://picsum.photos/seed/giatot-${seed}/600/600`;
const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Danh mục: [tên, ảnh, danh mục con, thương hiệu [tên, ảnh]]. Ảnh lấy từ Shopee, lưu trong frontend/public/images.
const CATEGORIES: [string, string, string[], [string, string][]][] = [
  ['Thời trang nam', 'thoi-trang-nam', ['Áo thun', 'Áo sơ mi', 'Quần', 'Áo khoác', 'Giày', 'Phụ kiện'],
    [['Coolmate', 'coolmate'], ['Routine', 'routine'], ['YODY', 'yody'], ['Owen', 'owen'], ['Aristino', 'aristino'], ["Levi's", 'levis']]],
  ['Thời trang nữ', 'thoi-trang-nu', ['Áo', 'Váy', 'Quần'],
    [['IVY moda', 'ivymoda'], ['Canifa', 'canifa'], ['Juno', 'juno'], ['Vascara', 'vascara'], ['Elise', 'elise'], ['Hnoss', 'hnoss'], ['YODY', 'yody']]],
  ['Điện thoại & Phụ kiện', 'dien-thoai-phu-kien', ['Tai nghe', 'Ốp lưng', 'Sạc'],
    [['Apple', 'apple'], ['Samsung', 'samsung'], ['Xiaomi', 'xiaomi'], ['Anker', 'anker'], ['Baseus', 'baseus'], ['JBL', 'jbl']]],
  ['Máy tính', 'may-tinh', ['Balo', 'Bàn phím', 'Chuột'],
    [['Logitech', 'logitech'], ['ASUS', 'asus'], ['Lenovo', 'lenovo'], ['Dell', 'dell'], ['Akko', 'akko'], ['HP', 'hp'], ['Baseus', 'baseus']]],
  ['Nhà cửa', 'nha-cua', ['Bình giữ nhiệt', 'Hộp đựng', 'Gia dụng'],
    [['Lock&Lock', 'locknlock'], ['Sunhouse', 'sunhouse'], ['Philips', 'philips'], ['Elmich', 'elmich'], ['Rạng Đông', 'rangdong'], ['Kangaroo', 'kangaroo']]],
  ['Sắc đẹp', 'sac-dep', ['Serum', 'Kem chống nắng', 'Sữa rửa mặt'],
    [['La Roche-Posay', 'laroche'], ['Cocoon', 'cocoon'], ["L'Oréal", 'loreal'], ['Innisfree', 'innisfree'], ['3CE', '3ce'], ['Cetaphil', 'cetaphil']]],
  ['Mẹ & bé', 'me-be', ['Bình sữa', 'Núm ti', 'Ăn dặm'],
    [['Bobby', 'bobby'], ['Huggies', 'huggies'], ['Pigeon', 'pigeon'], ['Abbott', 'abbott'], ['Meiji', 'meiji'], ['Moony', 'moony']]],
  ['Thể thao', 'the-thao', ['Giày thể thao', 'Yoga', 'Balo & phụ kiện'],
    [['Nike', 'nike'], ['adidas', 'adidas'], ["Biti's", 'bitis'], ['Puma', 'puma'], ['Li-Ning', 'lining'], ['Kamito', 'kamito']]],
  ['Thực phẩm', 'thuc-pham', ['Bánh', 'Snack', 'Kẹo'],
    [['Vinamilk', 'vinamilk'], ['Nestlé', 'nestle'], ['TH true MILK', 'thtrue'], ['Oishi', 'oishi'], ['Orion', 'orion'], ['Trung Nguyên', 'trungnguyen']]],
  ['Sách', 'sach', ['Văn học', 'Kỹ năng', 'Thiếu nhi'],
    [['Nhã Nam', 'nhanam'], ['Kim Đồng', 'kimdong'], ['Alpha Books', 'alpha'], ['First News', 'firstnews'], ['NXB Trẻ', 'nxbtre'], ['Đinh Tị', 'dinhti']]],
];

// Ảnh sản phẩm thật: frontend/public/images/products/p{k}-{1..4}.jpg (mọi sản phẩm trong PRODUCTS)
const PRODUCTS_WITH_PHOTOS = 88;
// Sản phẩm có ít hơn 4 ảnh đúng hãng trên Shopee
const PHOTO_COUNT: Record<number, number> = { 38: 3, 39: 2, 44: 3, 55: 3, 56: 3, 72: 3, 75: 1, 83: 2, 86: 2 };
const productImages = (k: number) =>
  k < PRODUCTS_WITH_PHOTOS
    ? Array.from({ length: PHOTO_COUNT[k] ?? 4 }, (_, n) => `/images/products/p${k}-${n + 1}.jpg`)
    : [img(k), img(`${k}-b`), img(`${k}-c`), img(`${k}-d`)];

// [tên shop, email, thành phố, districtId, wardCode, mall, ảnh] – shop Mall thật trên Shopee, logo/bìa trong frontend/public/images/shops
const SHOPS: [string, string, string, number, string, boolean, string][] = [
  ['Baseus Official Mall', 'lumen@giatot.vn', 'TP. Hồ Chí Minh', 1442, '144201', true, 'baseus'],
  ['YODY Official Store', 'nora@giatot.vn', 'Hà Nội', 1489, '148901', true, 'yody'],
  ['Lock&Lock Official Store', 'kito@giatot.vn', 'Đà Nẵng', 1526, '152601', true, 'locknlock'],
  ['La Roche-Posay Chính Hãng', 'pure@giatot.vn', 'TP. Hồ Chí Minh', 1444, '144401', true, 'laroche'],
  ['adidas Official Store', 'vento@giatot.vn', 'Cần Thơ', 1572, '157201', true, 'adidas'],
  ['Pigeon Official Store', 'tiny@giatot.vn', 'Hà Nội', 1493, '149301', true, 'pigeon'],
  ['Nhà sách FAHASA', 'paper@giatot.vn', 'Vĩnh Long', 1560, '156001', true, 'fahasa'],
  ['Orion VN Official Store', 'bean@giatot.vn', 'Đà Nẵng', 1527, '152701', true, 'orion'],
  // Shop thường bán nhiều thương hiệu (không có ảnh logo/bìa riêng)
  ['Thời Trang Phố Store', 'phostore@giatot.vn', 'TP. Hồ Chí Minh', 1443, '144301', false, ''],
  ['Công Nghệ Số 24h', 'congnghe24h@giatot.vn', 'Hà Nội', 1490, '149001', false, ''],
  ['Gia Dụng Nhà Xinh', 'nhaxinh@giatot.vn', 'Cần Thơ', 1573, '157301', false, ''],
  ['Beauty Corner', 'beautycorner@giatot.vn', 'TP. Hồ Chí Minh', 1445, '144501', false, ''],
  ['Mẹ Bé Yêu Shop', 'mebeyeu@giatot.vn', 'Vĩnh Long', 1561, '156101', false, ''],
  ['Sport Zone VN', 'sportzone@giatot.vn', 'Đà Nẵng', 1528, '152801', false, ''],
  ['Tạp Hóa Online GT', 'taphoa@giatot.vn', 'Hà Nội', 1491, '149101', false, ''],
];

// [tên, shop index, danh mục index, sub index, brand index, giá, giá gốc, kho, đã bán, flash, freeShip]
// Mỗi shop chính hãng chỉ bán hàng của hãng mình (FAHASA là nhà sách nên bán nhiều nhà xuất bản).
const PRODUCTS: [string, number, number, number, number, number, number | null, number, number, boolean, boolean][] = [
  ['Tai nghe không dây Baseus Bowie MA10 chống ồn ANC', 0, 2, 0, 4, 489000, 690000, 128, 1240, true, true],
  ['Pin sạc dự phòng Baseus 20000mAh sạc nhanh 20W', 0, 2, 2, 4, 359000, 450000, 6, 860, false, true],
  ['Tai nghe có dây Baseus Encok H19 jack 3.5mm', 0, 2, 0, 4, 129000, 159000, 0, 2310, false, false],
  ['Củ sạc nhanh Baseus 20W USB-C PD', 0, 2, 2, 4, 159000, 220000, 342, 3120, true, true],
  ['Ốp lưng iPhone Baseus trong suốt chống ố vàng', 0, 2, 1, 4, 49000, 79000, 900, 5400, true, false],
  ['Bàn phím bluetooth Baseus K01 không dây', 0, 3, 1, 6, 459000, 590000, 54, 410, false, true],
  ['Chuột không dây Baseus F01 yên tĩnh', 0, 3, 2, 6, 199000, 259000, 210, 1890, true, true],
  ['Túi chống sốc laptop Baseus 14-16 inch', 0, 3, 0, 6, 329000, 450000, 77, 760, false, true],
  ['Áo thun nữ YODY cotton form rộng', 1, 1, 0, 6, 129000, 199000, 500, 4200, true, false],
  ['Áo thun nam YODY cổ tròn basic', 1, 0, 0, 2, 99000, 149000, 640, 5320, true, false],
  ['Áo sơ mi nam YODY dài tay công sở', 1, 0, 1, 2, 259000, 320000, 180, 980, false, true],
  ['Quần jean nam YODY ống đứng', 1, 0, 2, 2, 349000, 420000, 140, 1320, false, true],
  ['Áo khoác gió nam YODY hai lớp', 1, 0, 3, 2, 329000, 450000, 95, 870, true, true],
  ['Quần short kaki nam YODY', 1, 0, 2, 2, 189000, 230000, 260, 1540, false, false],
  ['Áo polo nam YODY phối viền', 1, 0, 0, 2, 219000, 279000, 300, 2100, false, true],
  ['Quần âu nam YODY slim fit', 1, 0, 2, 2, 359000, 459000, 66, 690, false, true],
  ['Thắt lưng da nam YODY khóa tự động', 1, 0, 5, 2, 179000, 250000, 150, 1120, false, false],
  ['Quần jean nữ YODY ống rộng', 1, 1, 2, 6, 289000, 359000, 420, 3380, true, false],
  ['Váy hoa nữ YODY dáng xòe', 1, 1, 1, 6, 279000, 350000, 88, 640, false, true],
  ['Bình giữ nhiệt Lock&Lock inox 500ml', 2, 4, 0, 0, 189000, 249000, 300, 2780, true, true],
  ['Hộp cơm giữ nhiệt Lock&Lock 3 tầng', 2, 4, 1, 0, 215000, 290000, 120, 1630, false, true],
  ['Nồi chiên không dầu Lock&Lock 5.2L', 2, 4, 2, 0, 1190000, 1590000, 40, 380, true, true],
  ['Bộ hộp thủy tinh Lock&Lock 3 món', 2, 4, 1, 0, 245000, 299000, 160, 920, false, false],
  ['Serum phục hồi La Roche-Posay Hyalu B5 30ml', 3, 5, 0, 0, 890000, 1090000, 260, 3010, true, true],
  ['Kem chống nắng La Roche-Posay Anthelios 50ml', 3, 5, 1, 0, 459000, 560000, 380, 4120, false, false],
  ['Sữa rửa mặt La Roche-Posay Effaclar 200ml', 3, 5, 2, 0, 389000, 450000, 420, 3560, false, true],
  ['Giày thể thao nữ adidas Runfalcon', 4, 7, 0, 1, 1290000, 1600000, 74, 1210, true, true],
  ['Thảm tập yoga adidas 8mm', 4, 7, 1, 1, 690000, 850000, 110, 830, false, true],
  ['Balo thể thao adidas Classic', 4, 7, 2, 1, 590000, 750000, 500, 2650, false, false],
  ['Bình sữa Pigeon PPSU cổ rộng 240ml', 5, 6, 0, 2, 459000, 520000, 150, 970, false, true],
  ['Núm ti silicone Pigeon cổ hẹp (vỉ 2 cái)', 5, 6, 1, 2, 119000, 139000, 200, 1840, true, true],
  ['Bộ dụng cụ ăn dặm Pigeon cho bé', 5, 6, 2, 2, 399000, 459000, 60, 720, false, true],
  ['Tiểu thuyết "Mùa hè xanh"', 6, 9, 0, 0, 98000, 120000, 300, 1430, false, false],
  ['Sách kỹ năng quản lý thời gian', 6, 9, 1, 2, 115000, 139000, 260, 1980, false, false],
  ['Truyện tranh thiếu nhi (bộ 5 cuốn)', 6, 9, 2, 1, 175000, 225000, 140, 860, true, true],
  ['Bánh Chocopie Orion hộp 12 cái', 7, 8, 0, 4, 59000, 69000, 230, 2240, true, false],
  ["Snack khoai tây O'Star Orion vị kem chua", 7, 8, 1, 4, 18000, 22000, 180, 1560, false, true],
  ['Bánh Custas Orion hộp 12 cái', 7, 8, 0, 4, 65000, 75000, 260, 1290, false, false],
  // Các thương hiệu không có shop riêng: bán qua shop thường nhiều thương hiệu (sub -1 = gắn thẳng danh mục cha)
  ['Áo ba lỗ nam Coolmate thể thao', 8, 0, 0, 0, 159000, 199000, 420, 3650, true, false],
  ['Quần tây nam Routine ống đứng', 8, 0, 2, 1, 399000, 499000, 130, 980, false, true],
  ['Áo sơ mi nam Owen dài tay sợi tre', 8, 0, 1, 3, 395000, 495000, 90, 760, false, true],
  ['Áo polo nam Aristino cổ bẻ', 8, 0, 0, 4, 450000, 595000, 75, 540, false, true],
  ["Quần jean nam Levi's 511 Slim", 8, 0, 2, 5, 1290000, 1690000, 40, 410, true, true],
  ['Đầm công sở nữ IVY moda', 8, 1, 1, 0, 890000, 1190000, 55, 380, false, true],
  ['Áo thun nữ Canifa cotton', 8, 1, 0, 1, 149000, 199000, 380, 2900, true, false],
  ['Giày cao gót nữ Juno mũi nhọn 7cm', 8, 1, -1, 2, 450000, 590000, 70, 820, false, true],
  ['Túi xách nữ Vascara thời trang', 8, 1, -1, 3, 595000, 750000, 60, 640, false, true],
  ['Đầm nữ Elise dáng chữ A', 8, 1, 1, 4, 990000, 1290000, 35, 290, false, true],
  ['Đầm nữ Hnoss dự tiệc', 8, 1, 1, 5, 650000, 850000, 80, 470, false, false],
  ['Củ sạc Apple 20W USB-C chính hãng', 9, 2, 2, 0, 490000, 590000, 180, 6320, true, true],
  ['Tai nghe Samsung Galaxy Buds FE', 9, 2, 0, 1, 1490000, 2190000, 60, 870, false, true],
  ['Sạc dự phòng Xiaomi 10000mAh 22.5W', 9, 2, 2, 2, 299000, 399000, 240, 4100, true, false],
  ['Củ sạc Anker Nano 20W USB-C', 9, 2, 2, 3, 249000, 350000, 310, 2650, false, true],
  ['Tai nghe bluetooth JBL Tune 520BT', 9, 2, 0, 5, 990000, 1290000, 85, 1150, false, true],
  ['Chuột không dây Logitech M331 Silent', 9, 3, 2, 0, 299000, 399000, 260, 5200, true, true],
  ['Balo laptop ASUS 15.6 inch', 9, 3, 0, 1, 450000, 590000, 70, 430, false, true],
  ['Chuột không dây Lenovo 300', 9, 3, 2, 2, 149000, 199000, 300, 1870, false, false],
  ['Bộ bàn phím chuột không dây Dell KM3322W', 9, 3, 1, 3, 490000, 650000, 90, 760, false, true],
  ['Bàn phím cơ Akko 3087 Tenkeyless', 9, 3, 1, 4, 1090000, 1390000, 45, 520, true, true],
  ['Chuột không dây HP X200', 9, 3, 2, 5, 189000, 250000, 220, 1340, false, false],
  ['Nồi cơm điện Sunhouse 1.8L', 10, 4, 2, 1, 690000, 890000, 80, 1260, true, true],
  ['Máy xay sinh tố Philips HR2041', 10, 4, 2, 2, 990000, 1290000, 50, 640, false, true],
  ['Bình giữ nhiệt Elmich inox 304 500ml', 10, 4, 0, 3, 229000, 299000, 210, 1780, false, false],
  ['Đèn bàn LED Rạng Đông chống cận', 10, 4, 2, 4, 299000, 380000, 130, 950, false, true],
  ['Máy lọc nước Kangaroo RO 10 lõi', 10, 4, 2, 5, 5490000, 7290000, 15, 120, false, true],
  ['Gel rửa mặt bí đao Cocoon 140ml', 11, 5, 2, 1, 145000, 175000, 400, 3870, true, false],
  ["Serum L'Oréal Revitalift 1.5% Hyaluronic Acid 30ml", 11, 5, 0, 2, 379000, 499000, 160, 2210, false, true],
  ['Kem chống nắng Innisfree Daily UV Defense 50ml', 11, 5, 1, 3, 325000, 420000, 190, 1640, false, true],
  ['Son kem lì 3CE Velvet Lip Tint', 11, 5, -1, 4, 299000, 390000, 250, 2980, true, false],
  ['Sữa rửa mặt Cetaphil Gentle Skin Cleanser 500ml', 11, 5, 2, 5, 389000, 480000, 230, 3320, false, true],
  ['Tã quần Bobby size L 68 miếng', 12, 6, -1, 0, 349000, 399000, 180, 2560, true, true],
  ['Tã dán Huggies size M 76 miếng', 12, 6, -1, 1, 329000, 379000, 150, 1980, false, true],
  ['Sữa bột Abbott Similac số 1 900g', 12, 6, -1, 3, 589000, 650000, 70, 870, false, true],
  ['Sữa Meiji nội địa Nhật số 0 800g', 12, 6, -1, 4, 525000, 590000, 60, 740, false, true],
  ['Tã quần Moony size M 58 miếng', 12, 6, -1, 5, 365000, 420000, 120, 1130, false, false],
  ['Giày đá bóng Nike Mercurial Vapor', 13, 7, 0, 0, 1890000, 2290000, 45, 690, true, true],
  ["Giày thể thao Biti's Hunter Street", 13, 7, 0, 2, 790000, 990000, 110, 2340, false, true],
  ['Giày thể thao Puma Smash V2', 13, 7, 0, 3, 1290000, 1590000, 40, 380, false, true],
  ['Vợt cầu lông Li-Ning Axforce', 13, 7, 2, 4, 1150000, 1450000, 35, 420, false, true],
  ['Giày đá bóng Kamito TA11', 13, 7, 0, 5, 499000, 650000, 90, 1560, true, false],
  ['Thùng 48 hộp sữa tươi Vinamilk 100% ít đường 180ml', 14, 8, -1, 0, 399000, 440000, 120, 3980, true, true],
  ['Thùng 48 hộp sữa Milo Nestlé 180ml', 14, 8, -1, 1, 389000, 430000, 110, 2870, false, true],
  ['Thùng 48 hộp sữa tươi TH true MILK 180ml', 14, 8, -1, 2, 409000, 450000, 100, 2650, false, true],
  ['Bánh que nhân kem Oishi Akiko hộp 20 gói', 14, 8, 0, 3, 45000, 52000, 600, 5100, false, false],
  ['Cà phê G7 hòa tan 3in1 Trung Nguyên hộp 21 gói', 14, 8, -1, 5, 59000, 69000, 350, 4320, false, false],
  ['Đắc Nhân Tâm (First News)', 6, 9, 1, 3, 86000, 108000, 500, 8900, true, false],
  ['Cho tôi xin một vé đi tuổi thơ - Nguyễn Nhật Ánh', 6, 9, 0, 4, 80000, 100000, 320, 4560, false, false],
  ['Bộ sách Ehon Nhật Bản cho bé (Đinh Tị)', 6, 9, 2, 5, 155000, 199000, 140, 1250, false, true],
];

async function main() {
  console.log('Xóa dữ liệu cũ...');
  await prisma.$transaction([
    prisma.notification.deleteMany(), prisma.review.deleteMany(), prisma.returnRequest.deleteMany(), prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(), prisma.payment.deleteMany(), prisma.cartItem.deleteMany(), prisma.wishlist.deleteMany(),
    prisma.userVoucher.deleteMany(), prisma.voucher.deleteMany(), prisma.shopTransaction.deleteMany(), prisma.product.deleteMany(),
    prisma.brand.deleteMany(), prisma.category.deleteMany(), prisma.address.deleteMany(), prisma.shop.deleteMany(),
    prisma.banner.deleteMany(), prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash('123456', 10);

  console.log('Tạo tài khoản...');
  await prisma.user.create({ data: { email: 'admin@giatot.vn', name: 'Quản trị viên', role: 'ADMIN', passwordHash } });
  const buyer = await prisma.user.create({ data: { email: 'an@giatot.vn', name: 'Nguyễn Văn An', phone: '0901234567', passwordHash, xu: 1200 } });
  const others = await Promise.all(
    [['Trần Thị Bình', 'binh@giatot.vn', '0912345678'], ['Lê Minh Chi', 'chi@giatot.vn', '0933456789'], ['Phạm Quốc Dũng', 'dung@giatot.vn', '0944567890'], ['Võ Thu Em', 'em@giatot.vn', '0955678901']].map(
      ([name, email, phone]) => prisma.user.create({ data: { name, email, phone, passwordHash } }),
    ),
  );
  await prisma.user.update({ where: { id: others[2].id }, data: { status: 'LOCKED' } });

  await prisma.address.createMany({
    data: [
      { userId: buyer.id, fullName: 'Nguyễn Văn An', phone: '0901234567', line: '12 Nguyễn Huệ', provinceId: 202, provinceName: 'Hồ Chí Minh', districtId: 1442, districtName: 'Quận 1', wardCode: '144201', wardName: 'Phường 1', isDefault: true },
      { userId: buyer.id, fullName: 'Nguyễn Văn An', phone: '0901234567', line: '45 Lê Lợi', provinceId: 203, provinceName: 'Đà Nẵng', districtId: 1526, districtName: 'Quận Hải Châu', wardCode: '152601', wardName: 'Phường 1' },
      ...others.map((o, i) => ({ userId: o.id, fullName: o.name, phone: o.phone!, line: `${i + 3} Trần Phú`, provinceId: 220, provinceName: 'Cần Thơ', districtId: 1572, districtName: 'Quận Ninh Kiều', wardCode: '157201', wardName: 'Phường 1', isDefault: true })),
    ],
  });

  console.log('Tạo danh mục và thương hiệu...');
  const cats: { c: Category; children: Category[]; brands: Brand[] }[] = [];
  for (const [i, [name, image, subs, brands]] of CATEGORIES.entries()) {
    const c = await prisma.category.create({ data: { name, slug: slug(name), sortOrder: i, image: `/images/categories/${image}.jpg` } });
    const children: Category[] = [];
    for (const [j, s] of subs.entries()) children.push(await prisma.category.create({ data: { name: s, slug: `${slug(name)}-${slug(s)}`, parentId: c.id, sortOrder: j } }));
    const bs: Brand[] = [];
    for (const [b, logo] of brands) bs.push(await prisma.brand.create({ data: { name: b, logo: `/images/brands/${logo}.jpg`, categoryId: c.id } }));
    cats.push({ c, children, brands: bs });
  }

  console.log('Tạo cửa hàng...');
  const shops: Shop[] = [];
  // Tài khoản nhận tiền mẫu cho shop Mall; shop thường để trống để demo bước thêm tài khoản ngân hàng.
  const BANKS = ['Vietcombank', 'Techcombank', 'MB Bank', 'BIDV', 'VietinBank', 'ACB', 'TPBank', 'VPBank'];
  const holderOf = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'D').replace(/[^A-Za-z ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
  for (const [i, [name, email, city, districtId, wardCode, isMall, image]] of SHOPS.entries()) {
    const owner = await prisma.user.create({ data: { email, name: `Chủ shop ${name}`, phone: `09080000${i}${i}`, passwordHash, role: 'SELLER' } });
    shops.push(
      await prisma.shop.create({
        data: {
          ownerId: owner.id, name, city, districtId, wardCode, isMall, status: 'APPROVED',
          logo: image ? `/images/shops/${image}-logo.jpg` : null, cover: image ? `/images/shops/${image}-cover.jpg` : null,
          description: `${name} - hàng chính hãng, giao nhanh toàn quốc.`,
          pickupAddress: `${10 + i} Đường số ${i + 1}, ${city}`, pickupPhone: `09080000${i}${i}`,
          followers: isMall ? 12400 - i * 1300 : 950 + i * 170, rating: isMall ? 4.9 - i * 0.05 : 4.7 - (i % 4) * 0.1,
          balance: isMall ? 4250000 - i * 300000 : 600000 + i * 45000,
          businessType: isMall ? 'Doanh nghiệp' : 'Cá nhân',
          ...(isMall ? { bankName: BANKS[i % BANKS.length], bankAccount: `1903${String(48210000 + i * 7311).padStart(8, '0')}`, bankHolder: `CONG TY ${holderOf(name)}` } : {}),
        },
      }),
    );
  }
  // Hồ sơ người bán chờ duyệt
  for (const [name, email, city, type, docs, status] of [
    ['Hoa Tươi Studio', 'hoatuoi@giatot.vn', 'Đà Nẵng', 'Cá nhân', 'CCCD, giấy phép kinh doanh', 'PENDING'],
    ['Gốm Bát Tràng An', 'gom@giatot.vn', 'Hà Nội', 'Hộ kinh doanh', 'CCCD, đăng ký hộ kinh doanh', 'PENDING'],
    ['TechNest', 'technest@giatot.vn', 'TP. Hồ Chí Minh', 'Doanh nghiệp', 'Giấy phép doanh nghiệp, ủy quyền thương hiệu', 'PENDING'],
    ['Shop Giá Rẻ 99', 'giare@giatot.vn', 'Cần Thơ', 'Cá nhân', 'CCCD không rõ nét', 'REJECTED'],
  ] as const) {
    const owner = await prisma.user.create({ data: { email, name: `Chủ ${name}`, passwordHash } });
    await prisma.shop.create({ data: { ownerId: owner.id, name, city, businessType: type, documents: docs, status, pickupAddress: city, pickupPhone: '0900000000' } });
  }

  console.log('Tạo sản phẩm...');
  const products: Product[] = [];
  for (const [k, [name, si, ci, sub, bi, price, orig, stock, sold, flash, freeShip]] of PRODUCTS.entries()) {
    const cat = cats[ci];
    products.push(
      await prisma.product.create({
        data: {
          name, shopId: shops[si].id, categoryId: cat.children[sub]?.id ?? cat.c.id, brandId: cat.brands[bi].id,
          price, originalPrice: orig, stock, sold, isFlashSale: flash, freeShip, status: 'APPROVED',
          rating: Math.round((4.3 + (k % 7) / 10) * 10) / 10, ratingCount: Math.round(sold / 3),
          images: productImages(k),
          weight: ci === 4 ? 1500 : ci === 9 ? 400 : 300,
          options: ci <= 1 ? [{ name: 'Màu sắc', values: ['Đen', 'Trắng', 'Xanh'] }, { name: 'Kích cỡ', values: ['S', 'M', 'L', 'XL'] }]
            : ci === 2 || ci === 3 ? [{ name: 'Màu sắc', values: ['Đen', 'Trắng'] }, { name: 'Phiên bản', values: ['Tiêu chuẩn', 'Cao cấp'] }] : undefined,
          description: `${name} chính hãng, bảo hành 12 tháng. Thiết kế gọn nhẹ, chất liệu bền, phù hợp sử dụng hằng ngày.\n\n- Đổi trả miễn phí trong 15 ngày\n- Đóng gói cẩn thận, giao hàng toàn quốc qua GHN\n- Hỗ trợ thanh toán COD và VNPay`,
        },
      }),
    );
  }
  // Sản phẩm chờ duyệt (dùng lại ảnh cùng loại đã có)
  const PENDING_PHOTO: Record<string, string> = {
    'Tai nghe Baseus Bowie M2 Pro bản quốc tế': '/images/products/p0-4.jpg',
    'Áo khoác dù nam YODY chống nắng': '/images/products/p12-4.jpg',
    'Củ sạc Baseus GaN 65W ba cổng': '/images/products/p3-4.jpg',
    'Serum La Roche-Posay Vitamin C10 30ml': '/images/products/p23-4.jpg',
  };
  for (const [name, si, ci, price, flag] of [
    ['Tai nghe Baseus Bowie M2 Pro bản quốc tế', 0, 2, 890000, 'Chưa có giấy ủy quyền thương hiệu'],
    ['Serum La Roche-Posay Vitamin C10 30ml', 3, 5, 990000, null],
    ['Áo khoác dù nam YODY chống nắng', 1, 0, 329000, null],
    ['Củ sạc Baseus GaN 65W ba cổng', 0, 2, 399000, 'Mô tả có từ khóa bị hạn chế'],
  ] as const) {
    await prisma.product.create({ data: { name, shopId: shops[si].id, categoryId: cats[ci].c.id, price, stock: 50, status: 'PENDING', flag, images: [PENDING_PHOTO[name] ?? img(name.length)] } });
  }

  console.log('Tạo voucher, banner...');
  const in60 = new Date(Date.now() + 60 * 86400_000);
  await prisma.voucher.createMany({
    data: [
      { code: 'GIATOT50K', name: 'Giảm 50.000đ', discount: 50000, minOrder: 300000, quantity: 20000, used: 12840, expiresAt: in60 },
      { code: 'FREESHIP', name: 'Miễn phí vận chuyển', kind: 'SHIPPING', discount: 30000, minOrder: 150000, quantity: 100000, used: 48210, expiresAt: in60 },
      { code: 'GIAM40K', name: 'Giảm 40.000đ đơn từ 200K', discount: 40000, minOrder: 200000, quantity: 5000, used: 1210, expiresAt: in60 },
      { code: 'BANMOI', name: 'Khách hàng mới giảm 20K', discount: 20000, minOrder: 0, quantity: 10000, used: 6120, active: false },
      { code: 'BASEUS50', name: 'Baseus giảm 50K đơn từ 300K', scope: 'SHOP', shopId: shops[0].id, discount: 50000, minOrder: 300000, quantity: 500, used: 128 },
      { code: 'BASEUS20', name: 'Baseus giảm 20K đơn từ 150K', scope: 'SHOP', shopId: shops[0].id, discount: 20000, minOrder: 150000, quantity: 1000, used: 342 },
      { code: 'YODY30', name: 'YODY giảm 30K', scope: 'SHOP', shopId: shops[1].id, discount: 30000, minOrder: 250000, quantity: 300, used: 41 },
    ],
  });
  await prisma.banner.createMany({
    data: [
      // Các banner đầu chạy trong slider, 2 banner cuối là banner phụ bên phải. Ảnh lấy từ Shopee (frontend/public/images/banners).
      { title: 'Phấn nước Maybelline Superstay · Ưu đãi đến 40%', subtitle: 'Sắc đẹp', image: '/images/banners/maybelline.jpg', position: 0, link: `/category/${cats[5].c.id}` },
      { title: 'Đón mùa lễ hội, thơm nhà thêm vui · Giảm đến 25%', subtitle: 'Nhà cửa', image: '/images/banners/omo.jpg', position: 1, link: `/category/${cats[4].c.id}` },
      { title: 'Hoàn thiện lớp trang điểm cùng fwee', subtitle: 'Sắc đẹp', image: '/images/banners/fwee.jpg', position: 2, link: '/search?q=son' },
      { title: 'Thời trang bắt trend · Voucher giảm 25%', subtitle: 'Thời trang', image: '/images/banners/thoi-trang.jpg', position: 3, link: `/category/${cats[1].c.id}` },
      { title: 'Giảm ngay 200.000đ khi thanh toán bằng thẻ BIDV', subtitle: 'Ưu đãi thanh toán', image: '/images/banners/bidv.jpg', position: 4, link: '/vouchers' },
      { title: "Biti's Hunter · Mở bán sản phẩm mới", subtitle: 'Giá Tốt Mall', image: '/images/banners/bitis-hunter.jpg', position: 5, link: "/search?q=Biti's" },
      { title: 'Torriden · Bộ ba sản phẩm nổi bật', subtitle: 'Giá Tốt Mall', image: '/images/banners/torriden.jpg', position: 6, link: '/search?q=serum' },
    ],
  });

  console.log('Tạo đơn hàng mẫu...');
  const mk = async (buyerId: number, si: number, pis: number[], status: 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED' | 'PENDING_PAYMENT', daysAgo: number, method: 'COD' | 'VNPAY' = 'COD') => {
    const items = pis.map((i) => products[i]);
    const subtotal = items.reduce((a, p) => a + p.price, 0);
    const shippingFee = 22000;
    const addr = await prisma.address.findFirstOrThrow({ where: { userId: buyerId } });
    return prisma.order.create({
      data: {
        code: `GT2610${String(Math.floor(Math.random() * 9000) + 1000)}${si}`,
        buyerId, shopId: shops[si].id, status, paymentMethod: method,
        paymentStatus: status === 'COMPLETED' || method === 'VNPAY' && status !== 'PENDING_PAYMENT' ? 'PAID' : 'UNPAID',
        subtotal, shippingFee, total: subtotal + shippingFee,
        shipName: addr.fullName, shipPhone: addr.phone, shipAddress: `${addr.line}, ${addr.wardName}, ${addr.districtName}, ${addr.provinceName}`,
        toDistrictId: addr.districtId, toWardCode: addr.wardCode,
        ghnOrderCode: ['CONFIRMED', 'SHIPPING', 'COMPLETED'].includes(status) ? `GHNMOCK${Math.floor(Math.random() * 900000)}` : null,
        createdAt: new Date(Date.now() - daysAgo * 86400_000),
        items: { create: items.map((p) => ({ productId: p.id, name: p.name, image: p.images[0], price: p.price, qty: 1 })) },
      },
    });
  };
  await mk(buyer.id, 0, [0], 'SHIPPING', 2, 'VNPAY');
  const done = await mk(buyer.id, 2, [19, 20], 'COMPLETED', 6);
  await mk(buyer.id, 1, [8], 'PENDING_PAYMENT', 1, 'VNPAY');
  const ret = await mk(buyer.id, 4, [26], 'COMPLETED', 12);
  await mk(others[0].id, 0, [3, 3], 'PENDING', 0);
  await mk(others[1].id, 0, [1], 'CONFIRMED', 1);
  await mk(others[3].id, 0, [5], 'SHIPPING', 3);
  await mk(others[0].id, 0, [2], 'COMPLETED', 5);
  await mk(others[1].id, 1, [9, 10], 'COMPLETED', 4);
  await mk(others[3].id, 3, [23], 'COMPLETED', 1);
  await mk(others[0].id, 0, [6], 'CANCELLED', 2);
  void done;

  await prisma.returnRequest.create({
    data: { code: 'KN-1042', orderId: ret.id, userId: buyer.id, reason: 'Hàng không đúng mô tả', description: 'Giày rộng hơn size đặt, đã có ảnh kèm theo.', amount: ret.total },
  });
  await prisma.shopTransaction.createMany({
    data: [
      { shopId: shops[0].id, type: 'SETTLEMENT', amount: 342000, status: 'Đã về ví', note: 'Đối soát đơn GT26100009' },
      { shopId: shops[0].id, type: 'WITHDRAW', amount: -3000000, status: 'Hoàn tất', note: `Rút tiền về ${shops[0].bankName}`, bankInfo: `${shops[0].bankName} · ${shops[0].bankAccount} · ${shops[0].bankHolder}`, processedAt: new Date(Date.now() - 5 * 86400_000), transferRef: 'FT26334918275', createdAt: new Date(Date.now() - 6 * 86400_000) },
      { shopId: shops[1].id, type: 'WITHDRAW', amount: -1500000, status: 'Đang xử lý', note: `Rút tiền về ${shops[1].bankName}`, bankInfo: `${shops[1].bankName} · ${shops[1].bankAccount} · ${shops[1].bankHolder}` },
      { shopId: shops[0].id, type: 'FEE', amount: -1190000, status: 'Đã trừ', note: 'Phí sàn tháng 9' },
    ],
  });
  await prisma.wishlist.createMany({ data: [1, 3, 5].map((i) => ({ userId: buyer.id, productId: products[i].id })) });
  await prisma.cartItem.createMany({
    data: [{ userId: buyer.id, productId: products[1].id, qty: 1 }, { userId: buyer.id, productId: products[4].id, qty: 2 }, { userId: buyer.id, productId: products[7].id, qty: 1, selected: false }],
  });
  await prisma.notification.createMany({
    data: [
      { userId: buyer.id, type: 'ORDER', title: 'Đơn hàng đang giao', body: 'Đơn của bạn đã rời kho TP. HCM, dự kiến giao trong 2 ngày.' },
      { userId: buyer.id, type: 'PROMO', title: 'Siêu sale 11.11', body: 'Voucher giảm đến 50K đang chờ bạn lưu.' },
      { userId: buyer.id, type: 'SYSTEM', title: 'Cập nhật điều khoản', body: 'Điều khoản dịch vụ có hiệu lực từ 01/01/2026.', read: true },
    ],
  });

  console.log('Hoàn tất! Tài khoản mẫu (mật khẩu 123456): admin@giatot.vn, lumen@giatot.vn (người bán), an@giatot.vn (người mua)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
