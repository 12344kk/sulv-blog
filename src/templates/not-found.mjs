import site from "../site.config.mjs";
import { arrowRight } from "./icons.mjs";
import { layout } from "./layout.mjs";

export function renderNotFound() {
  // 静态托管会在任意错误路径下返回同一份 404.html，相对路径会随目录深度失效，
  // 因此 404 页使用站点根路径（部署在子目录时由 site.config.mjs 的 basePath 调整）。
  const root = site.basePath ? `/${site.basePath.replace(/^\/+|\/+$/g, "")}/` : "/";
  const content = `
    <main id="main" class="not-found container">
      <p class="not-found__code" aria-hidden="true">404</p>
      <p class="eyebrow not-found__eyebrow">LOST IN THE MARGINS</p>
      <h1>这一页，走丢了。</h1>
      <p>也许它被风吹走了，也许只是地址写错了一个字。<br>不如回到首页，重新慢慢走一遍。</p>
      <a class="button-ink" href="${root}index.html">回到首页 ${arrowRight}</a>
    </main>`;

  return layout({
    pageTitle: `页面未找到｜${site.name}`,
    description: "你访问的页面不存在。",
    content,
    root,
    navKey: "",
    pageClass: "page-not-found",
    metaRobots: "noindex, follow",
  });
}
