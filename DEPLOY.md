# 上线与搜索引擎收录指南

这个项目是纯静态站点，上线只需要把 `dist/` 放到一个公开的 HTTPS 地址。但「浏览器能打开」和「搜索引擎能搜到」是两件事：前者靠托管，后者还需要站长平台提交与收录等待。

完整流程分三步：**填写公开网址 → 部署 → 提交搜索引擎**。

> 搜索引擎不会因为文件上传成功就立刻收录。新站通常需要几天到数周才会出现第一批结果，排名则取决于内容质量、域名、外部链接和用户行为，没有任何配置能保证「马上搜到」或「搜到第一名」。

## 第 1 步：填写公开网址

打开 [`src/site.config.mjs`](src/site.config.mjs)，把 `url` 改成你最终要对外使用的网址，**结尾不要加斜杠**：

```js
// 自定义域名 / 独立域名
url: "https://sulv.example.com",

// 或 Cloudflare Pages / Vercel / Netlify 的免费子域名
url: "https://sulv.pages.dev",

// 或 GitHub Pages 项目页（注意包含仓库名）
url: "https://yourname.github.io/sulv-blog/",
```

同时建议上线前替换演示信息：

- `author`、`location`、`email` 等站点信息（邮箱目前是占位的 `hello@example.com`）；
- [`src/content/about.md`](src/content/about.md)、[`src/templates/about.mjs`](src/templates/about.mjs) 中的作者介绍；
- `src/content/posts/` 中的示例文章。

如果站点部署在子目录（例如 GitHub Pages 项目页），还要把同一个路径填到 `basePath`，这样错误地址下的 404 页才能加载样式：

```js
url: "https://yourname.github.io/sulv-blog/",
basePath: "/sulv-blog/",
```

然后重新构建：

```bash
npm run build
```

`url` 填好后，构建日志会显示「已生成 sitemap.xml 与 RSS」，`dist/` 中会多出：

```text
dist/
├── robots.txt
├── sitemap.xml
├── feed.xml
└── ...（页面和 assets）
```

每个页面的 `<head>` 也会自动包含 `canonical`、`og:url`、对应的 JSON-LD 结构化数据，以及指向 RSS 的 `<link rel="alternate">`。`404.html` 会带上 `noindex, follow`，不会被当作正常页面收录。

> `url` 留空时，站点仍然可以完整构建和本地预览，但不会生成 `sitemap.xml`、`feed.xml`，也不会有 canonical 标签。

## 第 2 步：部署到公开地址

任选一种方式即可，`dist/` 本身就是一个完整站点。

### 方案 A：Cloudflare Pages（无需先准备 Git 仓库）

适合想用免费子域名或自定义域名的静态站点。

1. 登录 [Cloudflare Pages](https://pages.cloudflare.com/)；
2. 创建项目，选择直接上传（Direct Upload）并上传 `dist/` 文件夹，或连接 Git 仓库；
3. 连接 Git 仓库时，构建命令填 `npm run build`，输出目录填 `dist`，Node.js 版本选择 18 或更高；
4. 部署成功后会得到 `https://<项目名>.pages.dev` 地址；可以在项目的 Custom domains 中绑定自己的域名；
5. 把最终地址写回 `site.config.mjs` 的 `url`，再次构建并部署，让 canonical 与 sitemap 使用最终域名。

### 方案 B：GitHub Pages

适合代码已经在 GitHub 上的情况。

1. 把整个项目推送到 GitHub 仓库（`dist/` 已包含在仓库中，可直接使用）；
2. 在仓库 Settings → Pages 中选择部署来源，用 GitHub Actions 或部署 `gh-pages` 分支的方式发布 `dist/`；
3. 项目页地址通常是 `https://<用户名>.github.io/<仓库名>/`，请把这个完整地址填入 `url`，并把 `basePath` 设为 `/<仓库名>/`；
4. 使用自定义域名时，地址改为自定义域名，`basePath` 可以留空。

GitHub Pages 项目页的 `robots.txt` 位于子路径下，部分搜索引擎只会读取域名根目录的 `robots.txt`。遇到这种情况，直接把 sitemap 提交到站长平台即可；长期运营建议使用自定义域名。

### 方案 C：Vercel / Netlify / 任意静态托管

导入 Git 仓库或上传 `dist/`，框架选择 Other / 静态站点，构建命令 `npm run build`，输出目录 `dist`。它们同样会提供 HTTPS 地址，并支持绑定自定义域名。

### 部署后自检

部署完成后依次打开以下地址（把 `<你的网址>` 换成实际地址）：

```text
<你的网址>/
<你的网址>/about.html
<你的网址>/posts/paper-days.html
<你的网址>/robots.txt
<你的网址>/sitemap.xml
<你的网址>/feed.xml
```

`view-source:<你的网址>/` 的 `<head>` 中应能看到 `canonical` 和 `og:url`，其中域名必须与最终访问地址一致。如果 `sitemap.xml` 返回 404，通常是因为还没有填写 `url` 或部署的不是最新的 `dist/`。

## 第 3 步：提交给搜索引擎

### Google

1. 打开 [Google Search Console](https://search.google.com/search-console) 添加资源；
2. 推荐使用「网域」资源，通过 DNS 添加一条 TXT 记录验证，能同时覆盖 `www` 与子域名；
3. 也可以在「网址前缀」资源中使用 HTML 标记验证：复制 `content` 值填入 `site.config.mjs` 的 `verification.google`，重新构建并部署；
4. 在「站点地图」中提交：`<你的网址>/sitemap.xml`；
5. 用「网址检查」分别请求为首页和几篇文章建立索引；
6. 之后在「网页」报告中观察「已编入索引」的数量。

### Bing

1. 打开 [Bing Webmaster Tools](https://www.bing.com/webmasters) 添加站点；
2. 可以直接从 Google Search Console 导入，或使用 HTML 标记验证：把验证码填入 `verification.bing`，重新部署；
3. 提交同一个 sitemap 地址；
4. Bing 的索引通常会较快，可以顺便检查是否有抓取错误。

### 百度

1. 打开 [百度搜索资源平台](https://ziyuan.baidu.com/) 添加站点；
2. 按提示完成 HTML 标记或文件验证。使用 HTML 标记时，把验证码填入 `verification.baidu` 后重新构建、部署；
3. 在「普通收录 → sitemap」中提交 `<你的网址>/sitemap.xml`，或使用 API 推送（需要额外开发，不是必需）；
4. 百度对站点稳定性、访问速度和备案情况较敏感。若服务器在境外且面向中国大陆访问者，收录和访问速度可能不如境内已备案站点，这是正常现象。

### 其他

- RSS 地址 `<你的网址>/feed.xml` 可供阅读器订阅；它不能替代 sitemap 提交；
- 如果希望更快通知 Bing 等支持 IndexNow 的引擎，可以在每次部署后调用 IndexNow API；这是可选的进阶功能，不是收录的前提；
- 新文章发布后：重新构建、部署，再在站长平台对重要文章请求一次索引即可，不需要反复提交整个站点。

## 上线清单

- [ ] 替换示例作者、文章、关于页与占位邮箱
- [ ] 在 `src/site.config.mjs` 中填写最终 `url`（子目录部署再填写 `basePath`）
- [ ] 运行 `npm run build`，确认日志提示已生成 `sitemap.xml` 与 RSS
- [ ] 把最新 `dist/` 部署到公开 HTTPS 地址
- [ ] 打开首页、文章页、关于页、`robots.txt`、`sitemap.xml`、`feed.xml` 检查
- [ ] 在 Google、Bing、百度站长平台完成验证并提交 sitemap
- [ ] 等待几天到几周，观察收录情况，而不是反复重复提交

## 常见问题

**为什么 `npm run build` 没有生成 `sitemap.xml`？**

检查 `src/site.config.mjs` 的 `url` 是否还是空字符串，或是否缺少 `https://`。填写后重新构建即可；如果 url 格式不对，构建会直接报出错误。

**能否直接双击 `dist/index.html` 来让搜索引擎收录？**

不能。搜索引擎只能抓取公网 HTTP/HTTPS 地址。直接打开本地文件已经过验证，适合预览，但不具备上线和收录条件。

**为什么已经部署了，还是搜不到？**

先确认：站点没有 `noindex`、`robots.txt` 允许抓取、sitemap 已提交成功、域名可正常访问且没有全站跳转或验证拦截。然后耐心等待；也可以先搜索 `site:<你的域名>` 查看当前收录数量。新站没有立即排名保证。
