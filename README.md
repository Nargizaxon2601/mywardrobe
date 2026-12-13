# MyWardrobe — AI Fashion Assistant

> **MyWardrobe — Sening garderobing, sening uslubing, cheksiz imkoniyatlar!**

MyWardrobe — kiyimlarni raqamli garderobda saqlash, sun’iy intellekt yordamida kombinatsiyalar yaratish va obrazni **3D avatarda** ko‘rish imkonini beruvchi veb-platforma (Beta versiya).
"Loyihalarni boshqarish" fani bo‘yicha mustaqil ta’lim loyihasi.

![MyWardrobe](assets/preview.jpg)

## Sahifalar
| Sahifa | Imkoniyatlar |
|---|---|
| Bosh sahifa | Aylanuvchi 3D avatar, asosiy funksiyalar, “Qanday ishlaydi?” |
| Mening garderobim | Kategoriyalar, qidiruv, sevimlilar, kiyim qo‘shish (surat yuklansa AI rangni aniqlaydi) |
| AI Stilist | Chat: bugungi obraz, universitet, mavsum, uchrashuv, rang maslahatlari |
| Kombinatsiyalar | Vaziyat / mavsum / rang bo‘yicha AI kombinatsiyalar, moslik foizi, saqlash |
| 3D Studio | Erkak va ayol avatar, 360° aylantirish, old/yon/orqa ko‘rinish, harakat, kiyim va rang almashtirish, obrazni saqlash |
| Virtual Try-On | O‘z suratingizni yuklab kiyimni ustiga qo‘yib ko‘rish (demo) |
| Kiyim taqvimi | Haftalik / oylik reja, ob-havo, obrazni almashtirish |
| Aqlli xarid | Yangi kiyimning garderobga mosligini tekshirish, o‘xshash kiyim ogohlantirishi |
| Statistika | Faol/kam kiyiladigan kiyimlar, eng ko‘p kiyiladiganlar, kategoriya va ranglar |

Til: **O‘zbek / English / Русский**. Qorong‘i va yorug‘ mavzu.

## Texnologiyalar
- HTML, CSS, JavaScript (ES modules), build kerak emas
- [Three.js](https://threejs.org) r160 — 3D avatar (`js/vendor/` ichida)
- Ma’lumotlar brauzerning `localStorage`ida saqlanadi

## Ishga tushirish
```bash
python3 -m http.server 8000
# http://localhost:8000
```
GitHub Pages: Settings → Pages → Branch `main`, folder `/ (root)`.

## Tuzilma
```
index.html          — sahifa karkasi (topbar, sidebar)
css/style.css       — dizayn (binafsha uslub)
js/i18n.js          — UZ/EN/RU tarjimalar
js/data.js          — kiyim SVG chizmalari va demo garderob
js/avatar3d.js      — Three.js 3D avatar (erkak/ayol)
js/app.js           — router va barcha sahifalar
```
