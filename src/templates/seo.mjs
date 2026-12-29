import site from "../site.config.mjs";

/**
 * 站点公开网址（来自 site.config.mjs 的 url）。
 * 留空时返回空字符串，站点仍然可以完整构建和本地预览。
 */
export function siteBaseUrl() {
  const raw = String(site.url ?? "").trim();
  if (!raw) return "";

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("site.config.mjs 的 url 不是有效网址，应类似 https://sulv.example.com");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("site.config.mjs 的 url 必须以 http:// 或 https:// 开头");
  }
  if (parsed.search || parsed.hash) {
    throw new Error("site.config.mjs 的 url 不要包含 ? 查询参数或 # 锚点");
  }

  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
}

export function absoluteUrl(pathname = "") {
  const base = siteBaseUrl();
  if (!base) return "";
  const cleanPath = String(pathname).replace(/^\/+/, "");
  return cleanPath ? `${base}/${cleanPath}` : `${base}/`;
}

export function jsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function escapeXml(value = "") {
  return String(value).replace(
    /[<>&'"]/g,
    (character) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        "'": "&apos;",
        '"': "&quot;",
      })[character],
  );
}

function rfc822Date(date) {
  return new Date(`${date}T00:00:00Z`).toUTCString();
}

/** 始终允许抓取；设置公开网址后再追加 Sitemap 行。 */
export function renderRobotsTxt() {
  const lines = ["User-agent: *", "Allow: /"];
  if (siteBaseUrl()) lines.push("", `Sitemap: ${absoluteUrl("sitemap.xml")}`);
  return `${lines.join("\n")}\n`;
}

/** 仅在设置了公开网址时调用，生成包含文章、首页与关于页的 sitemap。 */
export function renderSitemap(posts) {
  const latestDate = posts[0]?.date;
  const entries = [
    { loc: absoluteUrl(""), lastmod: latestDate },
    ...posts.map((post) => ({ loc: absoluteUrl(post.url), lastmod: post.date })),
    { loc: absoluteUrl("about.html"), lastmod: "" },
  ];
  const body = entries
    .map(
      ({ loc, lastmod }) => `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ""}
  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

/** 仅在设置了公开网址时调用，生成 RSS 2.0 订阅源。 */
export function renderFeed(posts) {
  const homeUrl = absoluteUrl("");
  const feedUrl = absoluteUrl("feed.xml");
  const latestDate = posts[0]?.date;
  const items = posts
    .map((post) => {
      const itemUrl = absoluteUrl(post.url);
      const categories = post.tags
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");
      return [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(itemUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(itemUrl)}</guid>`,
        `      <pubDate>${rfc822Date(post.date)}</pubDate>`,
        `      <description>${escapeXml(post.description)}</description>`,
        categories,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${site.name} · ${site.tagline}`)}</title>
    <link>${escapeXml(homeUrl)}</link>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml"/>
    <description>${escapeXml(site.description)}</description>
    <language>zh-CN</language>${latestDate ? `\n    <lastBuildDate>${rfc822Date(latestDate)}</lastBuildDate>` : ""}
    <generator>素履静态博客生成器</generator>
${items ? `${items}\n` : ""}  </channel>
</rss>
`;
}
