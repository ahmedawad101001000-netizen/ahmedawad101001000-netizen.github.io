#!/usr/bin/env node
// Renders index.html from src/index.template.html + content.json. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.dirname(new URL(import.meta.url).pathname);
const dir = ROOT === '' ? '.' : ROOT;
const templatePath = path.join(dir, 'src/index.template.html');
const contentPath = path.join(dir, 'content.json');
const outPath = path.join(dir, 'index.html');

const esc = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function get(obj, keyPath) {
  const parts = keyPath.split('.');
  let cur = obj;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[p];
  }
  return cur;
}

function render(tpl, ctx) {
  // {{#each path}} ... {{/each}}
  tpl = tpl.replace(/\{\{#each ([^}]+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (_, key, body) => {
    const list = get(ctx, key.trim());
    if (!Array.isArray(list)) throw new Error('each: not an array: ' + key);
    return list.map((item, i) => {
      const scope = Object.assign({}, ctx, { '@index': i }, item);
      return renderInner(body, scope);
    }).join('');
  });
  return renderInner(tpl, ctx);
}

function renderInner(tpl, ctx) {
  tpl = tpl.replace(/\{\{\{([^}]+)\}\}\}/g, (m, key) => {
    const v = get(ctx, key.trim());
    if (v === undefined) throw new Error('missing raw value for {{{' + key.trim() + '}}}');
    return String(v);
  });
  return tpl.replace(/\{\{(&?)([^#/{][^}]*)\}\}/g, (m, raw, key) => {
    key = key.trim();
    if (key === '') return m;
    const v = get(ctx, key);
    if (v === undefined) throw new Error('missing value for {{' + key + '}}');
    return raw ? String(v) : esc(v);
  });
}

function cardsView(c) {
  const w = c.works;
  const m = c.cards || { p: {}, v: {}, w: {} };
  const meta = (kind, k) => (m[kind] && m[kind][String(k)]) || {};
  const pCards = (c.order.p || []).map((k) => {
    const p = w.p[k];
    const x = meta('p', k);
    return {
      card: '<div class="wc wcp" data-kind="p" data-k="' + k + '" tabindex="0" role="button" aria-label="' + esc(p.sub) +
        '">' + (x.nw ? '<span class="wnew">جديد</span>' : '') + '<img class="wcc" src="' + esc(x.thumb || (p.imgs && p.imgs[0]) || '') + '" alt="' + esc((x.card1 || p.sub || '') + ' — ' + (({ 'Social media design': 'تصميم سوشيال ميديا', 'Print design': 'تصميم برنت' })[x.cardCat] || x.cardCat || 'تصميم') + ' | أحمد عوض') + '" loading="lazy" decoding="async"><span class="wcs"></span>' +
        '<span class="pc1">' + esc(x.card1 || p.sub) + '</span><span class="pc2">' + esc(p.en || '') + '</span>' +
        '<span class="pc3">' + esc(x.cardCat || 'Social media design') + '</span></div>',
    };
  });
  const vCards = (c.order.v || []).map((k) => {
    const v = w.v[k];
    const x = meta('v', k);
    const poster = x.cardPoster || v.poster;
    const srcset = x.cardSrcset ? ' srcset="' + esc(x.cardSrcset) + '"' : '';
    return {
      card: '<div class="wc wcv" data-kind="v" data-k="' + k + '" tabindex="0" role="button" aria-label="' + esc(x.cardName) +
        '"><img src="' + esc(poster) + '"' + srcset +
        ' sizes="(max-width:980px) 120px, 276px" alt="' + esc(x.cardName) + '" width="' + (x.cardW || 560) + '" height="' + (x.cardH || 996) +
        '" loading="lazy" decoding="async"><span class="vpl"></span><span class="vft"><span class="vnm">' + esc(x.cardName) +
        '</span><span class="vtag">AI video</span></span></div>',
    };
  });
  const wCards = (c.order.w || []).map((k) => {
    const it = w.w[k];
    const x = meta('w', k);
    const preview = x.card || (it.body && it.body[0]) || '';
    return {
      card: '<div class="wc wct2" data-kind="w" data-k="' + k + '" tabindex="0" role="button" aria-label="' + esc(it.brand + ' — ' + it.title) +
        '"><span class="wbn">' + esc(it.brand) + '</span><span class="wmid"><span class="wtt">' + esc(it.title) +
        '</span><span class="wrule"></span><span class="wbv">' + esc(preview) + '</span></span><span class="wft"><span class="wa">&#8599;</span>' +
        '<span class="wl">' + esc(x.cardLabel || 'كتابة إبداعية') + '</span></span></div>',
    };
  });
  return { pCards, vCards, wCards };
}

export function build(content) {
  const tpl = fs.readFileSync(templatePath, 'utf8');
  const ctx = Object.assign({}, content, {
    view: cardsView(content),
    works_json: JSON.stringify(content.works, null, 0),
    calc_json: JSON.stringify(content.calc.config, null, 0),
    imgdims_json: JSON.stringify(content.images, null, 0),
  });
  // aliases used by the template
  ctx['calc.config_json'] = ctx.calc_json;
  ctx['imgdims_json'] = ctx.imgdims_json;
  let html = render(tpl, ctx);
  return html;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
  const html = build(content);
  fs.writeFileSync(outPath, html);
  console.log('built ' + outPath + ' (' + Buffer.byteLength(html) + ' bytes)');
}
