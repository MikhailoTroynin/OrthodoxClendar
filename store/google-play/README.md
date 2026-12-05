# Матеріали для Google Play — «Православний календар»

Усе, що треба для сторінки застосунку в Google Play Console (Grow → Store presence → Main store listing),
а також відповіді на анкети розділу App content.

Скріншоти зняті з реального застосунку (веб-збірка з цього репозиторію, екран 1080 × 1920, дата — 6 грудня 2026,
свт. Миколая). Перезняти їх після змін в інтерфейсі можна скриптами з розділу «Як перезібрати» нижче.

## Що де лежить

| Папка / файл | Що це | Вимоги Google Play | Обов’язково? |
|---|---|---|---|
| `01_app-icon/icon_512x512.png` | Іконка застосунку | PNG 32-біт, 512 × 512, ≤ 1 МБ | **Так** |
| `02_feature-graphic/feature_graphic_uk_1024x500.png` | Банер (feature graphic), укр. | PNG/JPEG без прозорості, 1024 × 500, ≤ 15 МБ | **Так** |
| `02_feature-graphic/feature_graphic_en_1024x500.png` | Банер для англійської сторінки | те саме | для en-US |
| `03_phone-screenshots/uk/` | 8 скріншотів телефона з підписами українською | 2–8 шт., PNG/JPEG, 9:16, ≥ 1080 px для рекомендацій | **Так** (мін. 2, а для рекомендацій — 4) |
| `03_phone-screenshots/en/` | ті самі з англійськими підписами | | для en-US |
| `03_phone-screenshots/no-captions/` | чисті скріншоти без рамок і підписів (запасні) | | ні |
| `04_tablet-7in/uk`, `/en` | 8 скріншотів для 7-дюймових планшетів | до 8 шт., 9:16 | рекомендовано |
| `05_tablet-10in/uk`, `/en` | 8 скріншотів для 10-дюймових планшетів, 1440 × 2560 | до 8 шт., 9:16, ≥ 1080 px | рекомендовано |
| `texts/uk-UA/` | назва, короткий і повний опис, примітки до випуску | 30 / 80 / 4000 / 500 символів | **Так** |
| `texts/en-US/` | те саме англійською | | для en-US |
| `texts/screenshot_captions.md` | усі підписи до скріншотів і банера (uk + en) | | довідка |
| `texts/store_settings.md` | категорія, теги, контакти, Data safety, вікова категорія, цільова аудиторія, перелік перевірок перед публікацією | | **Так** (заповнити в консолі) |
| `privacy-policy.html` | чернетка політики конфіденційності (uk + en) — розмістити на сайті й дати посилання | URL обов’язковий | **Так** |

Відеоролик (YouTube) і скріншоти для Chromebook / Android XR / Wear OS не обов’язкові й тут не підготовлені.

## Довжина текстів

| Файл | uk-UA | en-US | Ліміт |
|---|---|---|---|
| `title.txt` | 21 | 17 | 30 |
| `short_description.txt` | 65 | 68 | 80 |
| `full_description.txt` | 2296 | 2165 | 4000 |
| `release_notes.txt` | 312 | 290 | 500 |

## Порядок завантаження в Play Console

1. **Main store listing** → назва, короткий і повний опис з `texts/uk-UA/`.
2. **Graphics**: іконка → `01_app-icon`, банер → `02_feature-graphic/…_uk…`,
   телефон → усі 8 файлів з `03_phone-screenshots/uk/` (за номером), 7" і 10" планшети → `04_…/uk`, `05_…/uk`.
3. **Add translations → English (United States)** → тексти з `texts/en-US/`, зображення з папок `en/` і банер `…_en…`.
4. **App content** → заповнити за `texts/store_settings.md`, вставити URL політики конфіденційності.
5. **Release → Production / Internal testing** → примітки до випуску з `texts/*/release_notes.txt`.

## Як перезібрати зображення

Знадобляться Node, Python 3 з Pillow, Playwright із Chromium і `pngquant`.

1. `npm ci && npx expo export --platform web`, скопіювати `dist` у `<www>/OrthodoxClendar` і запустити
   `python3 -m http.server 8765` у `<www>`.
2. `node store/google-play/tools/capture.js <raw>/phone phone` (а також `tab7`, `tab10`) — знімає 8 екранів
   застосунку (`?noframe`, дата підмінена на 6.12.2026).
3. `node store/google-play/tools/compose.js <raw> <out>` — накладає рамку пристрою й підписи (uk, en).
4. `node store/google-play/tools/feature.js <out> <raw>/phone` — банер 1024 × 500.
