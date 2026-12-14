#!/usr/bin/env node
/**
 * مولّد صفحات الأعمال — Portfolio factory
 *
 * Usage:  node build.mjs
 *
 * Reads every JSON file in ./data, renders one static page per person into
 * ./<slug>/index.html, and rebuilds the gallery at ./index.html.
 * No dependencies. Node 18+.
 */

import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const DATA_DIR = path.join(ROOT, "data");

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const initial = (name = "") => esc(name.trim().charAt(0) || "؟");

const themeVars = (theme = {}) =>
  [
    theme.primary ? `--primary:${esc(theme.primary)}` : "",
    theme.accent ? `--accent:${esc(theme.accent)}` : "",
    theme.bg ? `--bg:${esc(theme.bg)}` : "",
  ]
    .filter(Boolean)
    .join(";");

function head({ title, description, theme, prefix }) {
  const vars = themeVars(theme);
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="profile">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}assets/style.css"${vars ? ` style="${vars}"` : ""}>
</head>`;
}

const themeScript = `<script>
(function () {
  var root = document.documentElement, key = "pf-theme";
  try { var saved = localStorage.getItem(key); if (saved) root.setAttribute("data-theme", saved); } catch (e) {}
  var btn = document.getElementById("theme-btn");
  if (btn) btn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem(key, next); } catch (e) {}
    btn.setAttribute("aria-label", next === "dark" ? "الوضع الفاتح" : "الوضع الليلي");
  });
})();
</script>`;

function workCard(item, prefix) {
  const img = item.image
    ? `<img class="card-img" src="${prefix}${esc(item.image)}" alt="${esc(item.title)}" loading="lazy">`
    : `<div class="card-img card-img-empty" aria-hidden="true"><span>${initial(item.title)}</span></div>`;
  const tags = (item.tags || [])
    .map((t) => `<li>${esc(t)}</li>`)
    .join("");
  const demo = item.demo ? `<span class="chip chip-demo">عمل تجريبي</span>` : "";
  const link = item.url
    ? `<a class="card-link" href="${esc(item.url)}" target="_blank" rel="noopener">افتح الموقع <span aria-hidden="true">↗</span></a>`
    : `<span class="card-link card-link-muted">بدون رابط</span>`;
  return `<article class="card">
      ${img}
      <div class="card-body">
        ${demo}
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.description || "")}</p>
        ${tags ? `<ul class="tags">${tags}</ul>` : ""}
        ${link}
      </div>
    </article>`;
}

function contactBlock(person, file) {
  const c = person.contact || {};
  const has = c.whatsapp || c.email;
  const lines = [];
  if (c.whatsapp) lines.push(`<a class="btn btn-primary" href="https://wa.me/${esc(c.whatsapp.replace(/[^\d]/g, ""))}" target="_blank" rel="noopener">واتساب</a>`);
  if (c.email) lines.push(`<a class="btn btn-ghost" href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
  const body = has
    ? `<div class="contact-actions">${lines.join("")}</div>`
    : `<div class="contact-empty">
        <p>بيانات التواصل تُضاف هنا.</p>
        <p class="contact-hint">واتساب أو بريد إلكتروني — من ملف البيانات <code>data/${esc(file)}</code></p>
      </div>`;
  return `<section class="block contact" id="contact">
      <h2>${esc(c.heading || "هل عندك مشروع؟")}</h2>
      <p class="lead">${esc(c.lead || "")}</p>
      ${body}
    </section>`;
}

function personPage(person, prefix) {
  const stats = (person.stats || []).length
    ? `<ul class="stats">${person.stats
        .map((s) => `<li><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></li>`)
        .join("")}</ul>`
    : "";

  const bio = (person.bio || [])
    .map((p) => `<p>${esc(p)}</p>`)
    .join("");

  const socials = (person.socials || []).length
    ? `<ul class="socials">${person.socials
        .map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`)
        .join("")}</ul>`
    : "";

  const work = (person.work || [])
    .map((item) => workCard(item, prefix))
    .join("\n      ");

  const links = person.links && (person.links.items || []).length
    ? `<section class="block" id="links">
      <h2>${esc(person.links.title || "روابط")}</h2>
      ${person.links.note ? `<p class="block-note">${esc(person.links.note)}</p>` : ""}
      <ul class="link-list">
        ${person.links.items
          .map(
            (l) =>
              `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.title)}</span><small>${esc(l.description || "")}</small></a></li>`
          )
          .join("\n        ")}
      </ul>
    </section>`
    : "";

  const demoBanner = person.demo
    ? `<p class="demo-banner">صفحة تجريبية: الاسم والأعمال هنا وهمية، الغرض منها عرض شكل النموذج فقط.</p>`
    : "";

  const contactBtn = person.contact && person.contact.whatsapp
    ? `<a class="btn btn-primary" href="https://wa.me/${esc(person.contact.whatsapp.replace(/[^\d]/g, ""))}" target="_blank" rel="noopener">راسلني</a>`
    : `<a class="btn btn-primary" href="#contact">راسلني</a>`;

  return `${head({
    title: `${person.name} — ${person.role}`,
    description: person.tagline || person.role,
    theme: person.theme,
    prefix,
  })}
<body>
<div class="wrap">
  ${demoBanner}
  <header class="cover">
    <button class="icon-btn" id="theme-btn" type="button" aria-label="الوضع الليلي">◐</button>
    <p class="cover-role">${esc(person.role)}</p>
  </header>

  <section class="hero">
    <div class="avatar" aria-hidden="true">${initial(person.name)}</div>
    <div class="hero-id">
      <h1>${esc(person.name)}</h1>
      <p class="hero-role">${esc(person.role)}</p>
      ${person.tagline ? `<p class="tagline">${esc(person.tagline)}</p>` : ""}
      <div class="meta">
        ${person.available ? `<span class="pill">${esc(person.availability || "متاح لمشاريع جديدة")}</span>` : ""}
        ${person.location ? `<span>${esc(person.location)}</span>` : ""}
        ${person.responseTime ? `<span class="meta-sep" aria-hidden="true"></span><span>${esc(person.responseTime)}</span>` : ""}
      </div>
      ${socials}
    </div>
    <div class="hero-cta">${contactBtn}</div>
  </section>

  ${stats}

  <section class="block" id="about">
    <h2>نبذة</h2>
    <div class="bio">${bio}</div>
  </section>

  <section class="block" id="work">
    <h2>أعمالي</h2>
    <div class="grid">
      ${work}
    </div>
  </section>

  ${links}

  ${contactBlock(person, person.slug + ".json")}
</div>
<footer class="foot">
  <span>${esc(person.name)}</span>
  <span>${esc(person.role)}</span>
</footer>
${themeScript}
</body>
</html>
`;
}

function galleryPage(people) {
  const cards = people
    .map((p) => {
      const badge = p.demo ? `<span class="chip chip-demo">بيانات تجريبية</span>` : `<span class="chip">صفحة حقيقية</span>`;
      return `<a class="g-card" href="${esc(p.slug)}/index.html">
        <div class="g-avatar" aria-hidden="true">${initial(p.name)}</div>
        <div class="g-body">
          ${badge}
          <h3>${esc(p.name)}</h3>
          <p class="g-role">${esc(p.role)}</p>
          <p class="g-tag">${esc(p.tagline || "")}</p>
          <span class="g-count">${(p.work || []).length} نموذج عمل</span>
        </div>
      </a>`;
    })
    .join("\n      ");

  return `${head({
    title: "معرض النماذج — صفحات أعمال",
    description: "نماذج صفحات أعمال مولّدة من قالب واحد وملفات بيانات.",
    prefix: "",
  })}
<body>
<div class="wrap">
  <header class="cover cover-gallery">
    <button class="icon-btn" id="theme-btn" type="button" aria-label="الوضع الليلي">◐</button>
    <p class="cover-role">معرض النماذج</p>
  </header>

  <section class="hero hero-gallery">
    <div class="hero-id">
      <h1>صفحات أعمال</h1>
      <p class="tagline">قالب واحد، وملف بيانات لكل شخص. الصفحة كلها تتولد من الملف.</p>
    </div>
  </section>

  <section class="block">
    <h2>النماذج</h2>
    <p class="block-note">الصفحة الأولى لشخص حقيقي، والاثنتان التاليتان بيانات تجريبية لعرض شكل النموذج.</p>
    <div class="g-grid">
      ${cards}
    </div>
  </section>
</div>
<footer class="foot">
  <span>معرض النماذج</span>
  <span>${people.length} صفحات</span>
</footer>
${themeScript}
</body>
</html>
`;
}

async function main() {
  const files = (await readdir(DATA_DIR)).filter((f) => f.endsWith(".json")).sort();
  if (!files.length) {
    console.error("No data files in ./data");
    process.exit(1);
  }

  const people = [];
  for (const file of files) {
    const raw = await readFile(path.join(DATA_DIR, file), "utf8");
    let person;
    try {
      person = JSON.parse(raw);
    } catch (e) {
      console.error(`✗ ${file}: invalid JSON — ${e.message}`);
      process.exit(1);
    }
    for (const field of ["slug", "name", "role"]) {
      if (!person[field]) {
        console.error(`✗ ${file}: missing "${field}"`);
        process.exit(1);
      }
    }
    person.slug = String(person.slug).trim().toLowerCase();

    for (const item of person.work || []) {
      if (item.image && !existsSync(path.join(ROOT, item.image))) {
        console.warn(`! ${file}: image not found — ${item.image}`);
      }
    }

    const outDir = path.join(ROOT, person.slug);
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(outDir, "index.html"), personPage(person, "../"), "utf8");
    console.log(`✓ ${person.slug}/index.html  (${person.name}, ${(person.work || []).length} أعمال)`);
    people.push(person);
  }

  people.sort((a, b) => Number(!!a.demo) - Number(!!b.demo));
  await writeFile(path.join(ROOT, "index.html"), galleryPage(people), "utf8");
  console.log(`✓ index.html  (${people.length} صفحات)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
