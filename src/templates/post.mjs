import site from "../site.config.mjs";
import { escapeHtml } from "./helpers.mjs";
import { arrowLeft, arrowRight } from "./icons.mjs";
import { layout } from "./layout.mjs";
import { absoluteUrl } from "./seo.mjs";

function renderNavItem(post, direction) {
  if (!post) return "";
  const isNewer = direction === "newer";
  return `
          <a class="post-nav__item post-nav__item--${direction}" href="${post.slug}.html">
            <span class="post-nav__label">${isNewer ? `${arrowLeft} 较新的一篇` : `较早的一篇 ${arrowRight}`}</span>
            <span class="post-nav__title">${escapeHtml(post.title)}</span>
          </a>`;
}

export function renderPost({ post, newer, older }) {
  const root = "../";
  const articleUrl = absoluteUrl(post.url);
  const aboutUrl = absoluteUrl("about.html");
  const articleData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: "zh-CN",
    articleSection: post.category,
    keywords: post.tags.join(", "),
    wordCount: post.wordCount,
    timeRequired: `PT${post.readingTime}M`,
    author: {
      "@type": "Person",
      name: site.author,
      ...(aboutUrl ? { url: aboutUrl } : {}),
    },
    publisher: { "@type": "Person", name: site.author },
    ...(articleUrl
      ? {
          url: articleUrl,
          mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
        }
      : {}),
  };
  const cover = post.cover
    ? `
      <figure class="post-cover container reveal" style="--reveal-delay: 80ms">
        <img src="../${escapeHtml(post.cover)}" alt="${escapeHtml(post.coverAlt)}" width="800" height="560" decoding="async">
      </figure>`
    : "";
  const navItems = renderNavItem(newer, "newer") + renderNavItem(older, "older");
  const nav = navItems
    ? `
      <div class="container">
        <nav class="post-nav" aria-label="继续阅读">${navItems}
        </nav>
      </div>`
    : "";

  const content = `
    <main id="main" class="post-page">
      <article class="post-article">
        <header class="post-hero container reveal">
          <div class="post-hero__top">
            <a class="back-link" href="${root}index.html">${arrowLeft} 所有文章</a>
            <p class="post-hero__category">${escapeHtml(post.category)}</p>
          </div>
          <h1>${escapeHtml(post.title)}</h1>
          <p class="post-hero__desc">${escapeHtml(post.description)}</p>
          <div class="post-meta">
            <span class="post-meta__author">文 / ${escapeHtml(site.author)}</span>
            <span class="meta-sep" aria-hidden="true">/</span>
            <time datetime="${post.date}">${post.cnDate}</time>
            <span class="meta-sep" aria-hidden="true">/</span>
            <span>约 ${post.readingTime} 分钟</span>
            <span class="meta-sep" aria-hidden="true">/</span>
            <span>${post.wordCount.toLocaleString("zh-CN")} 字</span>
          </div>
        </header>${cover}

        <div class="post-body container">
          <div class="post-content prose">
            ${post.bodyHtml}
          </div>
        </div>

        <div class="container">
          <footer class="post-end" data-reading-end>
            <span class="post-end__mark" aria-hidden="true">· 完 ·</span>
            <div class="tag-list" aria-label="文章标签">
              ${post.tags.map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`).join("")}
            </div>
          </footer>
        </div>${nav}
      </article>
    </main>`;

  return layout({
    pageTitle: `${post.title}｜${site.name}`,
    description: post.description,
    content,
    root,
    navKey: "home",
    pageClass: "page-post",
    isArticle: true,
    publishedTime: post.date,
    section: post.category,
    tags: post.tags,
    canonicalPath: post.url,
    structuredData: [articleData],
  });
}
