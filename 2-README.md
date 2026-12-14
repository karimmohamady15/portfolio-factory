# مولّد صفحات الأعمال

قالب واحد لصفحة أعمال عربية (RTL)، وملف بيانات لكل شخص. الأمر `node build.mjs` يبني صفحة لكل ملف في `data/`، ويعيد بناء صفحة المعرض `index.html`.

بدون أي مكتبات. محتاج Node 18 أو أحدث.

## إضافة شخص جديد

1. انسخ أي ملف من `data/` وسمّه باسم الشخص، مثال `data/sara.json`.
2. غيّر `slug` (اسم المجلد اللي هيتعمل) و`name` و`role`، واملأ الباقي.
3. لو عنده صور أعمال، حطها في `assets/sites/` واكتب مسارها في `image`، مثال `assets/sites/sara-1.webp`. لو مفيش صورة، الكارت بيتعمل بلون تلقائي.
4. شغّل `node build.mjs`.
5. ارفع التعديلات على GitHub. Vercel بينشر تلقائي.

## حقول ملف البيانات

| الحقل | إلزامي | معناه |
| --- | --- | --- |
| `slug` | نعم | اسم مجلد الصفحة، بحروف إنجليزية صغيرة |
| `name` | نعم | الاسم اللي يظهر في العنوان |
| `role` | نعم | المهنة، سطر واحد |
| `tagline` | لا | جملة تعريف قصيرة تحت الاسم |
| `available` / `availability` | لا | شارة التوفر ونصها |
| `location` / `responseTime` | لا | مكان العمل ومدة الرد |
| `theme` | لا | `primary` و`accent` و`bg` بأكواد ألوان |
| `stats` | لا | حتى 3 أرقام: `value` و`label` |
| `bio` | لا | مصفوفة فقرات |
| `socials` | لا | روابط: `label` و`url` |
| `work` | لا | الأعمال: `title`, `description`, `image`, `url`, `tags` |
| `links` | لا | قسم روابط إضافي: `title`, `note`, `items[{title,description,url}]` |
| `contact` | لا | `heading`, `lead`, `whatsapp` (أرقام فقط), `email` |
| `demo` | لا | `true` يخلي الصفحة تظهر بشارة «بيانات تجريبية» |

`whatsapp` و`email` فاضيين افتراضيا، وبيظهر مكانهم مربع مكتوب فيه إن بيانات التواصل تتضاف.

## الصور

- مقاس مقترح: 1280×800 (16:10)، صيغة WebP، أقل من 150 كيلوبايت.
- أمر التحويل: `magick shot.png -resize 1280x -quality 80 assets/sites/name.webp`

## النشر

المشروع بيتبني كملفات ثابتة، فمفيش Build Command على Vercel: الملفات المولّدة (`index.html` و`<slug>/index.html`) بتترفع مع الريبو، وVercel بيخدمها زي ما هي.

## الملفات

```
build.mjs          المولّد
data/*.json        ملف بيانات لكل شخص
assets/style.css   التنسيق المشترك
assets/sites/      صور الأعمال
index.html         صفحة المعرض (مولّدة)
<slug>/index.html  صفحة كل شخص (مولّدة)
```

<!-- overwrite test -->
