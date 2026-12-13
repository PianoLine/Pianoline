window.portfolioProjectFiles = (() => {
  const imageTypes = {
    screenshot: {source: "src", handle: "editorScreenshotFile", folder: "screenshots", prefix: "screenshot"},
    cover: {source: "src", handle: "editorCoverFile", folder: "card-covers", prefix: "cover"}
  };
  // Older browser drafts can contain a separately selected thumbnail.
  const legacyCardImage = {source: "cardSrc", handle: "editorCardFile", folder: "card-covers", prefix: "cover"};

  function imageFields(project) {
    const fields = window.portfolioProjectScreenshots(project).map(image => ({image, type: imageTypes.screenshot}));
    if (project.cover) {
      for (const type of [imageTypes.cover, legacyCardImage]) fields.push({image: project.cover, type});
    }
    return fields;
  }

  const imagePath = type => "assets/media/" + type.folder + "/";
  const imageKey = (image, type) => type.folder + ":" + (image[type.handle] || image[type.source]);
  const extensions = new Map([
    ["image/jpeg", "jpg"], ["image/svg+xml", "svg"], ["image/x-icon", "ico"],
    ["image/vnd.microsoft.icon", "ico"], ["image/x-ms-bmp", "bmp"]
  ]);

  const unpersistedFiles = new Map();
  const screenshotKey = id => "screenshot-file:" + id;

  async function editorSetting(mode, operation) {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("portfolio-project-editor", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("settings");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction("settings", mode);
        const request = operation(transaction.objectStore("settings"));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }

  const rememberedFolder = () => editorSetting("readonly", store => store.get("folder"));
  const rememberFolder = folder => editorSetting("readwrite", store =>
    folder ? store.put(folder, "folder") : store.delete("folder"));

  async function rememberImageFile(handle) {
    const id = crypto.randomUUID();
    try {
      await editorSetting("readwrite", store => store.put(handle, screenshotKey(id)));
    } catch {
      unpersistedFiles.set(id, handle);
    }
    return id;
  }

  function forgetImageFile(id) {
    unpersistedFiles.delete(id);
    return editorSetting("readwrite", store => store.delete(screenshotKey(id))).catch(() => {});
  }

  async function existingImagePath(folder, id, type) {
    if (!id) return;
    const handle = unpersistedFiles.get(id) || await editorSetting("readonly", store => store.get(screenshotKey(id))).catch(() => {});
    if (!handle) return;
    const parts = await folder.resolve(handle);
    if (!parts?.length) return;
    try {
      let parent = folder;
      for (const name of parts.slice(0, -1)) parent = await parent.getDirectoryHandle(name);
      await parent.getFileHandle(parts.at(-1));
    } catch (error) {
      if (error.name === "NotFoundError" || error.name === "TypeMismatchError") return;
      throw error;
    }
    return imagePath(type) + parts.map(encodeURIComponent).join("/");
  }

  function clearImageHandles(content) {
    for (const project of content.projects) {
      for (const {image, type} of imageFields(project)) delete image[type.handle];
    }
    return content;
  }

  const exportableContent = draft => clearImageHandles(window.normalizePortfolio(draft));

  async function getProjectFiles(folder) {
    try {
      await folder.getFileHandle("index.html");
      const code = await folder.getDirectoryHandle("code");
      const assets = await folder.getDirectoryHandle("assets");
      return {contentFile: await code.getFileHandle("site-content.js"), media: await assets.getDirectoryHandle("media")};
    } catch (error) {
      if (error.name === "NotFoundError" || error.name === "TypeMismatchError") {
        throw new DOMException("请选择包含 index.html、code 和 assets 的 Pianoline 项目文件夹。", "NotFoundError");
      }
      throw error;
    }
  }

  async function writeFile(handle, contents) {
    const writer = await handle.createWritable({mode: "exclusive"});
    try {
      await writer.write(contents);
      await writer.close();
    } catch (error) {
      await writer.abort().catch(() => {});
      throw error;
    }
  }

  async function copyImage(folder, source, type, written) {
    const imageFile = await (await fetch(source)).blob();
    const digest = await crypto.subtle.digest("SHA-256", await imageFile.arrayBuffer());
    const hash = new Uint8Array(digest).reduce((hex, byte) => hex + byte.toString(16).padStart(2, "0"), "");
    const subtype = imageFile.type.split("/")[1];
    const extension = extensions.get(imageFile.type) || (/^[a-z0-9]{1,12}$/.test(subtype) ? subtype : "img");
    const filename = type.prefix + "-" + hash + "." + extension;
    const path = imagePath(type) + filename;
    if (!written.has(path)) {
      const handle = await folder.getFileHandle(filename, {create: true});
      await writeFile(handle, imageFile);
      written.add(path);
    }
    return path;
  }

  function applyImagePaths(content, paths) {
    for (const project of content.projects) {
      for (const {image, type} of imageFields(project)) {
        const key = imageKey(image, type);
        if (paths.has(key)) {
          image[type.source] = paths.get(key);
          delete image[type.handle];
        }
      }
    }
  }

  async function save({contentFile, media}, draft) {
    const pending = window.normalizePortfolio(draft);
    const paths = new Map();
    const written = new Set();
    const folders = new Map();
    for (const project of pending.projects) {
      for (const {image, type} of imageFields(project)) {
        const source = image[type.source];
        if (typeof source !== "string" || !/^data:image\//i.test(source)) continue;
        const key = imageKey(image, type);
        if (paths.has(key)) continue;
        if (!folders.has(type.folder)) folders.set(type.folder, await media.getDirectoryHandle(type.folder, {create: true}));
        const folder = folders.get(type.folder);
        const original = await existingImagePath(folder, image[type.handle], type);
        paths.set(key, original || await copyImage(folder, source, type, written));
      }
    }
    applyImagePaths(pending, paths);
    const content = clearImageHandles(pending);
    // Commit the references only after the referenced image files are ready.
    await writeFile(contentFile, "window.PORTFOLIO_CONTENT = " + JSON.stringify(content, null, 2) + ";\n");
    return {content, paths};
  }

  return {rememberedFolder, rememberFolder, rememberImageFile, forgetImageFile,
    imageTypes, imageFields, exportableContent, applyImagePaths, getProjectFiles, save};
})();
