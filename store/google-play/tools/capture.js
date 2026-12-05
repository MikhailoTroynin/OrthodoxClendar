// usage: node capture.js <outdir> <device>   device: phone | tab7 | tab10
const { chromium } = require('playwright');
const [out, dev] = process.argv.slice(2);
const DEV = { phone: [405, 720, 8 / 3], tab7: [600, 1066.67, 1.8], tab10: [800, 1422.23, 1.8] }[dev];
const URL = 'http://localhost:8765/OrthodoxClendar/?noframe';
const W = (p, ms) => p.waitForTimeout(ms);
const vis = (p, s, exact) => p.getByText(s, { exact: !!exact }).filter({ visible: true });
const TAB = (p, s) => p.getByText(s, { exact: true }).last().click();
async function fresh(b, state) {
  const ctx = await b.newContext({ viewport: { width: Math.round(DEV[0]), height: Math.round(DEV[1]) }, deviceScaleFactor: DEV[2] });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2026-12-06T09:00:00') });
  if (state) await p.addInitScript(s => localStorage.setItem('orthodox-calendar:v1', s), JSON.stringify(state));
  await p.goto(URL, { waitUntil: 'networkidle' });
  await W(p, 2500);
  return p;
}
const SCREENS = {
  '01_today': async (p) => {},
  '02_calendar': async (p) => { await TAB(p, 'Календар'); },
  '03_prayerbook': async (p) => { await TAB(p, 'Молитвослов'); },
  '04_prayer_text': async (p) => { await TAB(p, 'Молитвослов'); await W(p, 800); await vis(p, 'Почати').first().click(); },
  '05_bible': async (p) => { await TAB(p, 'Писання'); await W(p, 800); await vis(p, 'від Іоана').first().click(); await W(p, 1500); const bb = await vis(p, 'Глави', true).last().boundingBox(); await p.mouse.click(bb.x + 24, bb.y + bb.height + 36); },
  '06_commentary': async (p) => { await SCREENS['05_bible'](p); await W(p, 2000); await vis(p, 'Тлумачення').first().click(); },
  '07_reminders': async (p) => { await TAB(p, 'Меню'); await W(p, 800); await vis(p, 'Налаштування', true).last().click(); await W(p, 1000); await vis(p, 'Нагадування', true).last().click(); },
  '08_night': async (p) => { await TAB(p, 'Меню'); await W(p, 800); await vis(p, 'Ісусова молитва').first().click(); },
};
const STATE = { '08_night': { theme: 'night', jc: 47, jt: 100 } };
(async () => {
  const b = await chromium.launch();
  const only = process.argv[4] ? process.argv[4].split(',') : Object.keys(SCREENS);
  for (const k of only) {
    const p = await fresh(b, STATE[k]);
    await SCREENS[k](p);
    await W(p, 3000);
    await p.screenshot({ path: `${out}/${k}.png` });
    await p.context().close();
    console.log('ok', dev, k);
  }
  await b.close();
})();
