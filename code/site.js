(function () {
  const DRAFT_KEY = "portfolio-editor-draft-v2";
  const root = document.getElementById("site-root");
  let pageType = document.body.dataset.page || "home";
  const previewQuery = new URLSearchParams(window.location.search).get("preview") === "1" ? "?preview=1" : "";

  if (!root || !window.PORTFOLIO_CONTENT) return;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function getContent() {
    const useDraft = new URLSearchParams(window.location.search).get("preview") === "1";
    if (!useDraft) return window.PORTFOLIO_CONTENT;
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      return saved ? JSON.parse(saved) : window.PORTFOLIO_CONTENT;
    } catch (error) {
      return window.PORTFOLIO_CONTENT;
    }
  }

  const content = window.normalizePortfolio(getContent());

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function safeNumber(value, fallback, min, max) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  }

  function pathForCurrentPage(path) {
    if (!path) return "";
    if (/^(https?:|data:|blob:)/i.test(path)) return path;
    const cleaned = String(path).replace(/^\.\//, "");
    return pageType === "project" ? `../${cleaned}` : cleaned;
  }

  function linkAttributes(url) {
    if (!url) return "";
    const href = pathForCurrentPage(url);
    const external = /^https?:/i.test(href);
    return `href="${escapeHtml(href)}"${external ? " target=\"_blank\" rel=\"noreferrer\"" : ""}`;
  }

  function applyTheme() {
    const theme = content.theme || {};
    const style = document.documentElement.style;
    style.setProperty("--accent", theme.accent || "#a64a32");
    style.setProperty("--accent-light", theme.accentLight || "#f18b67");
    style.setProperty("--teal", theme.teal || "#365e5c");
    style.setProperty("--max", `${safeNumber(theme.maxWidth, 1760, 860, 2300)}px`);
    style.setProperty("--home-max", `${safeNumber(theme.homeMaxWidth, 1760, 860, 2300)}px`);
    style.setProperty("--section-space", `${safeNumber(theme.sectionSpace, 106, 48, 180)}px`);
    style.setProperty("--project-columns", `repeat(${safeNumber(theme.cardColumns, 2, 1, 3)}, minmax(0, 1fr))`);
    document.body.dataset.cardStyle = theme.cardStyle || "immersive";
  }

  function imageMarkup(media, fallbackLabel, fallbackNote, className = "") {
    if (media?.src) {
      return `<div class="media-placeholder image-populated ${className}"><img src="${escapeHtml(pathForCurrentPage(media.src))}" alt="${escapeHtml(media.alt || fallbackLabel)}"></div>`;
    }
    return `<div class="media-placeholder ${className}"><div class="slot-copy"><b>${escapeHtml(fallbackLabel)}</b><span>${escapeHtml(fallbackNote)}</span></div></div>`;
  }

  function videoMarkup(video) {
    const url = video?.url || "";
    const local = video?.file || (/\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(url) ? url : "");
    const original = video?.originalUrl || (local !== url ? url : "");
    if (!local && !original) return "";
    let youtubeId = "";
    try { const u = new URL(original); const h = u.hostname.toLowerCase(); if (h === "youtu.be") youtubeId = u.pathname.slice(1).split("/")[0]; else if (h === "youtube.com" || h.endsWith(".youtube.com")) youtubeId = u.searchParams.get("v") || u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] || ""; } catch (_) {}
    const title = escapeHtml(video.label || "演示视频");
    const player = local ? `<video controls preload="metadata" playsinline aria-label="${title}"><source src="${escapeHtml(pathForCurrentPage(local))}">您的浏览器不支持视频播放。</video>` : /^[A-Za-z0-9_-]{11}$/.test(youtubeId) ? `<iframe src="https://www.youtube-nocookie.com/embed/${youtubeId}" title="${title}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>` : "";
    return `<div class="project-video"><div class="project-video-heading"><div><span class="section-label">PROJECT VIDEO</span><h3>${title}</h3>${video.note ? `<p>${escapeHtml(video.note)}</p>` : ""}</div>${original ? `<a class="project-video-original" ${linkAttributes(original)}>打开原视频 ↗</a>` : ""}</div>${player ? `<div class="project-video-player">${player}</div>` : ""}</div>`;
  }

  const siteRoot = new URL(pageType === "project" ? "../" : "./", location.href);
  let pageUrl = new URL(location.href);
  function renderHeader() {
    const prefix = escapeHtml(siteRoot.href);
    return `<header class="topbar"><div class="container topbar-inner"><a class="brand" href="${prefix}index.html${previewQuery}#top" aria-label="回到首页"><span>PIANOLILNE</span></a><div class="site-music"></div><nav class="nav" aria-label="页面导航"><a href="${prefix}index.html${previewQuery}#about">简介</a><a href="${prefix}index.html${previewQuery}#projects">项目</a><a href="${prefix}index.html${previewQuery}#updates">动态</a><a href="${prefix}index.html${previewQuery}#contact">联系</a></nav></div></header>`;
  }

  function renderFooter(prefix = "") {
    const name = escapeHtml(content.profile?.name || "作品集");
    const year = escapeHtml(content.meta?.year || "2026");
    return `<footer class="footer"><div class="container footer-inner"><span>© ${year} · ${name}</span><span>游戏设计 · VR 交互 · 技术原型</span></div></footer>`;
  }

  function projectCard(project) {
    const cardImage = project.cover?.cardSrc || project.cover?.src;
    const image = cardImage ? `<img class="project-card-image" loading="lazy" src="${escapeHtml(pathForCurrentPage(cardImage))}" alt="">` : "";
    return `<a class="project-card reveal" href="${escapeHtml(window.portfolioProjectPath(project, Boolean(previewQuery)))}"><div class="project-folio"><span class="project-number">${escapeHtml(project.number)}</span><span>${escapeHtml(project.category || "")}</span></div>${image}<div class="project-card-copy"><h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.short)}</p><span class="project-link">查看项目详情 <span>↗</span></span></div></a>`;
  }

  function contactItem(label, url, text) {
    if (!url) return "";
    return `<a class="contact-item" ${linkAttributes(url)}><span class="contact-kind">${escapeHtml(label)}</span><span class="contact-value">${escapeHtml(text)}</span><span class="contact-arrow" aria-hidden="true">↗</span></a>`;
  }

  function visiblePosts() { return (content.posts || []).filter(p => p.visible !== false && p.title).slice().sort((a,b) => (b.date || "").localeCompare(a.date || "")); }
  function postHref(post) { return `posts.html?id=${encodeURIComponent(post.id)}${previewQuery ? "&preview=1" : ""}`; }
  function postSummary(post) { return (post.blocks || []).filter(b => b.type === "text").map(b => b.text || "").join(" ").slice(0, 120); }
  function postCard(post) {
    const image = (post.blocks || []).find(b => b.type === "image" && b.src);
    return `<a class="post-card" href="${postHref(post)}">${image ? `<img src="${escapeHtml(pathForCurrentPage(image.src))}" alt="${escapeHtml(image.caption || post.title)}">` : ""}<div class="post-card-copy"><time>${escapeHtml(post.date || "")}</time><h3>${escapeHtml(post.title)}</h3><p>${escapeHtml(postSummary(post))}</p><span>阅读全文 ↗</span></div></a>`;
  }
  function renderPosts() {
    const posts = visiblePosts(), id = pageUrl.searchParams.get("id"), post = posts.find(p => p.id === id);
    if (id) {
      const body = post ? `<article class="post-detail"><time>${escapeHtml(post.date || "")}</time><h1>${escapeHtml(post.title)}</h1>${(post.blocks || []).map(b => b.type === "image" && b.src ? `<figure><img src="${escapeHtml(pathForCurrentPage(b.src))}" alt="${escapeHtml(b.caption || "文章图片")}">${b.caption ? `<figcaption>${escapeHtml(b.caption)}</figcaption>` : ""}</figure>` : b.type === "text" ? `<p>${escapeHtml(b.text || "")}</p>` : "").join("")}</article>` : `<h1>没有找到这篇动态</h1>`;
      root.innerHTML = `<main class="container post-page"><a class="back-link" href="index.html${previewQuery}#top">← 返回首页</a>${body}</main>${renderFooter("")}`;
      if (post) document.title = `${post.title}｜${content.profile?.name || "作品集"}`;
    } else root.innerHTML = `<main class="container post-page"><a class="back-link" href="index.html${previewQuery}#top">← 返回首页</a><header class="journal-head"><span class="micro-label">动态 / 开发日志</span><h1>全部动态</h1></header><div class="post-grid">${posts.map(postCard).join("") || "<p>暂时还没有发布动态。</p>"}</div></main>${renderFooter("")}`;
  }
  function renderHome(returning) {
    const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    const workingScene = local && pageUrl.searchParams.get("scene") === "prototype";
    const scenePath = workingScene ? "prototype/index.html" : "code/scene.html";
    // Reload the local work-in-progress entry on each visit so it supplies current asset versions.
    const sceneVersion = workingScene ? Date.now().toString(36) : "text-brand";
    const navigationType = performance.getEntriesByType("navigation")[0]?.type;
    // Portfolio links back to the home page target one of its sections.
    const resumeTable = returning || navigationType === "back_forward" ||
      (navigationType !== "reload" && ["#top", "#about", "#projects", "#updates", "#contact"].includes(pageUrl.hash));
    const profile = content.profile || {};
    const home = content.home || {};
    const contact = content.contact || {};
    const projects = content.projects || [];
    const facts = (profile.facts || []).filter(item => item?.label || item?.value);
    const tags = (profile.tags || []).filter(Boolean);
    const hasProfileText = Boolean(profile.profileTitle || profile.profileCopy || tags.length);
    const profilePanel = hasProfileText ? `<article class="panel reveal">${profile.profileTitle ? `<h3 class="profile-heading">${escapeHtml(profile.profileTitle)}</h3>` : ""}${profile.profileCopy ? `<p>${escapeHtml(profile.profileCopy)}</p>` : ""}${tags.length ? `<div class="profile-tags">${tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>` : ""}</article>` : "";
    const factsPanel = facts.length ? `<aside class="panel dark reveal"><div class="facts">${facts.map(fact => `<div class="fact"><b>${escapeHtml(fact.label)}</b><span>${escapeHtml(fact.value)}</span></div>`).join("")}</div></aside>` : "";
    const aboutSection = profilePanel || factsPanel ? `<section class="section tight" id="about"><div class="container"><div class="section-head reveal"><div><h2 class="section-title">个人简介</h2></div>${home.aboutIntro ? `<p class="section-intro">${escapeHtml(home.aboutIntro)}</p>` : ""}</div><div class="intro-grid ${factsPanel ? "" : "single"}">${profilePanel}${factsPanel}</div></div></section>` : "";
    const heroVisual = profile.heroImage
      ? `<div class="hero-card hero-image-card"><img src="${escapeHtml(pathForCurrentPage(profile.heroImage))}" alt="${escapeHtml(profile.heroImageAlt || "项目主视觉")}"></div>`
      : `<div class="hero-card"><span class="hero-card-label">作品主视觉</span><div class="hero-card-title">游戏与交互项目</div><div class="hero-card-copy">可在编辑页替换为任意项目截图。</div><span class="placeholder-line"></span><span class="placeholder-line mid"></span><span class="placeholder-line short"></span></div>`;
    const contactRows = [
      contactItem("邮箱", contact.email && `mailto:${contact.email}`, contact.email),
      contactItem("简历 PDF", contact.resumeUrl, "查看简历"),
      contactItem("视频主页", contact.videoUrl, "观看视频"),
      contactItem("代码 / 作品平台", contact.platformUrl, "浏览作品")
    ].filter(Boolean).join("");
    const videoNote = contactRows || `<p class="section-intro">联系方式与简历链接待本人补充。</p>`;

    root.innerHTML = `<main id="top"><section class="interactive-hero" aria-label="互动作品集"><h1 class="interactive-intro">${escapeHtml(profile.name || "")} · ${escapeHtml(profile.headline || "游戏与交互作品集")}</h1><iframe class="interactive-frame" allow="autoplay" title="角色与作品卡牌桌" src="${scenePath}?embed=1&v=${sceneVersion}${resumeTable ? "&resume=1" : ""}${previewQuery ? "&preview=1" : ""}"></iframe></section>${aboutSection}<section class="section" id="projects"><div class="container"><div class="section-head reveal"><div><h2 class="section-title">项目案例</h2></div><p class="section-intro">${escapeHtml(home.projectsIntro || "")}</p></div><div class="project-grid">${projects.map(projectCard).join("")}</div></div></section><section class="section" id="updates"><div class="container"><div class="section-head"><div><h2 class="section-title">动态与开发日志</h2></div><a class="button" href="posts.html${previewQuery}">查看全部 ↗</a></div><div class="post-grid">${visiblePosts().slice(0,3).map(postCard).join("") || "<p class=\"section-intro\">还没有发布动态，敬请期待。</p>"}</div></div></section><section class="section" id="contact"><div class="container"><div class="contact-card reveal"><div><h2>${escapeHtml(contact.heading || "联系方式与简历")}</h2>${contact.intro ? `<p>${escapeHtml(contact.intro)}</p>` : ""}</div><div class="contact-list">${videoNote}</div></div></div></section></main>${renderFooter("")}`;
  }

  let heldHomeControls=[];
  function setHomeRoomLock(active){
    document.documentElement.classList.toggle("room-tearing",active);
    if(active){
      if(heldHomeControls.length) return;
      heldHomeControls=[...document.querySelectorAll(".topbar, #top > section:not(.interactive-hero), #site-root > .footer")].filter(el=>!el.inert);
      heldHomeControls.forEach(el=>{el.inert=true;});
    }else{
      heldHomeControls.forEach(el=>{el.inert=false;});
      heldHomeControls=[];
    }
  }
  window.addEventListener("pagehide",()=>setHomeRoomLock(false));
  window.addEventListener("message", event => {
    const frame = document.querySelector(".interactive-frame");
    if (!frame || event.source !== frame.contentWindow) return;
    // Chromium serializes messages from local files as "null", even when location.origin is "file://".
    const localFile = location.protocol === "file:" && event.origin === "null";
    if (!localFile && event.origin !== location.origin) return;
    if(event.data?.type==="portfolio-room-tear" && typeof event.data.active==="boolean") setHomeRoomLock(event.data.active);
    if (event.data?.type === "portfolio-table-ready") {
      frame.dataset.ready = "true";
      window.dispatchEvent(new Event("portfolio-table-ready"));
      if (navigator.userActivation?.hasBeenActive) frame.contentWindow.postMessage({type:"portfolio-audio-unlock"}, "*");
    }
    if (event.data?.type === "portfolio-table-height" && Number.isFinite(event.data.height)) {
      frame.style.height = Math.min(Math.max(event.data.height, 200), 5000) + "px";
    }
    if (event.data?.type === "portfolio-open-project" && typeof event.data.url === "string") {
      const url = new URL(event.data.url, siteRoot);
      if (routeType(url) === "project" && !openRoute(url)) location.assign(url.href);
    }
    if (event.data?.type === "portfolio-section" && ["about", "projects", "updates"].includes(event.data.section)) {
      const section = new URL(pageUrl);
      section.hash = event.data.section;
      if (openRoute(section)) return;
      location.hash = event.data.section;
      document.getElementById(event.data.section)?.scrollIntoView();
    }
  });

  function unlockTableAudio(event) {
    if (!event.isTrusted) return;
    document.querySelector(".interactive-frame")?.contentWindow?.postMessage({type:"portfolio-audio-unlock"}, "*");
  }
  for (const input of ["pointerdown", "click", "keydown"]) document.addEventListener(input, unlockTableAudio, true);

  function screenshotsMarkup(images, note = "") {
    const figures = (images || []).filter(image => image.src).map(image =>
      `<figure class="gallery-figure">${imageMarkup(image,image.label || "项目截图",image.note || "")}
        ${image.label || image.note ? `<figcaption>${escapeHtml([image.label,image.note].filter(Boolean).join(" "))}</figcaption>` : ""}</figure>`).join("");
    return figures ? `${note ? `<p class="project-screenshot-note">${escapeHtml(note)}</p>` : ""}<div class="gallery">${figures}</div>` : "";
  }

  function cardsMarkup(cards, className) {
    return `<div class="${className}">${(cards || []).map(card => `<article class="${className === "role-grid" ? "role-card" : "text-block"}"><b>${escapeHtml(card.title)}</b><p>${escapeHtml(card.text)}</p>${screenshotsMarkup(card.screenshots)}</article>`).join("")}</div>`;
  }

  function renderResources(resources) {
    if (!resources?.length) return "";
    return `<section class="project-section reveal"><h2>项目链接</h2><div class="resource-list">${resources.map(item => item.url ? `<a class="resource-item" ${linkAttributes(item.url)}><span>${escapeHtml(item.label)}</span><span>打开 ↗</span></a>` : `<div class="resource-item"><span>${escapeHtml(item.label)}</span><span>待添加</span></div>`).join("")}</div></section>`;
  }

  function sectionMarkup(title, text, body) {
    return `<section class="project-section reveal"><h2>${escapeHtml(title || "")}</h2>${text ? `<p>${escapeHtml(text)}</p>` : ""}${body}</section>`;
  }

  function renderProject(project) {
    if (!project) {
      root.innerHTML = `<main class="container"><section class="project-hero"><a class="back-link" href="../index.html${previewQuery}#top">← 返回首页</a><h1>未找到这个项目</h1></section></main>${renderFooter("../")}`;
      return;
    }
    const contentSections = project.sections.map(section => {
      if (section.visible === false) return "";
      const title = section.title.trim() || window.portfolioProjectSectionTypes[section.type].title;
      if (section.type === "flow") {
        const steps = section.items.map((item,index) =>
          `<article class="flow-step"><em>步骤 ${String(index + 1).padStart(2, "0")}</em><b>${escapeHtml(item.title)}</b><span>${escapeHtml(item.text)}</span>${screenshotsMarkup(item.screenshots)}</article>`).join("");
        return sectionMarkup(title,section.text,`<div class="flow">${steps}</div>`);
      }
      return sectionMarkup(title,section.type === "roles" ? "" : section.text,
        cardsMarkup(section.items,section.type === "purpose" ? "text-grid" : "role-grid") + screenshotsMarkup(section.screenshots,section.screenshotNote));
    }).join("");
    const video = videoMarkup(project.video);
    const videoSection = video ? sectionMarkup("视频","",video) : "";

    root.innerHTML = `<main class="container"><section class="project-hero"><a class="back-link" href="../index.html${previewQuery}#top">← 返回首页</a><div class="project-spread"><div class="project-summary"><div class="project-title-row reveal"><div><span class="project-kicker">${escapeHtml(project.number)}　·　制作人数：${escapeHtml(project.teamSize)}</span><h1>${escapeHtml(project.title)}</h1></div></div><p class="project-intro reveal">${escapeHtml(project.intro)}</p></div><div class="meta-grid reveal">${(project.meta || []).filter(item => !/项目状态|人数/.test(item.label)).map(item => `<div class="meta-item"><b>${escapeHtml(item.label)}</b><span>${escapeHtml(item.value)}</span></div>`).join("")}</div><div class="project-hero-media reveal">${imageMarkup(project.cover, "项目封面", "", "tall")}</div></div></section>${contentSections}${videoSection}</main>${renderFooter("../")}`;
  }

  // The full-screen card art lands in the real cover slot, with its original proportions.
  async function landCardCover(project) {
    const media = document.querySelector(".project-hero-media");
    const target = media?.querySelector("img");
    if (!target || !target.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.createElement("div");
    layer.className = "portal-arrival";
    layer.setAttribute("aria-hidden", "true");
    const art = new Image();
    art.alt = "";
    art.src = pathForCurrentPage(project.cover.cardSrc || project.cover.src);
    layer.append(art);
    document.body.append(layer);
    function clear() {
      for (const animation of layer.getAnimations({subtree: true})) animation.cancel();
      layer.remove();
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("resize", clear);
      window.removeEventListener("scroll", clear);
    }
    window.addEventListener("pagehide", clear);
    window.addEventListener("resize", clear);
    window.addEventListener("scroll", clear, {passive: true});
    try {
      // An uncached or unavailable image must never keep the project covered.
      if (!art.naturalWidth) {
        await Promise.race([art.decode(), new Promise(resolve => setTimeout(resolve, 160))]);
      }
      if (!layer.isConnected || !art.naturalWidth) return;
      media.classList.add("cover-landed", "visible");
      const to = target.getBoundingClientRect();
      const view = layer.getBoundingClientRect();
      if (to.bottom <= 0 || to.top >= view.height || !to.width || !to.height) {
        await layer.animate([{opacity: 1}, {opacity: 0}], 180).finished;
        return;
      }
      const fit = Math.min(to.width / art.naturalWidth, to.height / art.naturalHeight);
      const width = art.naturalWidth * fit, height = art.naturalHeight * fit;
      const left = to.left + (to.width - width) / 2, top = to.top + (to.height - height) / 2;
      Object.assign(art.style, {width: width + "px", height: height + "px", left: left + "px", top: top + "px"});
      const dx = (view.width - width) / 2 - left, dy = (view.height - height) / 2 - top;
      const scale = 1.035 * Math.max(view.width / width, view.height / height);
      const timing = {duration: 485, easing: "cubic-bezier(.24,.7,.24,1)", fill: "both"};
      art.animate([{transform: "translate(" + dx + "px," + dy + "px) scale(" + scale + ")"},
        {transform: "none"}], timing);
      const crop = "inset(" + to.top + "px " + (view.width - to.right) + "px " +
        (view.height - to.bottom) + "px " + to.left + "px)";
      await layer.animate([{clipPath: "inset(0px)"}, {clipPath: crop}], timing).finished;
      if (art.src !== target.src) await layer.animate([{opacity: 1}, {opacity: 0}], 100).finished;
    } catch { /* Page changes and failed images fall straight through to the project. */ }
    finally { clear(); }
  }

  applyTheme();
  root.insertAdjacentHTML("beforebegin", renderHeader());
  function renderPage(returning = false) {
    document.title = content.meta?.siteTitle || "游戏设计作品集";
    if (pageType === "posts") {
      renderPosts();
    } else if (pageType === "project") {
      const id = document.body.dataset.projectId || pageUrl.searchParams.get("id");
      const project = (content.projects || []).find(item => item.id === id);
      if (project) document.title = `${project.title}｜${content.profile?.name || "作品集"}`;
      renderProject(project);
      try {
        const entry = sessionStorage.getItem("portfolio-card-entry");
        if (entry === "portal:" + pageUrl.href) {
          sessionStorage.removeItem("portfolio-card-entry");
          landCardCover(project);
        } else if (entry === pageUrl.href) {
          document.body.classList.add("from-table");
          sessionStorage.removeItem("portfolio-card-entry");
        }
      } catch (_) { /* Direct and offline visits also render the project. */ }
    } else {
      renderHome(returning);
    }

    if (window.initSiteEffects) window.initSiteEffects();
  }

  // A card can navigate from an embedded local file, where the Navigation API cannot
  // intercept the load. Route our own links in the document that owns the player.
  const routes = new Map([[siteRoot.pathname, "home"], [new URL("index.html", siteRoot).pathname, "home"],
    [new URL("posts.html", siteRoot).pathname, "posts"], [new URL("projects/detail.html", siteRoot).pathname, "project"]]);
  const projectIds = new Map();
  for (const project of content.projects || []) {
    if (project.sharedPage) continue;
    const path = new URL(window.portfolioProjectPath(project), siteRoot).pathname;
    routes.set(path, "project");
    projectIds.set(path, project.id);
  }

  function routeType(url) {
    if (url.protocol !== siteRoot.protocol || url.host !== siteRoot.host ||
        (url.searchParams.get("preview") === "1") !== Boolean(previewQuery)) return;
    return routes.get(url.pathname);
  }
  function readAddress() {
    const address = new URL(location.href);
    if (address.protocol === "file:" && address.hash.startsWith("#view=")) {
      const path = new URLSearchParams(address.hash.slice(1)).get("view");
      const target = new URL(path, siteRoot);
      if (routeType(target)) return target;
    }
    return address;
  }

  // A local file may change its fragment but cannot put a different file path
  // in its history entry. Resolve project pictures and links against the shown page.
  for (const sheet of document.querySelectorAll('link[rel="stylesheet"]')) sheet.href = sheet.href;
  const pageBase = document.createElement("base");
  document.head.prepend(pageBase);
  function showRoute(url, returning) {
    setHomeRoomLock(false);
    pageUrl = url;
    pageBase.href = url.href;
    pageType = document.body.dataset.page = routeType(url);
    document.body.dataset.projectId = projectIds.get(url.pathname) || "";
    document.querySelector("[data-card-departure]")?.remove();
    document.body.classList.remove("from-table");
    renderPage(returning);
    if (returning) window.dispatchEvent(new CustomEvent("portfolio-home-return", {detail:url.hash}));
  }
  function scrollToRoute(url) {
    const anchor = document.getElementById(url.hash.slice(1));
    if (anchor) anchor.scrollIntoView();
    else window.scrollTo(0, 0);
  }
  let routing = false;
  const initial = readAddress();
  if (routeType(initial)) showRoute(initial, false);
  else {
    // A deleted project can still have a bookmarked static page.
    pageBase.href = initial.href;
    renderPage();
  }
  const resumeSkin = pageType !== "home" || document.body.dataset.tableReturn === "true" ||
    performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  const musicWanted = window.setupSiteMusic({celadon:content.playlist, brocade:content.brocadePlaylist, dream:content.dreamPlaylist}, Boolean(previewQuery), siteRoot, resumeSkin);

  function openRoute(url) {
    const next = routeType(url);
    if (!next || (!musicWanted() && !routing && pageUrl.href === location.href)) return false;
    const address = new URL(url);
    if (location.protocol === "file:" && (url.pathname !== location.pathname || url.search !== location.search)) {
      address.href = location.href;
      address.hash = new URLSearchParams({view:url.href.slice(siteRoot.href.length)}).toString();
    }
    if (address.href !== location.href) history.pushState({portfolioRoute:true}, "", address.href);
    routing = true;
    visit(url);
    scrollToRoute(url);
    return true;
  }
  function visit(url) {
    const samePage = url.pathname === pageUrl.pathname && url.search === pageUrl.search;
    if (samePage) { pageUrl = url; pageBase.href = url.href; return; }
    showRoute(url, routeType(url) === "home" && pageType !== "home");
  }

  window.openPortfolioRoute = openRoute;
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    if (openRoute(new URL(link.href))) event.preventDefault();
  });
  window.addEventListener("popstate", () => {
    const url = readAddress();
    if (routeType(url)) visit(url);
  });
})();
