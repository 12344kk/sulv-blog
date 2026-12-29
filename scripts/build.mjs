#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

import site from "../src/site.config.mjs";
import { renderHome } from "../src/templates/home.mjs";
import { renderPost } from "../src/templates/post.mjs";
import { renderAbout } from "../src/templates/about.mjs";
import { renderNotFound } from "../src/templates/not-found.mjs";
import { formatDateCn, formatDateDot } from "../src/templates/helpers.mjs";
import {
  renderFeed,
  renderRobotsTxt,
  renderSitemap,
  siteBaseUrl,
} from "../src/templates/seo.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");
const STAGING = path.join(ROOT, ".dist-staging");
const POSTS_DIR = path.join(SRC, "content", "posts");
const ABOUT_FILE = path.join(SRC, "content", "about.md");
const SITE_ASSETS = path.join(SRC, "assets");

function buildError(file, message) {
  const relative = path.relative(ROOT, file) || file;
  return new Error(`${relative}：${message}`);
}

function splitInlineList(input) {
  const items = [];
  let current = "";
  let quote = null;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quote) {
      current += character;
      if (character === quote && input[index - 1] !== "\\") quote = null;
    } else if (character === '"' || character === "'") {
      quote = character;
      current += character;
    } else if (character === ",") {
      items.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }

  if (current.trim()) items.push(current.trim());
  return items;
}

function parseScalar(rawValue, file, lineNumber) {
  const value = rawValue.trim();
  if (!value) return "";

  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      throw buildError(file, `第 ${lineNumber} 行的双引号字符串格式不正确`);
    }
  }

  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'");
  }

  if (value.startsWith("[") && value.endsWith("]")) {
    return splitInlineList(value.slice(1, -1)).map((item) => parseScalar(item, file, lineNumber));
  }

  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}

/**
 * 一个很小的 front matter 解析器：支持 key: value、引号字符串，
 * 以及 `key: [a, b]` 或多行 `- item` 形式的列表。
 */
function parseDocument(source, file) {
  const normalized = source.replace(/\r\n?/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) {
    throw buildError(file, "缺少 front matter（文件开头需要以 --- 包裹的字段区域）");
  }

  const data = {};
  let listKey = null;
  const lines = match[1].split("\n");

  lines.forEach((line, index) => {
    const lineNumber = index + 2;
    if (!line.trim() || line.trim().startsWith("#")) return;

    const listItem = line.match(/^\s+-\s+(.*)$/);
    if (listItem) {
      if (!listKey || !Array.isArray(data[listKey])) {
        throw buildError(file, `第 ${lineNumber} 行的列表项前缺少对应的字段名`);
      }
      data[listKey].push(parseScalar(listItem[1], file, lineNumber));
      return;
    }

    const pair = line.match(/^([A-Za-z][\w-]*):(?:\s*(.*))?$/);
    if (!pair) {
      throw buildError(file, `第 ${lineNumber} 行无法解析：${line.trim()}`);
    }

    const [, key, rawValue = ""] = pair;
    if (rawValue.trim() === "") {
      data[key] = [];
      listKey = key;
    } else {
      data[key] = parseScalar(rawValue, file, lineNumber);
      listKey = null;
    }
  });

  return { data, body: normalized.slice(match[0].length).trim() };
}

function requireString(data, key, file) {
  const value = data[key];
  if (typeof value !== "string" || !value.trim()) {
    throw buildError(file, `缺少必填字段 ${key}，或该字段不是字符串`);
  }
  return value.trim();
}

function optionalString(data, key, fallback = "", file = ABOUT_FILE) {
  const value = data[key];
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string") {
    throw buildError(file, `字段 ${key} 应为字符串`);
  }
  return value.trim() || fallback;
}

function assertDate(value, file) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw buildError(file, `date 应使用 YYYY-MM-DD 格式，当前为「${value}」`);
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw buildError(file, `date「${value}」不是一个真实存在的日期`);
  }
  return value;
}

function normalizeTags(value, file) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((tag) => typeof tag !== "string" || !tag.trim())) {
    throw buildError(file, "tags 应为字符串列表，例如 tags: [阅读, 随笔]");
  }
  return value.map((tag) => tag.trim());
}

async function assertAssetExists(assetPath, file, field) {
  const normalized = path.posix.normalize(assetPath.replace(/^\/+/, ""));
  const assetsRoot = path.resolve(SRC, "assets");
  const resolved = path.resolve(SRC, normalized);
  if (!normalized.startsWith("assets/") || !resolved.startsWith(`${assetsRoot}${path.sep}`)) {
    throw buildError(file, `${field} 应指向 src/assets/ 下的文件，例如 assets/images/cover.jpg`);
  }
  try {
    await fs.access(resolved);
  } catch {
    throw buildError(file, `${field} 指向的文件不存在：src/${normalized}`);
  }
  return normalized;
}

function renderMarkdown(markdown, { root = "" } = {}) {
  const renderer = new marked.Renderer();
  let headingIndex = 0;

  renderer.heading = function heading(text, level) {
    headingIndex += 1;
    return `<h${level} id="section-${headingIndex}">${text}</h${level}>\n`;
  };

  renderer.tablecell = function tablecell(content, flags) {
    const tag = flags.header ? "th" : "td";
    const scope = flags.header ? ' scope="col"' : "";
    const align = flags.align ? ` align="${flags.align}"` : "";
    return `<${tag}${scope}${align}>${content}</${tag}>\n`;
  };

  const rendered = marked.parse(markdown, {
    gfm: true,
    breaks: false,
    renderer,
  });

  // Markdown 里可以用 /assets/...、/posts/... 这类站内绝对路径；
  // 构建时统一改写为相对路径，这样 dist 既能部署到子目录，也能直接用 file:// 打开。
  const html = String(rendered)
    .replace(
      /\b(src|href)=(["'])\/(?!\/)([^"']*)\2/g,
      (_, attribute, quote, target) =>
        `${attribute}=${quote}${root}${target || "index.html"}${quote}`,
    )
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, "</table></div>");

  const plainText = html
    .replace(/<pre[\s\S]*?<\/pre>/g, " ")
    .replace(/<[^>]+>/g, " ");
  const chineseCharacters = plainText.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) ?? [];
  const latinWords = plainText.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? [];
  const wordCount = chineseCharacters.length + latinWords.length;
  const readingTime = Math.max(1, Math.ceil(chineseCharacters.length / 300 + latinWords.length / 220));

  return { html: html.trim(), wordCount, readingTime };
}

async function readPost(fileName) {
  const file = path.join(POSTS_DIR, fileName);
  const slug = fileName.replace(/\.md$/, "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw buildError(file, "文件名（即文章网址）只能包含小写字母、数字和连字符，例如 my-first-post.md");
  }

  const raw = await fs.readFile(file, "utf8");
  const { data, body } = parseDocument(raw, file);
  if (!body) throw buildError(file, "正文不能为空");

  const title = requireString(data, "title", file);
  const description = requireString(data, "description", file);
  const date = assertDate(requireString(data, "date", file), file);
  const category = optionalString(data, "category", "随笔", file) || "随笔";
  const tags = normalizeTags(data.tags, file);
  const cover = data.cover ? await assertAssetExists(requireString(data, "cover", file), file, "cover") : "";
  const coverAlt = cover
    ? optionalString(data, "coverAlt", `${title} 的配图`, file) || `${title} 的配图`
    : "";
  const { html, wordCount, readingTime } = renderMarkdown(body, { root: "../" });

  return {
    slug,
    title,
    description,
    date,
    dateDot: formatDateDot(date),
    cnDate: formatDateCn(date),
    category,
    tags,
    cover,
    coverAlt,
    url: `posts/${slug}.html`,
    bodyHtml: html,
    wordCount,
    readingTime,
    sourceFile: file,
  };
}

async function readAbout() {
  const raw = await fs.readFile(ABOUT_FILE, "utf8");
  const { data, body } = parseDocument(raw, ABOUT_FILE);
  if (!body) throw buildError(ABOUT_FILE, "正文不能为空");

  const image = await assertAssetExists(requireString(data, "image", ABOUT_FILE), ABOUT_FILE, "image");
  const { html } = renderMarkdown(body, { root: "" });

  return {
    eyebrow: requireString(data, "eyebrow", ABOUT_FILE),
    title: requireString(data, "title", ABOUT_FILE),
    lead: requireString(data, "lead", ABOUT_FILE),
    image,
    imageAlt: optionalString(data, "imageAlt", "关于页配图") || "关于页配图",
    imageCaption: optionalString(data, "imageCaption"),
    bodyHtml: html,
  };
}

async function writeFile(outDir, relativePath, contents) {
  const target = path.join(outDir, relativePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, contents, "utf8");
}

export async function build() {
  const startedAt = performance.now();
  await fs.rm(STAGING, { recursive: true, force: true });
  await fs.mkdir(STAGING, { recursive: true });

  let posts;
  let about;

  try {
    const postFiles = (await fs.readdir(POSTS_DIR)).filter((fileName) => fileName.endsWith(".md"));
    posts = await Promise.all(postFiles.map(readPost));
    posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
    about = await readAbout();

    const slugs = new Set();
    for (const post of posts) {
      if (slugs.has(post.slug)) throw buildError(post.sourceFile, "文章网址重复");
      slugs.add(post.slug);
    }

    await fs.cp(SITE_ASSETS, path.join(STAGING, "assets"), { recursive: true });

    await writeFile(
      STAGING,
      "index.html",
      renderHome({
        posts,
        latest: posts.length ? { date: posts[0].date, cnDate: posts[0].cnDate } : null,
      }),
    );
    await writeFile(STAGING, "about.html", renderAbout({ about }));
    await writeFile(STAGING, "404.html", renderNotFound());

    await Promise.all(
      posts.map((post, index) =>
        writeFile(
          STAGING,
          `posts/${post.slug}.html`,
          renderPost({
            post,
            newer: index > 0 ? posts[index - 1] : null,
            older: index < posts.length - 1 ? posts[index + 1] : null,
          }),
        ),
      ),
    );

    const baseUrl = siteBaseUrl();
    await writeFile(STAGING, "robots.txt", renderRobotsTxt());
    if (baseUrl) {
      await writeFile(STAGING, "sitemap.xml", renderSitemap(posts));
      await writeFile(STAGING, "feed.xml", renderFeed(posts));
    }

    // 先写入暂存目录，全部成功后再替换 dist/：
    // 开发时改错 front matter 不会把上一份可预览的构建产物清空。
    await fs.rm(DIST, { recursive: true, force: true });
    await fs.rename(STAGING, DIST);
  } catch (error) {
    await fs.rm(STAGING, { recursive: true, force: true }).catch(() => {});
    throw error;
  }

  const seconds = ((performance.now() - startedAt) / 1000).toFixed(2);
  const hasDiscoveryFeed = Boolean(siteBaseUrl());
  console.log(
    `✓ 已生成 ${2 + posts.length + 1} 个页面（${posts.length} 篇文章）→ dist/  ·  ${seconds}s  ·  ${site.name}${hasDiscoveryFeed ? "  ·  已生成 sitemap.xml 与 RSS" : ""}`,
  );
  if (!hasDiscoveryFeed) {
    console.log("  提示：site.config.mjs 的 url 尚未设置，暂无 sitemap.xml 与 RSS；正式上线前请填写公开网址。");
  }

  return { posts, about };
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  build().catch((error) => {
    console.error(`\n✗ 构建失败\n${error.message}\n`);
    process.exitCode = 1;
  });
}
