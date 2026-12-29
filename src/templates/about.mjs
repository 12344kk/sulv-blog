import site from "../site.config.mjs";
import { escapeHtml } from "./helpers.mjs";
import { arrowRight } from "./icons.mjs";
import { layout } from "./layout.mjs";
import { absoluteUrl } from "./seo.mjs";

const facts = [
  ["现居", site.location],
  ["身份", "写作者 · 独立设计师"],
  ["正在读", "《山茶文具店》"],
  ["小习惯", "走路时不戴耳机"],
];

export function renderAbout({ about }) {
  const aboutUrl = absoluteUrl("about.html");
  const profileData = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `关于${site.name}`,
    description: about.lead,
    inLanguage: "zh-CN",
    ...(aboutUrl ? { url: aboutUrl } : {}),
    mainEntity: {
      "@type": "Person",
      name: site.author,
      description: about.lead,
      jobTitle: "写作者、独立设计师",
      ...(site.location
        ? { address: { "@type": "PostalAddress", addressLocality: site.location } }
        : {}),
      ...(site.email ? { email: site.email } : {}),
      ...(aboutUrl ? { url: aboutUrl } : {}),
    },
  };
  const content = `
    <main id="main">
      <section class="about-hero container">
        <div class="about-hero__copy reveal">
          <p class="eyebrow">${escapeHtml(about.eyebrow)}</p>
          <h1>${escapeHtml(about.title)}</h1>
          <p class="about-hero__lead">${escapeHtml(about.lead)}</p>
        </div>
        <figure class="about-portrait reveal" style="--reveal-delay: 120ms">
          <div class="about-portrait__frame">
            <img src="${escapeHtml(about.image)}" alt="${escapeHtml(about.imageAlt)}" width="600" height="760" decoding="async">
            <figcaption>${escapeHtml(about.imageCaption)}</figcaption>
          </div>
        </figure>
      </section>

      <section class="about-main" aria-label="关于我的一些事">
        <aside class="about-aside reveal">
          <p class="eyebrow">AT A GLANCE</p>
          <dl class="fact-list">
            ${facts.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("\n            ")}
          </dl>
        </aside>

        <div class="about-story-wrap reveal" style="--reveal-delay: 100ms">
          <div class="about-story prose">
            ${about.bodyHtml}
          </div>

          <div class="about-letter">
            <span class="about-letter__stamp" aria-hidden="true">见字<br>如面</span>
            <p class="eyebrow">WRITE BACK</p>
            <h2>写封信给我</h2>
            <p>如果你也有一个无所事事的下午，或者想聊聊某本书、某条街，欢迎来信。我会认真读，也会认真回。</p>
            <a class="button-ink" href="mailto:${escapeHtml(site.email)}">${escapeHtml(site.email)} ${arrowRight}</a>
          </div>
        </div>
      </section>
    </main>`;

  return layout({
    pageTitle: `关于｜${site.name}`,
    description: about.lead,
    content,
    navKey: "about",
    pageClass: "page-about",
    canonicalPath: "about.html",
    structuredData: [profileData],
  });
}
