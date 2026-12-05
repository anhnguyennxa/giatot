// Chạy khi container khởi động (sau migrate): chỉ nạp dữ liệu mẫu khi DB chưa có người dùng nào.
// seed.ts xóa sạch dữ liệu trước khi nạp nên KHÔNG được chạy lại khi DB đã có dữ liệu thật.
// Tắt hẳn bằng biến môi trường SEED_ON_EMPTY=false.
const { spawnSync } = require('node:child_process');
const { PrismaClient } = require('@prisma/client');

(async () => {
  if (process.env.SEED_ON_EMPTY === 'false') return;
  const prisma = new PrismaClient();
  try {
    const users = await prisma.user.count();
    if (users > 0) return console.log(`[seed-if-empty] DB đã có ${users} người dùng, bỏ qua seed`);
  } finally {
    await prisma.$disconnect();
  }
  console.log('[seed-if-empty] DB trống, đang nạp dữ liệu mẫu...');
  const r = spawnSync('npx', ['ts-node', 'prisma/seed.ts'], { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) console.error('[seed-if-empty] Seed lỗi, API vẫn khởi động với DB trống');
})().catch((e) => console.error('[seed-if-empty]', e.message));
