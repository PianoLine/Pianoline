window.portfolioProjectFiles = (() => {
  const screenshotPath = "assets/media/screenshots/";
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

  async function rememberScreenshotFile(handle) {
    const id = crypto.randomUUID();
    try {
      await editorSetting("readwrite", store => store.put(handle, screenshotKey(id)));
    } catch {
      unpersistedFiles.set(id, handle);
    }
    return id;
  }

  function forgetScreenshotFile(id) {
    unpersistedFiles.delete(id);
    return editorSetting("readwrite", store => store.delete(screenshotKey(id))).catch(() => {});
  }

  async function existingScreenshotPath(folder, id) {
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
    return screenshotPath + parts.map(encodeURIComponent).join("/");
  }

  function exportableContent(draft) {
    const content = window.normalizePortfolio(draft);
    for (const project of content.projects) {
      for (const image of window.portfolioProjectScreenshots(project)) delete image.editorScreenshotFile;
    }
    return content;
  }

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

  async function copyScreenshot(folder, source, written) {
    const imageFile = await (await fetch(source)).blob();
    const digest = await crypto.subtle.digest("SHA-256", await imageFile.arrayBuffer());
    const hash = new Uint8Array(digest).reduce((hex, byte) => hex + byte.toString(16).padStart(2, "0"), "");
    const subtype = imageFile.type.split("/")[1];
    const extension = extensions.get(imageFile.type) || (/^[a-z0-9]{1,12}$/.test(subtype) ? subtype : "img");
    const filename = "screenshot-" + hash + "." + extension;
    if (!written.has(filename)) {
      const handle = await folder.getFileHandle(filename, {create: true});
      await writeFile(handle, imageFile);
      written.add(filename);
    }
    return screenshotPath + filename;
  }

  async function save({contentFile, media}, draft) {
    const content = window.normalizePortfolio(draft);
    const paths = new Map();
    const written = new Set();
    let screenshots;
    for (const project of content.projects) {
      for (const image of window.portfolioProjectScreenshots(project)) {
        const source = image.src;
        const id = image.editorScreenshotFile;
        delete image.editorScreenshotFile;
        if (typeof source !== "string" || !/^data:image\//i.test(source)) continue;
        const key = id || source;
        if (!paths.has(key)) {
          screenshots ??= await media.getDirectoryHandle("screenshots", {create: true});
          const original = await existingScreenshotPath(screenshots, id);
          paths.set(key, original || await copyScreenshot(screenshots, source, written));
        }
        image.src = paths.get(key);
      }
    }
    // Commit the references only after the referenced image files are ready.
    await writeFile(contentFile, "window.PORTFOLIO_CONTENT = " + JSON.stringify(content, null, 2) + ";\n");
    return {content, paths};
  }

  return {rememberedFolder, rememberFolder, rememberScreenshotFile, forgetScreenshotFile, exportableContent, getProjectFiles, save};
})();
