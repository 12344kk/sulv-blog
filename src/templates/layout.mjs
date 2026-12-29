import site from "../site.config.mjs";
import { escapeHtml } from "./helpers.mjs";
import { absoluteUrl, jsonForScript, siteBaseUrl } from "./seo.mjs";

function navLink({ href, label, active, current, root }) {
  const currentAttribute = current ? ' aria-current="page"' : "";
  return `<a class="site-nav__link${active ? " is-active" : ""}" href="${root}${href}"${currentAttribute}>${label}</a>`;
}

export function layout({
  pageTitle,
  description,
  content,
  root = "",
  navKey = "home",
  pageClass = "",
  isArticle = false,
  publishedTime = "",
  section = "",
  tags = [],
  canonicalPath = null,
  metaRobots = "index, follow, max-image-preview:large",
  structuredData = [],
}) {
  const year = new Date().getFullYear();
  const isHome = navKey === "home" && pageClass === "page-home";
  const isAbout = navKey === "about";
  const canonicalUrl = canonicalPath === null ? "" : absoluteUrl(canonicalPath);
  const hasFeed = Boolean(siteBaseUrl());
  const verificationTags = [
    ["google-site-verification", site.verification?.google],
    ["msvalidate.01", site.verification?.bing],
    ["baidu-site-verification", site.verification?.baidu],
  ]
    .filter(([, value]) => typeof value === "string" && value.trim())
    .map(([name, value]) => `<meta name="${name}" content="${escapeHtml(value.trim())}">`)
    .join("\n    ");
  const discoveryLinks = [
    canonicalUrl ? `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">` : "",
    hasFeed
      ? `<link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.name)} · ${escapeHtml(site.tagline)}" href="${root}feed.xml">`
      : "",
  ]
    .filter(Boolean)
    .join("\n    ");
  const articleMeta = publishedTime
    ? `
    <meta property="article:published_time" content="${escapeHtml(publishedTime)}">
    <meta property="article:section" content="${escapeHtml(section)}">
    ${tags.map((tag) => `<meta property="article:tag" content="${escapeHtml(tag)}">`).join("\n    ")}`
    : "";

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="robots" content="${escapeHtml(metaRobots)}">${discoveryLinks ? `\n    ${discoveryLinks}` : ""}${verificationTags ? `\n    ${verificationTags}` : ""}
    <meta name="author" content="${escapeHtml(site.author)}">
    <meta name="theme-color" content="#f8f4ec">
    <meta name="color-scheme" content="light">
    <meta property="og:type" content="${isArticle ? "article" : "website"}">
    <meta property="og:site_name" content="${escapeHtml(site.name)}">
    <meta property="og:title" content="${escapeHtml(pageTitle)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:locale" content="zh_CN">${canonicalUrl ? `\n    <meta property="og:url" content="${escapeHtml(canonicalUrl)}">` : ""}${articleMeta}
    <link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="${root}assets/styles/main.css">
    <script>document.documentElement.classList.add("js");</script>${structuredData.length ? `\n    ${structuredData.map((item) => `<script type="application/ld+json">${jsonForScript(item)}</script>`).join("\n    ")}` : ""}
  </head>
  <body id="top" class="${escapeHtml(pageClass)}">
    <a class="skip-link" href="#main">跳到正文</a>
    ${isArticle ? '<div class="reading-progress" aria-hidden="true"><span class="reading-progress__bar" data-reading-bar></span></div>' : ""}

    <header class="site-header" data-site-header>
      <div class="container site-header__inner">
        <a class="brand" href="${root}index.html" aria-label="${escapeHtml(site.name)} · 首页">
          <span class="brand__seal" aria-hidden="true">素</span>
          <span class="brand__type">
            <span class="brand__name">${escapeHtml(site.name)}</span>
            <span class="brand__tagline">${escapeHtml(site.tagline)}</span>
          </span>
        </a>

        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="打开导航菜单" data-nav-toggle>
          <span class="nav-toggle__label" data-nav-label>菜单</span>
          <span class="nav-toggle__icon" aria-hidden="true"><span></span><span></span></span>
        </button>

        <nav class="site-nav" id="site-nav" aria-label="主导航">
          ${navLink({ href: "index.html", label: "文章", active: isHome || isArticle, current: isHome, root })}
          ${navLink({ href: "about.html", label: "关于", active: isAbout, current: isAbout, root })}
        </nav>
      </div>
    </header>

    ${content}

    <footer class="site-footer">
      <div class="container">
        <div class="site-footer__main">
          <div class="site-footer__brand">
            <a class="brand brand--footer" href="${root}index.html" aria-label="${escapeHtml(site.name)} · 首页">
              <span class="brand__seal" aria-hidden="true">素</span>
              <span class="brand__type">
                <span class="brand__name">${escapeHtml(site.name)}</span>
                <span class="brand__tagline">${escapeHtml(site.latin)} · ${escapeHtml(site.tagline)}</span>
              </span>
            </a>
            <p class="site-footer__line">在字里行间，<br>歇一会儿。</p>
          </div>
          <nav class="site-footer__nav" aria-label="页脚导航">
            <a href="${root}index.html">文章</a>
            <a href="${root}about.html">关于</a>
            <a href="#top">回到顶部 <span aria-hidden="true">↑</span></a>
          </nav>
        </div>
        <div class="site-footer__bottom">
          <span>© ${year} ${escapeHtml(site.name)} · ${escapeHtml(site.author)}</span>
          <span class="site-footer__note">慢慢写，慢慢走。</span>
        </div>
      </div>
    </footer>

    <script src="${root}assets/scripts/main.js" defer></script>
  </body>
</html>
`;
}
