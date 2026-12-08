const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2]); const RAW = path.resolve(process.argv[3]);
const NM = path.resolve(__dirname, '../../../node_modules/@expo-google-fonts');
const ICON = path.resolve(__dirname, '../../../assets/icons/icon.svg');
const svg = fs.readFileSync(ICON, 'utf8');
const T = {
  uk: ['Молитовник Київський ізвод', 'Пам’ять святих і пости ·<br>Молитвослов · Святе&nbsp;Письмо'],
  en: ['Orthodox Calendar', 'Saints and fasts · Prayer book · Holy Scripture'],
};
const html = ([h, s]) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Corm;font-weight:600;src:url(file://${NM}/cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf)}
@font-face{font-family:Lora;src:url(file://${NM}/lora/400Regular/Lora_400Regular.ttf)}
html,body{margin:0;width:1024px;height:500px;overflow:hidden}
body{position:relative;background:radial-gradient(90% 120% at 22% 30%, #ffffff 0%, #f6f1ea 50%, #e9dcc8 100%);font-family:Lora}
.ic{position:absolute;left:62px;top:58px;width:150px;height:150px;border-radius:34px;overflow:hidden;box-shadow:0 10px 30px rgba(90,59,10,.18);
 background:radial-gradient(85% 85% at 50% 28%, #ffffff 0%, #f6f1ea 55%, #efe6d9 100%)}
.ic svg{width:100%;height:100%;display:block}
h1{position:absolute;left:62px;top:236px;width:520px;margin:0;font-family:Corm;font-weight:600;font-size:${h.length > 18 ? 66 : 58}px;line-height:1.0;color:#2a2016}
p{position:absolute;left:64px;top:${h.length > 18 ? 392 : 330}px;width:470px;margin:0;font-size:21px;line-height:1.45;color:#7d5411}
.ph{position:absolute;width:250px;padding:9px;border-radius:34px;background:#1f1b17;box-shadow:0 24px 50px rgba(60,40,10,.35)}
.ph img{display:block;width:100%;border-radius:26px}
.a{left:590px;top:60px;transform:rotate(-6deg)}
.b{left:770px;top:110px;transform:rotate(5deg)}
</style></head><body><div class="ic">${svg}</div><h1>${h}</h1><p>${s}</p>
<div class="ph a"><img src="file://${RAW}/01_today.png"></div><div class="ph b"><img src="file://${RAW}/08_night.png"></div></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1024, height: 500 } });
  for (const [lang, t] of Object.entries(T)) {
    const f = path.join(OUT, '_f.html'); fs.writeFileSync(f, html(t));
    await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `feature_graphic_${lang}.png`) });
    fs.unlinkSync(f);
  }
  await b.close();
})();
