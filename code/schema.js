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

window.normalizePortfolio = function (value) {
  const data = JSON.parse(JSON.stringify(value));
  data.theme ??= {};
  data.theme.homeMaxWidth ??= Math.max(1760, Number(data.theme.maxWidth) || 0);
  data.posts = Array.isArray(data.posts) ? data.posts : [];
  data.playlist = Array.isArray(data.playlist) ? data.playlist.filter(track => typeof track?.src === "string") : [];
  data.brocadePlaylist = Array.isArray(data.brocadePlaylist) ? data.brocadePlaylist.filter(track => typeof track?.src === "string") : [];
  data.dreamPlaylist = Array.isArray(data.dreamPlaylist) ? data.dreamPlaylist.filter(track => typeof track?.src === "string") : [];
  for (const post of data.posts) { post.blocks = Array.isArray(post.blocks) ? post.blocks : []; post.visible = post.visible !== false; }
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
    project.video = project.video || {url:"", file:"", originalUrl:"", label:"演示视频", note:""};
    project.meta = project.meta || [];
  }
  return data;
};

