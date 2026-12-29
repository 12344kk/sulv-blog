(() => {
  "use strict";

  const header = document.querySelector("[data-site-header]");
  const navToggle = document.querySelector("[data-nav-toggle]");
  const navLabel = document.querySelector("[data-nav-label]");
  const readingBar = document.querySelector("[data-reading-bar]");
  const readingEnd = document.querySelector("[data-reading-end]");

  /* ---------- 移动端导航 ---------- */
  function setNav(open) {
    if (!header || !navToggle) return;
    header.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
    if (navLabel) navLabel.textContent = open ? "关闭" : "菜单";
  }

  if (header && navToggle) {
    navToggle.addEventListener("click", () => {
      setNav(!header.classList.contains("is-open"));
    });

    header.querySelectorAll(".site-nav a").forEach((link) => {
      link.addEventListener("click", () => setNav(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && header.classList.contains("is-open")) {
        setNav(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (header.classList.contains("is-open") && !header.contains(event.target)) {
        setNav(false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) setNav(false);
    });
  }

  /* ---------- 顶栏状态与阅读进度 ---------- */
  function updateScrollState() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);

    if (readingBar && readingEnd) {
      const endPosition = readingEnd.getBoundingClientRect().bottom + window.scrollY;
      const distance = Math.max(1, endPosition - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / distance));
      readingBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  }

  let scrollFrameRequested = false;
  function requestScrollUpdate() {
    if (scrollFrameRequested) return;
    scrollFrameRequested = true;
    window.requestAnimationFrame(() => {
      updateScrollState();
      scrollFrameRequested = false;
    });
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);
  updateScrollState();

  /* ---------- 滚动显现 ---------- */
  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries, instance) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          instance.unobserve(entry.target);
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -6% 0px" },
    );

    revealItems.forEach((item) => observer.observe(item));
  }

  /* ---------- 代码块复制 ---------- */
  function fallbackCopy(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }

    textarea.remove();
    return copied;
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // 部分浏览器在 file:// 或未授权时会拒绝，继续尝试旧方案
      }
    }
    return fallbackCopy(text);
  }

  document.querySelectorAll(".prose pre").forEach((pre) => {
    const code = pre.querySelector("code");
    if (!code) return;

    pre.tabIndex = 0;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-copy";
    button.textContent = "复制";
    button.setAttribute("aria-label", "复制这段代码");

    let resetTimer;
    button.addEventListener("click", async () => {
      const succeeded = await copyText(code.innerText.replace(/\n$/, ""));
      window.clearTimeout(resetTimer);
      button.textContent = succeeded ? "已复制" : "复制失败";
      resetTimer = window.setTimeout(() => {
        button.textContent = "复制";
      }, 1800);
    });

    pre.appendChild(button);
  });
})();
