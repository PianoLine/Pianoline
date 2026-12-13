window.portfolioSkinNames = Object.freeze({ celadon: "守望人", brocade: "白色人偶", dream: "梦庭人偶" });

// Existing works have dedicated pages. Editor-created works share one static entry.
window.portfolioProjectPath = function (project, preview = false) {
  const id = encodeURIComponent(project.id);
  if (project.sharedPage) return "projects/detail.html?id=" + id + (preview ? "&preview=1" : "");
  return "projects/" + id + ".html" + (preview ? "?preview=1" : "");
};

window.portfolioProjectSectionTypes = Object.freeze({
  purpose: {title:"项目概述", description:"概述说明", item:"概述卡片"},
  flow: {title:"玩法流程", description:"流程说明", item:"流程步骤"},
  prototype: {title:"原型内容", description:"板块说明", item:"原型卡片"},
  roles: {title:"职责分工", item:"职责卡片"}
});

function normalizeScreenshots(value) {
  return Array.isArray(value) ? value.filter(image => image && typeof image === "object") : [];
}

window.portfolioProjectScreenshots = function (project) {
  return project.sections.flatMap(section => section.type === "purpose" ? section.screenshots :
    section.type === "flow" || section.type === "prototype" ? section.items.flatMap(item => item.screenshots) : []);
};

function normalizeProjectSections(project) {
  const types = window.portfolioProjectSectionTypes;
  let sections = project.sections;
  if (!Array.isArray(sections)) {
    const roles = Array.isArray(project.roles) ? project.roles : [];
    const showRoles = project.multiplayer ?? /团队|多人/.test(project.teamSize);
    sections = [
      {type:"purpose", text:project.purpose?.text, items:project.purpose?.cards},
      {type:"flow", text:project.flow?.text, items:project.flow?.items},
      {type:"prototype", text:project.prototypeText ?? project.contribution?.text,
        items:project.prototypeCards ?? [...(project.contribution?.cards || []), ...(project.reflection?.cards || [])]}
    ];
    if (showRoles || roles.length) sections.push({type:"roles", items:roles, visible:showRoles});
  }
  sections = sections.filter(section => section && Object.hasOwn(types,section.type)).map(section => ({
    type:section.type,
    title:typeof section.title === "string" ? section.title : types[section.type].title,
    text:typeof section.text === "string" ? section.text : "",
    items:(Array.isArray(section.items) ? section.items : []).filter(item => item && typeof item === "object").map(item =>
      section.type === "flow" || section.type === "prototype" ? {...item,screenshots:normalizeScreenshots(item.screenshots)} : item),
    ...(section.type === "purpose" ? {screenshots:normalizeScreenshots(section.screenshots),screenshotNote:section.screenshotNote ?? ""} : {}),
    ...(section.type === "roles" ? {visible:section.visible !== false} : {})
  }));
  const oldGallery = normalizeScreenshots(project.gallery);
  const oldNote = typeof project.galleryText === "string" ? project.galleryText : "";
  if (oldGallery.length || oldNote) {
    let overview = sections.find(section => section.type === "purpose");
    if (!overview) {
      overview = {type:"purpose",title:types.purpose.title,text:"",items:[],screenshots:[],screenshotNote:""};
      sections.unshift(overview);
    }
    overview.screenshots.push(...oldGallery);
    if (!overview.screenshotNote) overview.screenshotNote = oldNote;
  }
  return sections;
}

const duplicateScreenshots = new Map([
  ["screenshot-1e47be77d11be0cd849def00ee1ca51fb058dc53e0b549e603132b64af3e5966.png", "夜林_仅调色.png"],
  ["screenshot-2b465f5c76b89c4534628a0a4aab58a5b63876c235c1c233381cab6f184d39bf.png", "花海_仅调色.png"]
]);
const retiredCardImages = new Set(["forging-simulator.webp", "greedy-ghost.webp", "infinite-elevator.webp", "mind-museum.webp", "scroll-of-phantom-city.webp", "so-we-set-off.webp", "yellow-river-cleaner.webp"]);

const projectImageFolder = "assets/media/projects/images/";
const webImages = {
  "image3.png": {
    "view": "view-cf9803bd84a913490993.webp"
  },
  "cover-2b465f5c76b89c4534628a0a4aab58a5b63876c235c1c233381cab6f184d39bf.png": {
    "view": "view-2b465f5c76b89c453462.webp",
    "card": "card-2b465f5c76b89c453462.webp"
  },
  "花海_仅调色.png": {
    "view": "view-2b465f5c76b89c453462.webp"
  },
  "夜林_仅调色.png": {
    "view": "view-1e47be77d11be0cd849d.webp"
  },
  "screenshot-cf9803bd84a91349099339765a412f819b502f4c79e5780818f69c277f49b724.png": {
    "view": "view-cf9803bd84a913490993.webp"
  },
  "screenshot-6c290ed635510befe023d55c97d5c245a7f24c5b8c5ce2c5ffcf1c4f87fd813a.png": {
    "view": "view-6c290ed635510befe023.webp"
  },
  "screenshot-c3bb1ed4c61cfd62c17e645c88ccf088567ddbfe6a8c812b1443a006e539405b.png": {
    "view": "view-c3bb1ed4c61cfd62c17e.webp"
  },
  "image5.png": {
    "view": "view-7e64a7c7907557eba01d.webp",
    "card": "card-7e64a7c7907557eba01d.webp"
  },
  "image4.png": {
    "view": "view-4760fe7f6cc19c3dc720.webp"
  },
  "image6.jpeg": {
    "view": "view-769f95d129b1c0955790.webp",
    "card": "card-769f95d129b1c0955790.webp"
  },
  "image7.png": {
    "view": "view-f94e8dae48a2a389c3a4.webp"
  },
  "image8.jpeg": {
    "view": "view-9870dd56e500277d2c25.webp",
    "card": "card-9870dd56e500277d2c25.webp"
  },
  "image9.png": {
    "view": "view-e9af12bccceacbebcc13.webp",
    "card": "card-e9af12bccceacbebcc13.webp"
  },
  "image10.png": {
    "view": "view-36cd020af4772013501e.webp"
  },
  "image12.png": {
    "view": "view-2d11622cf8ba165fe284.webp",
    "card": "card-2d11622cf8ba165fe284.webp"
  },
  "image11.png": {
    "view": "view-980082a1a74441ad835c.webp"
  },
  "image13.png": {
    "view": "view-0baa9ad1771a02657012.webp"
  },
  "image14.png": {
    "view": "view-1ba480a2c2188a449b69.webp"
  },
  "image15.jpeg": {
    "view": "view-b2f01994770cd88a0f07.webp",
    "card": "card-b2f01994770cd88a0f07.webp"
  },
  "image16.jpeg": {
    "view": "view-b72c683a2acfa2cb12f6.webp"
  },
  "image17.jpeg": {
    "view": "view-62cac391b7d6046543b4.webp"
  }
};

window.portfolioImageSource = function (source, kind = "view") {
  if (typeof source !== "string" || !source.startsWith(projectImageFolder)) return source;
  const name = source.slice(projectImageFolder.length).split(/[?#]/, 1)[0];
  let decoded = name;
  try { decoded = decodeURIComponent(name); } catch { /* A literal percent sign can be part of a filename. */ }
  if (!Object.hasOwn(webImages, decoded)) return source;
  const versions = webImages[decoded];
  const file = versions[kind] || versions.view;
  return file ? projectImageFolder + "web/" + file : source;
};

function currentMediaPath(src) {
  if (typeof src !== "string") return src;
  const match = /^assets\/media\/([^/]+)\/([^?#]+)(.*)$/.exec(src);
  if (!match) return src;
  const [, directory, name, suffix] = match;
  switch (directory) {
    case "portfolio-docx":
    case "card-covers":
    case "screenshots":
      return "assets/media/projects/images/" + (directory === "screenshots" ? duplicateScreenshots.get(name) || name : name) + suffix;
    case "videos":
      return "assets/media/projects/videos/" + name + suffix;
    case "music":
      return "assets/media/home/music/" + (name.includes("/") ? name : "守望人/" + name) + suffix;
    default:
      return src;
  }
}

function moveMediaFields(value, fields) {
  if (!value) return;
  for (const field of fields) {
    if (typeof value[field] === "string") value[field] = currentMediaPath(value[field]);
  }
}

window.normalizePortfolio = function (value) {
  const data = JSON.parse(JSON.stringify(value));
  data.theme ??= {};
  data.theme.homeMaxWidth ??= Math.max(1760, Number(data.theme.maxWidth) || 0);
  data.posts = Array.isArray(data.posts) ? data.posts : [];
  data.playlist = Array.isArray(data.playlist) ? data.playlist.filter(track => typeof track?.src === "string") : [];
  data.brocadePlaylist = Array.isArray(data.brocadePlaylist) ? data.brocadePlaylist.filter(track => typeof track?.src === "string") : [];
  data.dreamPlaylist = Array.isArray(data.dreamPlaylist) ? data.dreamPlaylist.filter(track => typeof track?.src === "string") : [];
  moveMediaFields(data.profile, ["heroImage"]);
  moveMediaFields(data.contact, ["resumeUrl"]);
  for (const track of [...data.playlist, ...data.brocadePlaylist, ...data.dreamPlaylist]) moveMediaFields(track, ["src"]);
  for (const post of data.posts) {
    post.blocks = Array.isArray(post.blocks) ? post.blocks : [];
    post.visible = post.visible !== false;
    for (const block of post.blocks) moveMediaFields(block, ["src"]);
  }
  for (const project of data.projects || []) {
    // Earlier saves included completion as a slash-separated category tag.
    project.category = String(project.category || "").split(/\s*[/／|｜]\s*/)
      .map(tag => tag.trim())
      .filter(tag => tag && !/^(?:已完成|未完成|已完结|开发中|进行中|待完成|已完成项目|未完成项目|completed?|unfinished|in progress|wip)$/i.test(tag))
      .join(" / ");
    const oldTeam = (project.meta || []).find(item => /人数|制作人数/.test(item.label));
    project.teamSize = project.teamSize ?? oldTeam?.value ?? "待填写";
    project.sections = normalizeProjectSections(project);
    // Once migrated, the ordered array is the source of truth, including an empty array.
    for (const name of ["purpose","flow","prototypeCards","prototypeText","roles","gallery","galleryText"]) {
      delete project[name];
    }
    if (project.cover) {
      const cover = project.cover;
      const oldCard = typeof cover.cardSrc === "string" && cover.cardSrc.match(/^assets\/media\/card-covers\/([^?#]+)/);
      if (!cover.src && cover.cardSrc && (!oldCard || !retiredCardImages.has(oldCard[1]))) {
        cover.src = cover.cardSrc;
        if (cover.editorCardFile) cover.editorCoverFile = cover.editorCardFile;
      }
      delete cover.cardSrc;
      delete cover.editorCardFile;
      moveMediaFields(cover, ["src"]);
    }
    for (const image of window.portfolioProjectScreenshots(project)) moveMediaFields(image, ["src"]);
    for (const resource of project.resources || []) moveMediaFields(resource, ["url"]);
    project.video = project.video || {url:"", file:"", originalUrl:"", label:"演示视频", note:""};
    moveMediaFields(project.video, ["url", "file", "originalUrl"]);
    project.meta = project.meta || [];
  }
  return data;
};

