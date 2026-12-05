// usage: node compose.js <rawdir-root> <outroot>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [RAW, OUT] = process.argv.slice(2).map((p) => path.resolve(p));
const NM = path.resolve(__dirname, '../../../node_modules/@expo-google-fonts');
const FONTS = `
@font-face{font-family:Corm;font-weight:600;src:url(file://${NM}/cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf)}
@font-face{font-family:Corm;font-weight:500;src:url(file://${NM}/cormorant-garamond/500Medium/CormorantGaramond_500Medium.ttf)}
@font-face{font-family:Lora;font-weight:400;src:url(file://${NM}/lora/400Regular/Lora_400Regular.ttf)}
@font-face{font-family:Lora;font-weight:400;font-style:italic;src:url(file://${NM}/lora/400Regular_Italic/Lora_400Regular_Italic.ttf)}`;
const CAP = {
  uk: {
    '01_today': ['Пам’ять святих, піст і читання — щодня', 'Новоюліанський і юліанський календарі'],
    '02_calendar': ['Календар постів і свят', 'Позначки посту, великі свята й поминальні дні'],
    '03_prayerbook': ['Повний молитвослов', 'Правило, акафісти, канони, Часослов — Київський ізвод'],
    '04_prayer_text': ['Молитви з наголосами й закладками', 'Зручний розмір тексту й позначка «прочитано»'],
    '05_bible': ['Святе Письмо українською', 'Переклад Патріарха Філарета з паралельними місцями'],
    '06_commentary': ['Тлумачення святих отців', 'Євангеліє — блж. Феофілакт, Псалтир — прп. Євфимій Зигабен'],
    '07_reminders': ['Нагадування про пости і свята', 'А також дні ангела близьких і поминальні дні'],
    '08_night': ['Ісусова молитва з чотками', 'Нічна тема для вечірнього правила'],
  },
  en: {
    '01_today': ['Saints, fasting and readings — every day', 'New Julian and Julian calendars'],
    '02_calendar': ['Calendar of fasts and feasts', 'Fasting marks, great feasts and memorial days'],
    '03_prayerbook': ['A complete prayer book', 'Daily rule, akathists, canons, Horologion'],
    '04_prayer_text': ['Prayers with stress marks and bookmarks', 'Adjustable text size and a “read today” mark'],
    '05_bible': ['Holy Scripture in Ukrainian', 'Patriarch Filaret’s translation with cross-references'],
    '06_commentary': ['Commentaries of the Holy Fathers', 'Gospels — Bl. Theophylact, Psalms — St Euthymius Zigabenus'],
    '07_reminders': ['Reminders of fasts and feasts', 'Plus name days of loved ones and memorial days'],
    '08_night': ['The Jesus Prayer with a prayer rope', 'Night theme for evening prayers'],
  },
};
const page = (img, [h, s], dark, dev) => {
  const tab = dev !== 'phone';
  const fw = tab ? 820 : 760, bez = tab ? 22 : 18, rad = tab ? 46 : 64;
  const bg = dark
    ? 'radial-gradient(120% 70% at 50% 0%, #3a2f24 0%, #1c1a18 60%, #141210 100%)'
    : 'radial-gradient(120% 70% at 50% 0%, #ffffff 0%, #f6f1ea 45%, #ece1d1 100%)';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
body{background:${bg};position:relative;font-family:Lora}
.cap{position:absolute;top:96px;left:70px;right:70px;text-align:center}
.orn{display:flex;align-items:center;justify-content:center;gap:18px;margin-bottom:26px}
.orn i{display:block;width:90px;height:2px;background:linear-gradient(90deg,transparent,#b68235)}
.orn i:last-child{transform:scaleX(-1)}
.orn b{width:12px;height:12px;background:#b68235;transform:rotate(45deg)}
h1{font-family:Corm;font-weight:600;font-size:82px;line-height:1.04;margin:0;color:${dark ? '#f3e6d0' : '#2a2016'};letter-spacing:-.5px;text-wrap:balance}
p{font-size:35px;line-height:1.38;margin:22px 0 0;color:${dark ? '#d9b783' : '#7d5411'};text-wrap:balance}
.ph{position:absolute;left:${(1080 - fw) / 2}px;top:${tab ? 560 : 520}px;width:${fw}px;box-sizing:border-box;padding:${bez}px;border-radius:${rad}px;
 background:${dark ? '#0b0a09' : '#1f1b17'};box-shadow:0 40px 90px rgba(60,40,10,${dark ? .6 : .28}),0 0 0 2px ${dark ? '#5a4a33' : '#3a3128'} inset}
.ph img{display:block;width:100%;border-radius:${rad - bez}px}
</style></head><body><div class="cap"><div class="orn"><i></i><b></b><i></i></div><h1>${h}</h1><p>${s}</p></div>
<div class="ph"><img src="file://${img}"></div></body></html>`;
};
(async () => {
  const b = await chromium.launch();
  for (const dev of ['phone', 'tab7', 'tab10']) {
    const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: dev === 'tab10' ? 4 / 3 : 1 });
    const p = await ctx.newPage();
    for (const lang of ['uk', 'en']) {
      const dir = path.join(OUT, dev, lang); fs.mkdirSync(dir, { recursive: true });
      for (const [k, cap] of Object.entries(CAP[lang])) {
        const html = path.join(OUT, '_tmp.html');
        fs.writeFileSync(html, page(path.join(RAW, dev, k + '.png'), cap, k === '08_night', dev));
        await p.goto('file://' + html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
        await p.screenshot({ path: path.join(dir, `${k}.png`) });
      }
      console.log('done', dev, lang);
    }
    await ctx.close();
  }
  fs.unlinkSync(path.join(OUT, '_tmp.html'));
  await b.close();
})();
