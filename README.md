# MyWardrobe — AI Fashion Assistant

> **MyWardrobe — Sening garderobing, sening uslubing, cheksiz imkoniyatlar!**

MyWardrobe — kiyimlarni raqamli garderobda saqlash, sun’iy intellekt yordamida kombinatsiyalar yaratish va obrazni **3D avatarda** ko‘rish imkonini beruvchi veb-platforma (Beta versiya).
"Loyihalarni boshqarish" fani bo‘yicha mustaqil ta’lim loyihasi.

![MyWardrobe](assets/preview.jpg)

## Sahifalar
| Sahifa | Imkoniyatlar |
|---|---|
| Bosh sahifa | Model, garderob va AI kombinatsiyalar kartalari, “Nega aynan MyWardrobe?”, “Qanday ishlaydi?”, Narxlar |
| Mening garderobim | Kategoriyalar, qidiruv, sevimlilar, kiyim qo‘shish (surat yuklansa AI rangni aniqlaydi) |
| AI Stilist | Chat: bugungi obraz, universitet, mavsum, uchrashuv, rang maslahatlari |
| Kombinatsiyalar | Vaziyat / mavsum / rang bo‘yicha AI kombinatsiyalar, moslik foizi, saqlash |
| 3D Studio | Haqiqiy 3D model (ayol / erkak), sichqoncha yoki barmoq bilan 360° aylantirish, avto-aylanish, kattalashtirish, old/yon/orqa; tanlangan kiyim rangi model ustida darhol o‘zgaradi; **bo‘y va vazn** bo‘yicha qomat moslashadi; foto rejimi, obraz bahosi, fon, saqlash |
| Kirish / Ro‘yxatdan o‘tish | Ism, email, parol (SHA-256 xesh), jins, bo‘y va vazn; profil Sozlamalar sahifasida, chiqish (demo: ma’lumotlar faqat brauzerda) |
| Virtual Try-On | Asl surat → kiyib ko‘rish natijasi (demo), o‘z suratingizni yuklash |
| Sozlamalar | Til, mavzu, demo ma’lumotlarni tiklash |
| Kiyim taqvimi | Haftalik / oylik reja, ob-havo, obrazni almashtirish |
| Aqlli xarid | Yangi kiyimning garderobga mosligini tekshirish, o‘xshash kiyim ogohlantirishi |
| Statistika | Faol/kam kiyiladigan kiyimlar, eng ko‘p kiyiladiganlar, kategoriya va ranglar |

Til: **O‘zbek / English / Русский**. Qorong‘i va yorug‘ mavzu.

## Texnologiyalar
- HTML, CSS, JavaScript (ES modules), build kerak emas
- Kiyim va model tasvirlari loyiha dizayn maketlaridan olingan va [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) bilan 4x tiniqlashtirilgan (`assets/img/`)
- 3D: [three.js](https://threejs.org) r160 (`js/vendor/three`, MIT) va `js/human/` — realistik odam modeli: tana bo‘y/vazn bo‘yicha MakeHuman morflari bilan o‘zgaradi, kiyimlar (futbolka, sviter, ko‘ylak, kurtka, shim, jinsi, poyabzal) tanaga moslab kiydiriladi (.mhclo fitting)
- Odam tanasi, soch va kiyim modellari: MakeHuman hamjamiyatining CC0 (jamoat mulki) assetlari (`assets/human/`, mualliflar ro‘yxati `assets/human/ASSETS-source.md`); tana va kiyim moslash kodi [VRM Avatar Maker](https://github.com/ffunch/vrm-avatar-maker) loyihasidan (MIT, `js/human/LICENSE`)
- Ma’lumotlar brauzerning `localStorage`ida saqlanadi (backend yo‘q — prototip)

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
assets/img/         — kiyim va model suratlari
js/app.js           — router va barcha sahifalar
js/human/           — 3D odam modeli (aylantirish, kiyim, qomat)
assets/human/       — tana, soch, kiyim ma’lumotlari va teksturalari (CC0)
```
