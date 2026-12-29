// Full-flow E2E: builds the app against the firebase mocks, serves it, and
// drives it with Playwright. Run: npm run test:e2e
// Playwright is not a dependency (it needs a browser download); if missing:
//   npm i --no-save playwright && npx playwright install chromium
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { build, preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const configFile = fileURLToPath(new URL('./vite.config.js', import.meta.url));
const SHOTS = process.env.E2E_SHOTS; // optional: folder for screenshots
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

await build({ configFile, logLevel: 'error' });
const server = await preview({ configFile, logLevel: 'error' });
const URL_ = 'http://localhost:4179/Workout/';
const browser = await chromium.launch();
const NOW = new Date(2026, 11, 3, 9, 0, 0); // Thu 03/12/2026 — inside the monthly-recap window

const ex = (presetId, name, extra) => ({ presetId, name, category: 'dumbbell', unit: 'reps', sets: 3, reps: 12, ...extra });
const log = (id, y, m, d, exercises, extra = {}) => ({
  id, userId: 'e2e-user', date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  exercises, totalDurationMinutes: 20, intensityScore: 5, intensity: 'moderate', caloriesEstimate: 100,
  source: 'manual', syncedToSheets: false, startedAt: { __ts: new Date(y, m - 1, d, 8).getTime() / 1000 },
  createdAt: { __ts: new Date(y, m - 1, d, 8).getTime() / 1000 }, ...extra,
});
const SEED = {
  users: { 'e2e-user': {
    uid: 'e2e-user', displayName: 'Tester', email: 'tester@example.com', timezone: 'Asia/Ho_Chi_Minh',
    weeklyGoalMinutes: 150, weeklyGoalSessions: 3, onboardingDone: true, heightCm: 170, sex: 'male', birthYear: 1990,
    streak: { current: 1, longest: 3, lastWorkoutDate: '2026-12-02', streakStartDate: '2026-12-02' },
    weeklyStats: { weekStartDate: '2026-11-30', totalMinutes: 20, targetMinutes: 150, sessionCount: 1 },
    reminderEnabled: true, telegramChatId: '1', // leftovers of the removed Telegram feature
  } },
  logs: {
    nov1: log('nov1', 2026, 11, 10, [ex('db_bicep_curl', 'Curl tạ đơn (bắp tay)', { weight: 4 })]),
    nov2: log('nov2', 2026, 11, 20, [ex('db_bicep_curl', 'Curl tạ đơn (bắp tay)', { weight: 6, rpe: 7 })]),
    dec2: log('dec2', 2026, 12, 2, [ex('db_goblet_squat', 'Squat ôm tạ (đùi)', { weight: 8 })],
      // 15h before NOW: must be < 24h, or drafts expire and the reload regression test proves nothing.
      { startedAt: { __ts: new Date(2026, 11, 2, 18).getTime() / 1000 } }),
    gone: log('gone', 2026, 11, 21, [ex('db_lunge', 'Lunge', { weight: 50 })], { deleted: true }),
  },
  bodyMetrics: { b1: { userId: 'e2e-user', date: '2026-11-30', weight: 68 } },
};

let failed = 0, passed = 0;
const queue = [];
// Each flow gets its own browser context (own localStorage = own database),
// so they are independent and safe to run side by side. E2E_ONLY=text filters.
function flow(name, viewport, fn) {
  if (!process.env.E2E_ONLY || name.includes(process.env.E2E_ONLY)) queue.push(() => runFlow(name, viewport, fn));
}
async function runFlow(name, viewport, fn) {
  const ctx = await browser.newContext({ viewport, locale: 'vi-VN' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text()}`); });
  page.on('dialog', (d) => d.accept());
  await page.clock.install({ time: NOW });
  await page.addInitScript((s) => { localStorage.getItem('__e2e_firestore') ?? localStorage.setItem('__e2e_firestore', s); }, JSON.stringify(SEED));
  const h = {
    page,
    go: async (hash) => { await page.goto(`${URL_}#${hash}`); await page.waitForLoadState('networkidle'); },
    db: () => page.evaluate(() => JSON.parse(localStorage.getItem('__e2e_firestore'))),
    logs: async () => Object.values((await h.db()).logs),
    btn: (n) => page.getByRole('button', { name: n }),
    see: (t) => page.getByText(t).first().waitFor({ timeout: 5000 }),
    shot: async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}.png` }); },
    noOverflow: async (where) => {
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `${where}: tràn ngang ${over}px`);
    },
    search: async (q) => page.getByPlaceholder('Tìm bài tập…').fill(q),
  };
  try {
    await fn(h);
    assert.deepEqual(errors, [], 'có lỗi console');
    passed++; console.log(`✅ ${name}`);
  } catch (e) {
    failed++; console.log(`❌ ${name}\n   ${e.message}`);
    if (errors.length) console.log(`   errors: ${errors.join(' | ')}`);
    await h.shot(`FAIL-${failed}`).catch(() => {});
  }
  await ctx.close();
}
const PHONE = { width: 390, height: 844 }, DESKTOP = { width: 1280, height: 900 };

flow('Ghi buổi: bộ tạ → lần trước → gợi ý RPE → thay bài → reload → lưu → chi tiết', PHONE, async (h) => {
  const { page } = h;
  await h.go('/settings');
  assert.equal(await page.getByText(/telegram/i).count(), 0, 'Telegram phải được gỡ');
  await h.btn(/Tạ cố định mở rộng/).click();
  await h.btn('Lưu bộ tạ').click();
  await h.see('Đã lưu bộ tạ!');
  assert.deepEqual((await h.db()).users['e2e-user'].dumbbellWeights, [2, 4, 6, 8, 10]);

  await h.go('/');
  await h.search('curl ta don');
  await page.getByText('Curl tạ đơn (bắp tay)').last().click();
  await h.btn(/Log workout/).click();
  await h.see('Lưu buổi tập');
  assert.match(await page.getByTestId('previous-line').innerText(), /20\/11.*6kg.*RPE 7/s);
  await h.see('thử lên 8kg'); // dùng mức tạ có thật, không phải "+1–2kg"
  await h.btn('⬆ Lên 8kg').click();
  assert.match(await page.getByTestId('previous-line').innerText(), /▲ \+2kg/);
  await h.btn('8 · Khó').click();
  await h.shot('summary-phone');
  await h.noOverflow('modal lưu');

  await h.btn(/Thay bài Curl/).click();
  await h.shot('swap-phone');
  await page.getByTestId('swap-option-db_hammer_curl').click();
  await h.see('Đã thay bằng');
  await h.btn('10 · Kiệt sức').click();

  await page.reload();
  await h.see('Đã khôi phục buổi tập dang dở');
  await h.page.getByRole('button', { name: 'Xem lại', exact: true }).click();
  await h.btn(/Lưu buổi tập \(1 bài\)/).click();
  await page.clock.runFor(1500);
  const saved = (await h.logs()).find((l) => l.date === '2026-12-03');
  assert.equal(saved.exercises[0].presetId, 'db_hammer_curl');
  assert.equal(saved.exercises[0].weight, 8);
  assert.equal(saved.exercises[0].rpe, 10);
  await h.go(`/history/${saved.id}`);
  await h.see('RPE 10');
  await h.see(/8 kg/);
});

flow('Sửa buổi cũ: lưu đúng document, không tạo mới', PHONE, async (h) => {
  await h.go('/history/dec2');
  await h.btn('Sửa buổi tập').click();
  await h.page.getByTestId('editing-banner').waitFor();
  await h.shot('editing-banner');
  await h.btn('Mở', { exact: true }).first().click();
  assert.equal(await h.btn(/Bộ tạ|Khai báo/).count(), 0, 'không được rời trang khi đang sửa');
  await h.page.locator('input[type=number]').first().fill('15');
  await h.btn(/Lưu thay đổi/).click();
  await h.page.clock.runFor(1500);
  const logs = await h.logs();
  assert.equal(logs.length, 4);
  assert.equal(logs.find((l) => l.id === 'dec2').exercises[0].reps, 15);
});

flow('Hồi quy: bỏ dở Sửa rồi "Tập lại" KHÔNG ghi đè buổi cũ', PHONE, async (h) => {
  const before = (await (async () => { await h.go('/history/dec2'); return h.logs(); })()).find((l) => l.id === 'dec2');
  await h.btn('Sửa buổi tập').click();
  await h.page.getByTestId('editing-banner').waitFor();
  await h.go('/history/nov2');
  await h.btn(/Tập lại/).click();
  await h.btn(/Log workout/).click();
  assert.equal(await h.page.locator('button[aria-pressed=true]').count(), 0, 'RPE cũ không được mang sang');
  await h.btn(/Lưu buổi tập \(/).click();
  await h.page.clock.runFor(1500);
  const logs = await h.logs();
  assert.equal(logs.length, 5);
  assert.deepEqual(logs.find((l) => l.id === 'dec2'), before);
});

flow('Hồi quy: reload khi đang Sửa KHÔNG biến thành buổi mới', PHONE, async (h) => {
  await h.go('/history/dec2');
  await h.btn('Sửa buổi tập').click();
  await h.page.getByTestId('editing-banner').waitFor();
  await h.page.reload();
  await h.see('Tester');
  assert.equal(await h.page.getByText('Đã khôi phục buổi tập dang dở').count(), 0);
  assert.equal(await h.btn(/Log workout/).count(), 0);
});

flow('Buổi tạ đơn gợi ý hôm nay → lưu 5 bài', PHONE, async (h) => {
  await h.go('/');
  const card = h.page.getByTestId('daily-workout-card');
  await card.scrollIntoViewIfNeeded();
  const first = await card.innerText();
  await h.shot('daily-card');
  await h.btn('Đổi bài khác').click();
  assert.notEqual(await card.innerText(), first);
  await h.btn('Bắt đầu buổi này').click();
  await h.btn(/Lưu buổi tập \(5 bài\)/).click();
  await h.page.clock.runFor(1500);
  const saved = (await h.logs()).find((l) => l.date === '2026-12-03');
  assert.equal(saved.exercises.length, 5);
  assert.ok(saved.exercises.every((e) => e.presetId.startsWith('db_')));
});

flow('Tabata chạy hết → cộng vào buổi tập, không lẫn vào buổi đang sửa', PHONE, async (h) => {
  await h.go('/history/dec2');
  await h.btn('Sửa buổi tập').click();
  await h.page.getByTestId('open-interval-timer').click();
  await h.btn(/^\s*Bắt đầu/).click();
  await h.page.getByTestId('timer-running').waitFor();
  await h.shot('timer');
  await h.btn('Tạm dừng').click();
  const t = await h.page.getByTestId('timer-clock').innerText();
  await h.page.clock.runFor(5000);
  assert.equal(await h.page.getByTestId('timer-clock').innerText(), t, 'tạm dừng phải đứng giờ');
  await h.btn('Tiếp tục').click();
  await h.page.clock.fastForward(300_000);
  await h.see('Hoàn thành!');
  await h.btn('Thêm vào buổi tập hôm nay').click();
  await h.btn(/Log workout \(1 bài\)/).click();
  await h.btn(/Lưu buổi tập \(1 bài\)/).click();
  await h.page.clock.runFor(1500);
  const logs = await h.logs();
  assert.equal(logs.find((l) => l.id === 'dec2').exercises.length, 1);
  const saved = logs.find((l) => l.date === '2026-12-03');
  assert.equal(saved.exercises[0].durationSeconds, 160);
  assert.match(saved.notes, /Tabata/i);
});

flow('Báo cáo tháng từ banner trang chủ (bỏ log đã xoá)', PHONE, async (h) => {
  await h.go('/');
  await h.page.getByTestId('monthly-recap-banner').click();
  await h.see(/Tháng 11/i);
  assert.equal(await h.page.getByText('Lunge', { exact: true }).count(), 0);
  await h.shot('monthly');
  await h.noOverflow('báo cáo tháng');
});

flow('Chương trình tạ mới: xem và bắt đầu', PHONE, async (h) => {
  await h.go('/programs');
  await h.see('Tạ Đơn Tại Nhà - Trên/Dưới 4x');
  await h.go('/programs/dumbbell_home_quick_15min_3x');
  await h.shot('program');
  await h.btn('Bắt đầu chương trình').click();
  await h.see(/Hoàn thành buổi 1/);
  assert.equal((await h.db()).users['e2e-user'].activeProgram.programId, 'dumbbell_home_quick_15min_3x');
});

flow('Bài tạ mới tìm được không dấu + có hướng dẫn; tiến độ có tạ gợi ý', PHONE, async (h) => {
  await h.go('/');
  await h.search('hit dat tay nam ta');
  await h.page.getByLabel(/^Cách tập Hít đất tay nắm tạ/).click();
  await h.see('Vào tư thế hít đất');
  await h.go('/stats/exercise/db_bicep_curl');
  await h.see('TẠ GỢI Ý THEO SỐ REPS');
  await h.shot('progress');
});

flow('Dẫn tập: ngày chương trình → từng hiệp → reload giữ tiến độ → kết thúc sớm → lưu', PHONE, async (h) => {
  const { page } = h;
  await h.go('/programs/dumbbell_home_3x');
  await page.locator('button', { hasText: /\d+ bài/ }).first().click();
  await h.btn('Tập buổi này').click();
  await page.getByTestId('guided-session').waitFor();
  const [, total] = (await page.getByTestId('guided-progress').innerText()).match(/0\/(\d+)/);
  assert.ok(Number(total) >= 6);
  await h.noOverflow('dẫn tập');
  await h.shot('guided');
  const name = await page.locator('h1').innerText();
  await h.btn('Xong hiệp 1').click();
  await h.btn('Xong hiệp 2').click();
  await h.btn('Hoàn tác').click();
  assert.match(await page.getByTestId('guided-set').innerText(), /Hiệp 2\//);
  await page.reload();
  await page.getByTestId('guided-session').waitFor();
  assert.match(await page.getByTestId('guided-progress').innerText(), /^1\//, 'reload phải giữ tiến độ');
  await h.btn('Tăng').click();
  await h.btn('Để sau').click();
  assert.notEqual(await page.locator('h1').innerText(), name);
  await h.btn('Kết thúc sớm & lưu').click();
  await h.btn('Lưu buổi tập (1 bài)').click();
  await page.clock.runFor(1500);
  const saved = (await h.logs()).find((l) => l.date === '2026-12-03');
  assert.equal(saved.exercises.length, 1);
  assert.equal(saved.exercises[0].sets, 1);
  assert.equal(saved.exercises[0].name, name);
  assert.equal(saved.doneSets, undefined);
  await h.go('/session');
  await h.see('Chưa có bài nào để tập');
});

flow('Dẫn tập: bài giữ giây tự đếm, thêm hiệp, xong cả buổi, reload không mở lại màn lưu', PHONE, async (h) => {
  const { page } = h;
  await h.go('/');
  await h.search('plank');
  await page.getByText('Plank', { exact: true }).last().click();
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.getByTestId('open-guided-session').click();
  await page.getByTestId('guided-session').waitFor();
  assert.equal(await page.evaluate(() => window.scrollY), 0, 'phải mở từ đầu trang');
  await h.btn('Thêm hiệp').click();
  assert.match(await page.getByTestId('guided-set').innerText(), /Hiệp 1\/2/);
  await h.btn(/Đếm giờ 60 giây/).click();
  await h.see('VÀO TƯ THẾ');
  await page.clock.runFor(6000);
  await h.see('GIỮ!');
  await h.shot('guided-countdown');
  await h.btn('Dừng đếm giờ').click();
  await page.clock.runFor(90_000);
  assert.match(await page.getByTestId('guided-progress').innerText(), /^0\/2/, 'dừng thì không được tính hiệp');
  await h.btn(/Đếm giờ/).click();
  await page.clock.runFor(66_000);
  assert.match(await page.getByTestId('guided-progress').innerText(), /^1\/2/, 'đếm hết giờ tính đúng 1 hiệp');
  await h.btn('Xong hiệp 2').click();
  await h.see('Xong cả buổi!');
  await h.shot('guided-done');
  await h.btn('Xem lại & lưu buổi tập').click();
  await h.see('Lưu buổi tập');
  await page.reload();
  await h.see('Đã khôi phục buổi tập dang dở');
  assert.equal(await h.btn(/Lưu buổi tập \(/).count(), 0);
  await page.getByRole('button', { name: 'Xem lại', exact: true }).click();
  await h.btn('Thêm hiệp Plank').click();
  await h.see('3 hiệp');
  await h.btn(/Lưu buổi tập \(1 bài\)/).click();
  await page.clock.runFor(1500);
  const saved = (await h.logs()).find((l) => l.date === '2026-12-03');
  assert.deepEqual([saved.exercises[0].sets, saved.exercises[0].durationSeconds], [3, 60]);
});

flow('Dẫn tập: không đụng vào buổi đang sửa', PHONE, async (h) => {
  await h.go('/history/dec2');
  await h.btn('Sửa buổi tập').click();
  await h.page.getByTestId('editing-banner').waitFor();
  assert.equal(await h.page.getByTestId('open-guided-session').count(), 0);
  await h.page.evaluate(() => { location.hash = '#/session'; });
  await h.see('Bạn đang sửa một buổi tập cũ');
});

flow('Tạo chương trình: nhập phút lưu đúng giây, hiện đúng phút', PHONE, async (h) => {
  const { page } = h;
  await h.go('/programs/builder');
  await page.getByPlaceholder(/^VD:/).first().fill('Chạy sáng');
  await h.btn('Thêm buổi tập').click();
  await h.btn('Thêm bài tập').click();
  await page.getByPlaceholder('Tìm bài tập...').fill('Chạy bộ');
  await h.btn(/Chạy bộ/).first().click();
  await h.btn(/^Lưu|Tạo chương trình/).last().click();
  await page.clock.runFor(1500);
  const [prog] = (await h.db()).users['e2e-user'].customPrograms;
  assert.equal(prog.days[0].exercises[0].durationSeconds, 1800);
  await h.go(`/programs/${prog.id}`);
  await page.locator('button', { hasText: /1 bài/ }).first().click();
  await h.see('30 phút');
  await h.btn('Tập buổi này').click();
  assert.match(await page.getByTestId('guided-target').innerText(), /30 phút/);
});

for (const [label, vp] of [['mobile', PHONE], ['desktop', DESKTOP]]) {
  for (const dark of [false, true]) {
    flow(`Mở mọi trang · ${label} · ${dark ? 'tối' : 'sáng'}`, vp, async (h) => {
      if (dark) {
        await h.go('/settings');
        await h.btn(/Tối/).first().click();
        assert.ok(await h.page.evaluate(() => document.documentElement.classList.contains('dark')));
      }
      for (const r of ['/', '/stats', '/stats/records', '/stats/monthly', '/stats/exercise/db_bicep_curl', '/settings', '/settings/body',
        '/settings/criteria', '/programs', '/programs/builder', '/programs/dumbbell_home_3x', '/timer', '/session', '/history/dec2', '/history/day/2026-12-02']) {
        await h.go(r);
        assert.ok((await h.page.locator('#root').innerText()).length > 40, `${r}: trang trống`);
        assert.equal(await h.page.evaluate(() => location.hash), `#${r}`, `${r}: bị chuyển hướng`);
        await h.noOverflow(r);
        if (r === '/' || r === '/stats') await h.shot(`${label}-${dark ? 'dark' : 'light'}${r === '/' ? '-home' : '-stats'}`);
      }
    });
  }
}

await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await queue.shift()(); }));
await browser.close();
await new Promise((r) => server.httpServer.close(r));
console.log(`\nE2E: ${passed} đạt, ${failed} lỗi`);
process.exit(failed ? 1 : 0);
