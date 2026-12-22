#!/usr/bin/env node
// Renders the blog from src/blog/*.html + src/blog/articles.json. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.resolve(HERE, '../..');
const dir = ROOT === '' ? '.' : ROOT;
const SRC = path.join(dir, 'src/blog');
const OUT = path.join(dir, 'blog');
const SITE = 'https://ahmedawad.art';
const GTM = 'G-X5Z65CVXXJ';

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const articles = JSON.parse(fs.readFileSync(path.join(SRC, 'articles.json'), 'utf8'));
fs.mkdirSync(OUT, { recursive: true });

const stripTags = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const readMinutes = (text) => Math.max(3, Math.round(text.length / 900));

const NAV = (active) => `<nav id="nav">
  <a class="nbrand" href="/#hero" aria-label="أحمد عوض — الجوكر"><picture><source media="(max-width:520px)" srcset="/logo-nav-sm.png"><img src="/logo-nav.png" alt="" width="99" height="38"></picture></a>
  <a class="cta" href="/#contact">تواصل</a>
  <a href="/#hero">عنّي</a>
  <a href="/#work">الشغل</a>
  <a href="/#serv">الخدمات</a>
  <a href="/#tools">الأدوات</a>
  <a href="/blog/"${active === 'blog' ? ' class="on" aria-current="page"' : ''}>المقالات</a>
</nav>`;

const FOOTER = `<footer><div class="jk">JOKER</div><div class="nm"><b>أحمد عوض</b> · مصمم · كاتب · صانع فيديو بالذكاء الاصطناعي</div><div class="en">DESIGN · WRITING · AI VIDEO</div><div class="cp">© 2026 أحمد عوض — كل الحقوق محفوظة</div></footer>`;

const PWA_VARIANT = 'card'; // 'card' = install card above the footer (the approved variant)
const PWA_ICON = `<button class="ninst" id="pwaNav" type="button" hidden aria-label="أضف الموقع للشاشة الرئيسية" title="أضف الموقع للشاشة الرئيسية"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M12 7.5v6"/><path d="M9.4 11l2.6 2.6L14.6 11"/></svg></button>`;
const PWA_BAR = `<section class="pinst" id="pwaBar" hidden><div class="pi"><b>أضف الموقع للشاشة الرئيسية</b><span>يفتح زي أي تطبيق، من غير شريط المتصفح.</span></div><button class="pib" id="pwaBarBtn" type="button">إضافة</button></section>`;
const PWA_CARD = `<div class="pwa-cta pwa-card" id="pwaCard" hidden><div class="pw"><div class="ph"><span class="pi"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M12 7.5v6"/><path d="M9.4 11l2.6 2.6L14.6 11"/></svg></span><b>ثبّت الموقع</b></div><span class="pt">افتحه من شاشتك زي أي تطبيق، من غير متصفح.</span><button class="pb" type="button">ثبّت</button></div></div>`;
const PWA_SHEET = `<div id="pwaSheet" hidden><div class="psb" role="dialog" aria-modal="true" aria-labelledby="psbt"><h4 id="psbt">أضف الموقع للشاشة الرئيسية</h4><ol><li>اضغط زر المشاركة في سفاري (المربع اللي فيه سهم لفوق).</li><li>انزل في القائمة واختار «إضافة إلى الشاشة الرئيسية».</li><li>اضغط «إضافة» في أعلى الشاشة.</li></ol><button class="psx" type="button">تمام</button></div></div>`;
const PWA_JS = `<script>(function(){if("serviceWorker" in navigator){addEventListener("load",function(){navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"}).catch(function(){})})}var card=document.getElementById("pwaCard"),sheet=document.getElementById("pwaSheet"),deferred=null;if(!card)return;var btn=card.querySelector(".pb");function hide(){card.hidden=true}function show(){card.hidden=false}var standalone=(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true);if(standalone){hide();return}var ua=navigator.userAgent||"";var isIOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;show()});addEventListener("appinstalled",function(){deferred=null;hide()});if(isIOS)show();function go(e){e.preventDefault();e.stopPropagation();if(deferred){deferred.prompt();deferred.userChoice.then(function(){deferred=null;hide()}).catch(function(){deferred=null;hide()});return}if(sheet)sheet.hidden=false}if(btn)btn.addEventListener("click",go);if(sheet){var c=sheet.querySelector(".psx");if(c)c.addEventListener("click",function(){sheet.hidden=true});sheet.addEventListener("click",function(e){if(e.target===sheet)sheet.hidden=true})}})();</script>`;

function head({ title, desc, url, image, imageAlt, keywords, jsonld, type = 'article' }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="keywords" content="${esc(keywords)}">
<link rel="canonical" href="${url}">
<meta name="author" content="أحمد عوض">
<meta name="theme-color" content="#20447B">
<meta name="robots" content="index,follow">
<link rel="alternate" hreflang="ar" href="${url}">
<link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="أحمد عوض · JOKER">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/webp">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta property="og:locale" content="ar_AR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${esc(imageAlt)}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/c.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/blog/blog.css">
<script async src="https://www.googletagmanager.com/gtag/js?id=${GTM}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GTM}');</script>
${jsonld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')}
</head>
<body>
<main>
${NAV(type === 'article' ? 'blog' : 'blog')}`;
}

// ---------- article pages ----------
for (const a of articles) {
  const body = fs.readFileSync(path.join(SRC, a.slug + '.html'), 'utf8');
  const text = stripTags(body);
  const url = `${SITE}/blog/${a.slug}/`;
  const image = `${SITE}${a.cover}`;
  const mins = readMinutes(text);

  const blogPosting = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.h1,
    description: a.desc,
    image: [image],
    inLanguage: 'ar',
    datePublished: a.dateISO,
    dateModified: a.dateISO,
    articleSection: a.section,
    keywords: a.keywords.join(', '),
    wordCount: text.split(' ').length,
    author: { '@type': 'Person', name: 'أحمد عوض', alternateName: 'JOKER', url: SITE + '/', jobTitle: 'مصمم وكاتب وصانع فيديو بالذكاء الاصطناعي' },
    publisher: { '@type': 'Organization', name: 'أحمد عوض · JOKER', url: SITE + '/' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    ...(a.sources && a.sources.length ? { citation: a.sources.map((x) => x.url) } : {}),
  };
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'المقالات', item: SITE + '/blog/' },
      { '@type': 'ListItem', position: 3, name: a.h1, item: url },
    ],
  };
  const jsonld = [blogPosting, crumbs];
  if (a.faq && a.faq.length) {
    jsonld.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: a.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }

  const html = `${head({
    title: a.title || `${a.h1} | أحمد عوض`,
    desc: a.desc,
    url, image, imageAlt: a.coverAlt, keywords: a.keywords.join(', '), jsonld,
  })}

<div class="wrap">
  <div class="crumbs"><a href="/">الرئيسية</a><span class="sep">/</span><a href="/blog/">المقالات</a><span class="sep">/</span><span>${esc(a.section)}</span></div>

  <header class="ahero">
    <div>
      <span class="eyebrow">${esc(a.kicker)}</span>
      <h1>${esc(a.h1)}</h1>
      ${a.dek ? `<p class="dek">${esc(a.dek)}</p>` : ''}
      <div class="meta">
        <span>بقلم <b>أحمد عوض</b></span>
        <span><time datetime="${a.dateISO}">${esc(a.dateLabel)}</time></span>
        <span>قراءة ${mins} دقائق</span>
      </div>
    </div>
    <figure class="cover">
      <img src="${a.cover}" alt="${esc(a.coverAlt)}" title="${esc(a.coverTitle)}" width="1200" height="675" fetchpriority="high" decoding="async">
    </figure>
  </header>

  <article class="article">
${a.answer ? `    <div class="answer"><span class="alab">الإجابة المختصرة</span>${a.answer.split(/\n{2,}/).map((x) => `<p>${esc(x)}</p>`).join('')}</div>\n` : ''}    <div class="prose">
${body}
    </div>
${(a.sources && a.sources.length) ? `    <section class="sources"><h2>المصادر</h2><ol>${a.sources.map((x) => `<li><a href="${x.url}" target="_blank" rel="noopener">${esc(x.label)}</a></li>`).join('')}</ol></section>\n` : ''}
${a.ctaHtml ? `    ${a.ctaHtml}\n` : ''}
    <div class="author">
      <img src="/logo-nav.png" alt="أحمد عوض" width="56" height="56">
      <div class="who"><b>أحمد عوض (JOKER)</b><span>مصمم · كاتب · صانع فيديو بالذكاء الاصطناعي</span></div>
      <a class="btn" href="/#brief">تواصل</a>
    </div>
  </article>
</div>
</main>
${PWA_CARD}
${FOOTER}
${PWA_SHEET}
${PWA_JS}
</body>
</html>
`;
  fs.mkdirSync(path.join(OUT, a.slug), { recursive: true });
  fs.writeFileSync(path.join(OUT, a.slug, 'index.html'), html);
  console.log('built blog/' + a.slug + '/index.html');
}

// ---------- blog index ----------
const cards = articles.map((a) => `    <a class="pcard" href="/blog/${a.slug}/">
      <span class="thumb"><img src="${a.cover}" alt="${esc(a.coverAlt)}" width="1200" height="675" loading="lazy" decoding="async"></span>
      <span class="body">
        <span class="kicker">${esc(a.kicker)}</span>
        <h2>${esc(a.h1)}</h2>
        <p>${esc(a.card || a.dek || a.desc || '')}</p>
        <span class="more">اقرأ المقال ←</span>
      </span>
    </a>`).join('\n');

const indexHtml = `${head({
  title: 'المقالات | أحمد عوض · JOKER',
  desc: 'مقالات أحمد عوض عن التسويق والتصميم والمحتوى وإنتاج الفيديو بالذكاء الاصطناعي للعلامات التجارية في مصر والخليج.',
  url: SITE + '/blog/',
  image: SITE + articles[0].cover,
  imageAlt: articles[0].coverAlt,
  keywords: 'مقالات تسويق, تصميم, محتوى, فيديو بالذكاء الاصطناعي, أحمد عوض',
  type: 'website',
  jsonld: [{
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'المقالات | أحمد عوض · JOKER',
    url: SITE + '/blog/',
    inLanguage: 'ar',
    author: { '@type': 'Person', name: 'أحمد عوض', url: SITE + '/' },
    blogPost: articles.map((a) => ({ '@type': 'BlogPosting', headline: a.h1, url: `${SITE}/blog/${a.slug}/`, image: SITE + a.cover, datePublished: a.dateISO })),
  }],
})}

<div class="wrap">
  <div class="crumbs"><a href="/">الرئيسية</a><span class="sep">/</span><span>المقالات</span></div>
  <header class="bhead">
    <h1>المقالات</h1>
    <p>شغل وعمل، عن التسويق والتصميم والمحتوى وإنتاج الفيديو بالذكاء الاصطناعي، مكتوب من الشغل نفسه.</p>
  </header>
  <section class="cards${articles.length===1?" single":""}">
${cards}
  </section>
</div>
</main>
${PWA_CARD}
${FOOTER}
${PWA_SHEET}
${PWA_JS}
</body>
</html>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), indexHtml);
fs.copyFileSync(path.join(SRC, 'blog.css'), path.join(OUT, 'blog.css'));
console.log('built blog/index.html + blog/blog.css');
