// Builds docs/design/prototype.html (one clickable page) from the artboards in docs/design/artboards.
// Run from the repo root: node docs/design/tools/build-prototype.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const dir = path.join(root, 'docs/design/artboards');
const imgDir = path.join(root, 'assets/images');
const out = path.join(root, 'docs/design/prototype.html');

// Order and labels of the screen list. A new artboard must be added here to show up.
const GROUPS = [
  ['Đăng nhập và 5 tab', [
    ['Main', 'Welcome'], ['Home', 'Trang chủ'], ['Schedule', 'Lịch trình: Thuốc'],
    ['Appointments', 'Lịch trình: Lịch khám'], ['Care', 'Chăm sóc'], ['Reports', 'Báo cáo'], ['Profile', 'Hồ sơ'],
  ]],
  ['Mở từ Hồ sơ', [
    ['EditProfile', 'Thông tin cá nhân'], ['ElderNew', 'Thêm người thân'], ['ElderEdit', 'Sửa hồ sơ'],
    ['Invite', 'Mời người cùng theo dõi'], ['ElderDetail', 'Chi tiết hồ sơ người thân'], ['MemberEdit', 'Quyền thành viên'],
    ['NotificationDevices', 'Thông báo và thiết bị'],
  ]],
  ['Thuốc, lịch khám, thông báo', [
    ['Notifications', 'Thông báo'], ['FallAlert', 'Cảnh báo té ngã'], ['MedicationDetail', 'Chi tiết thuốc'],
    ['MedicationForm', 'Thêm thuốc'], ['ScheduleForm', 'Thêm lịch uống'], ['AppointmentDetail', 'Chi tiết lịch khám'],
    ['AppointmentForm', 'Thêm lịch khám'],
  ]],
  ['Trợ lý AI', [
    ['AiConversations', 'Cuộc trò chuyện'], ['AiChatNew', 'Cuộc trò chuyện mới'], ['AiChat', 'Đang trả lời'],
    ['AiChatError', 'Gửi lỗi, đính kèm ảnh'], ['AiChatActions', 'Đổi tên, lưu trữ'], ['AiChatSheet', 'Popup hỏi Elly từ tab'],
  ]],
];

// The artboards point at images uploaded to the canvas; the prototype embeds the repo's copies instead.
const dataUri = (file, from = imgDir) => 'data:image/png;base64,' + fs.readFileSync(path.join(from, file)).toString('base64');
const mascotDir = path.join(root, 'docs/design/assets/mascot');
const BLOBS = {
  '/_blob/3b4cfddf95cc1ae1954d0452e2051174': dataUri('splash-icon.png'),
  '/_blob/ddf45b729e05ab5926e44bbfd1e1f2f3': dataUri('google-g-light.png'),
  '/_blob/8e7b4eddc8d3e6c8d2c55742d8c96e98': dataUri('mascot-wave.png', mascotDir),
  '/_blob/6cad1da6b360e21ace317fd01ab1e073': dataUri('mascot-heart.png', mascotDir),
  '/_blob/30602f6813d5da77866729df01d61356': dataUri('mascot-care.png', mascotDir),
  '/_blob/7a8919f9486176b6b27054fd12729552': dataUri('mascot-avatar.png', mascotDir),
  '/_blob/9c7bccf73eebc6e6160bbbc7e9c1d834': dataUri('mascot-peek.png', mascotDir),
};

const screens = [];
for (const [, items] of GROUPS) {
  for (const [id, label] of items) {
    const src = fs.readFileSync(path.join(dir, `${id}.dc.html`), 'utf8');
    let body = src.split('</helmet>')[1].split('</x-dc>')[0].trim();
    for (const [blob, uri] of Object.entries(BLOBS)) body = body.split(blob).join(uri);
    // Links between artboards become in-page screen links.
    body = body.replace(/href="([A-Za-z]+)\.dc\.html"/g, 'href="#$1"');
    // Every screen reuses ids like "phone", so scope them to keep labels pointing at the right field.
    body = body.replace(/\b(id|for|aria-labelledby|aria-describedby)="([^"]+)"/g, `$1="${id}-$2"`);
    body = body.replace(/url\(#([^)]+)\)/g, `url(#${id}-$1)`);
    screens.push(`<section class="screen" id="s-${id}" data-screen="${id}" data-label="${label}" hidden>\n${body}\n</section>`);
  }
}

const nav = GROUPS.map(([group, items]) => `
      <div class="group">
        <h2>${group}</h2>
        <ul>${items.map(([id, label]) => `<li><a href="#${id}" data-go="${id}">${label}</a></li>`).join('')}</ul>
      </div>`).join('');
const options = GROUPS.map(([group, items]) =>
  `<optgroup label="${group}">${items.map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</optgroup>`).join('');

const shell = fs.readFileSync(path.join(here, 'prototype-shell.html'), 'utf8');
const html = `<!doctype html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n`
  + shell
    .replace('<!--NAV-->', nav)
    .replace('<!--OPTIONS-->', options)
    .replace('<!--SCREENS-->', screens.join('\n'))
    .replace('<!--COUNT-->', String(screens.length))
    .replace('<div class="app">', '</head>\n<body>\n<div class="app">')
  + '\n</body>\n</html>\n';
fs.writeFileSync(out, html);
console.log(`${screens.length} screens, ${(html.length / 1024).toFixed(0)} KB -> ${path.relative(root, out)}`);
