import site from "../site.config.mjs";
import { escapeHtml, padNumber } from "./helpers.mjs";
import { arrowRight } from "./icons.mjs";
import { layout } from "./layout.mjs";
import { absoluteUrl } from "./seo.mjs";

function renderRow(post, index) {
  const cover = post.cover
    ? `
          <a class="post-row__cover" href="${post.url}" tabindex="-1" aria-hidden="true">
            <img src="${escapeHtml(post.cover)}" alt="" width="800" height="560" loading="lazy" decoding="async">
          </a>`
    : "";

  return `
        <article class="post-row${post.cover ? "" : " post-row--text-only"} reveal" style="--reveal-delay: ${Math.min(index, 4) * 70}ms">
          <span class="post-row__number" aria-hidden="true">${padNumber(index + 1)}</span>
          <div class="post-row__body">
            <div class="post-row__meta">
              <time datetime="${post.date}">${post.dateDot}</time>
              <span class="meta-sep" aria-hidden="true">/</span>
              <span>${escapeHtml(post.category)}</span>
              <span class="meta-sep" aria-hidden="true">/</span>
              <span>约 ${post.readingTime} 分钟</span>
            </div>
            <h3 class="post-row__title"><a href="${post.url}">${escapeHtml(post.title)}</a></h3>
            <p class="post-row__desc">${escapeHtml(post.description)}</p>
            <div class="post-row__foot">
              <span class="post-row__tags" aria-label="标签">${post.tags.map((tag) => `<span>#${escapeHtml(tag)}</span>`).join("")}</span>
              <a class="post-row__more" href="${post.url}" tabindex="-1" aria-hidden="true">阅读全文 ${arrowRight}</a>
            </div>
          </div>${cover}
        </article>`;
}

function renderHero(latest) {
  const { hero } = site;
  const updated = latest
    ? `最近更新 <time datetime="${latest.date}">${latest.cnDate}</time>`
    : "等待第一篇";

  return `
      <section class="hero container">
        <div class="hero__copy reveal">
          <p class="eyebrow hero__eyebrow">${escapeHtml(site.tagline)} · ${escapeHtml(site.volume)}</p>
          <h1 class="hero__title">
            ${escapeHtml(hero.titleLines[0])}<br>
            ${escapeHtml(hero.titleLines[1])}<span class="hero__mark">${escapeHtml(hero.titleAccent)}<svg class="hero__underline" viewBox="0 0 210 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 9.5C34 4.5 62 12 94 8.2 126 4.4 168 9.6 207 6.2"/></svg></span>。
          </h1>
          <p class="hero__lead">${escapeHtml(hero.lead)}</p>
          <div class="hero__actions">
            <a class="text-link" href="#journal">开始阅读 ${arrowRight}</a>
            <span class="hero__updated">${updated}</span>
          </div>
        </div>

        <div class="hero__art reveal" style="--reveal-delay: 140ms" aria-hidden="true">
          <svg class="orbit" viewBox="0 0 420 420" role="presentation">
            <defs>
              <path id="orbit-path" d="M210,210 m-170,0 a170,170 0 1,1 340,0 a170,170 0 1,1 -340,0"/>
            </defs>
            <circle cx="210" cy="210" r="205" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="1"/>
            <circle cx="210" cy="210" r="194" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1.2" stroke-dasharray="1 10" stroke-linecap="round"/>
            <g class="orbit__rotor">
              <text class="orbit__text">
                <textPath href="#orbit-path" startOffset="0" textLength="1048" lengthAdjust="spacing">素履 · 写给日常的慢笔记 · 慢慢走，慢慢写 · 素履 · 写给日常的慢笔记 · 慢慢走，慢慢写 ·</textPath>
              </text>
            </g>
          </svg>
          <div class="hero__disc"><span>慢</span></div>
          <span class="hero__vertical">慢慢走，慢慢写</span>
        </div>
      </section>`;
}

function renderInterlude() {
  const { quote } = site;
  const source = quote.href
    ? `<a href="${escapeHtml(quote.href)}">${escapeHtml(quote.source)}</a>`
    : escapeHtml(quote.source);

  return `
      <section class="interlude reveal" aria-label="摘句">
        <div class="container">
          <div class="interlude__inner">
            <span class="interlude__mark" aria-hidden="true">“</span>
            <blockquote>
              <p>${quote.lines.map(escapeHtml).join("<br>")}</p>
            </blockquote>
            <p class="interlude__source">${source}</p>
          </div>
        </div>
      </section>`;
}

export function renderHome({ posts, latest }) {
  const count = padNumber(posts.length);
  const homeUrl = absoluteUrl("");
  const websiteData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    alternateName: site.latin,
    description: site.description,
    inLanguage: "zh-CN",
    author: { "@type": "Person", name: site.author },
    publisher: { "@type": "Person", name: site.author },
    ...(homeUrl ? { url: homeUrl, "@id": `${homeUrl}#website` } : {}),
  };
  const rows = posts.length
    ? posts.map(renderRow).join("\n")
    : `
        <div class="empty-state">
          <p class="empty-state__title">纸上还有大片空白。</p>
          <p>第一篇文章正在路上，请稍后再来。</p>
        </div>`;
  const note = posts.length
    ? `${escapeHtml(site.journalNote)}目前共 ${count} 篇。`
    : "新的文字正在路上。";

  const content = `
    <main id="main">
      ${renderHero(latest)}

      <section class="journal container" id="journal" aria-labelledby="journal-title">
        <header class="section-heading reveal">
          <div>
            <p class="eyebrow">JOURNAL · 文章索引</p>
            <h2 id="journal-title">近期文章</h2>
          </div>
          <p class="section-heading__note">${note}</p>
        </header>
        <div class="post-list">
          ${rows}
        </div>
      </section>

      ${renderInterlude()}
    </main>`;

  return layout({
    pageTitle: `${site.name} · ${site.tagline}`,
    description: site.description,
    content,
    navKey: "home",
    pageClass: "page-home",
    canonicalPath: "",
    structuredData: [websiteData],
  });
}
