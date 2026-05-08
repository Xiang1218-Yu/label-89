"use strict";
const electron = require("electron");
const path = require("node:path");
const fs = require("node:fs");
process.env.DIST = path.join(__dirname, "../dist");
process.env.VITE_PUBLIC = electron.app.isPackaged ? process.env.DIST : path.join(process.env.DIST, "../public");
let win;
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
let currentFilePath = null;
function createWindow() {
  win = new electron.BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, "vite.svg"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js")
    }
  });
  win.webContents.on("did-finish-load", () => {
    win?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(process.env.DIST, "index.html"));
  }
}
const createMenu = () => {
  const isMac = process.platform === "darwin";
  const template = [
    // { role: 'appMenu' }
    ...isMac ? [{
      label: electron.app.name,
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "services" },
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        { role: "quit" }
      ]
    }] : [],
    // { role: 'fileMenu' }
    {
      label: "File",
      submenu: [
        {
          label: "New",
          accelerator: "CmdOrCtrl+N",
          click: () => {
            if (!win) return;
            currentFilePath = null;
            win.webContents.send("file-new");
          }
        },
        {
          label: "Open",
          accelerator: "CmdOrCtrl+O",
          click: async () => {
            if (!win) return;
            const { canceled, filePaths } = await electron.dialog.showOpenDialog(win, {
              properties: ["openFile"],
              filters: [{ name: "Markdown", extensions: ["md", "markdown"] }]
            });
            if (!canceled && filePaths.length > 0) {
              const filePath = filePaths[0];
              currentFilePath = filePath;
              const content = fs.readFileSync(filePath, "utf-8");
              win.webContents.send("file-opened", { filePath, content });
            }
          }
        },
        {
          label: "Save",
          accelerator: "CmdOrCtrl+S",
          click: () => {
            if (!win) return;
            win.webContents.send("trigger-save", "save");
          }
        },
        {
          label: "Save As",
          accelerator: "CmdOrCtrl+Shift+S",
          click: () => {
            if (!win) return;
            win.webContents.send("trigger-save", "save-as");
          }
        },
        { type: "separator" },
        {
          label: "Export as PDF",
          accelerator: "CmdOrCtrl+Shift+E",
          click: () => {
            if (!win) return;
            win.webContents.send("trigger-export", "pdf");
          }
        },
        {
          label: "Export as Text",
          accelerator: "CmdOrCtrl+Shift+T",
          click: () => {
            if (!win) return;
            win.webContents.send("trigger-export", "txt");
          }
        },
        isMac ? { role: "close" } : { role: "quit" }
      ]
    },
    // { role: 'editMenu' }
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        ...isMac ? [
          { role: "pasteAndMatchStyle" },
          { role: "delete" },
          { role: "selectAll" },
          { type: "separator" },
          {
            label: "Speech",
            submenu: [
              { role: "startSpeaking" },
              { role: "stopSpeaking" }
            ]
          }
        ] : [
          { role: "delete" },
          { type: "separator" },
          { role: "selectAll" }
        ]
      ]
    },
    // { role: 'viewMenu' }
    {
      label: "View",
      submenu: [
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" }
      ]
    },
    // { role: 'windowMenu' }
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        { role: "zoom" },
        ...isMac ? [
          { type: "separator" },
          { role: "front" },
          { type: "separator" },
          { role: "window" }
        ] : [
          { role: "close" }
        ]
      ]
    }
    // REMOVED HELP MENU
  ];
  const menu = electron.Menu.buildFromTemplate(template);
  electron.Menu.setApplicationMenu(menu);
};
electron.ipcMain.handle("save-file-content", async (event, { content, type }) => {
  if (!win) return { success: false };
  let savePath = currentFilePath;
  if (type === "save-as" || !savePath) {
    const { canceled, filePath } = await electron.dialog.showSaveDialog(win, {
      defaultPath: savePath || void 0,
      filters: [{ name: "Markdown", extensions: ["md", "markdown"] }]
    });
    if (canceled || !filePath) {
      return { success: false, canceled: true };
    }
    savePath = filePath;
  }
  try {
    fs.writeFileSync(savePath, content, "utf-8");
    currentFilePath = savePath;
    return { success: true, filePath: savePath };
  } catch (err) {
    console.error("Failed to save file:", err);
    return { success: false, error: err };
  }
});
electron.ipcMain.handle("export-pdf", async (_event, _params) => {
  if (!win) return { success: false, error: "No window available" };
  const { canceled, filePath } = await electron.dialog.showSaveDialog(win, {
    defaultPath: currentFilePath ? currentFilePath.replace(/\.(md|markdown)$/, ".pdf") : "untitled.pdf",
    filters: [{ name: "PDF", extensions: ["pdf"] }]
  });
  if (canceled || !filePath) {
    return { success: false, canceled: true };
  }
  try {
    await win.webContents.executeJavaScript(`
      document.body.classList.add('printing-pdf')
    `);
    const pdfData = await win.webContents.printToPDF({
      pageSize: "A4",
      printBackground: true,
      margins: { marginType: "default" }
    });
    await win.webContents.executeJavaScript(`
      document.body.classList.remove('printing-pdf')
    `);
    fs.writeFileSync(filePath, pdfData);
    return { success: true, filePath };
  } catch (err) {
    try {
      await win.webContents.executeJavaScript(`
        document.body.classList.remove('printing-pdf')
      `);
    } catch {
    }
    return { success: false, error: err.message || String(err) };
  }
});
electron.ipcMain.handle("export-txt", async (_event, params) => {
  if (!win) return { success: false, error: "No window available" };
  const { canceled, filePath } = await electron.dialog.showSaveDialog(win, {
    defaultPath: currentFilePath ? currentFilePath.replace(/\.(md|markdown)$/, ".txt") : "untitled.txt",
    filters: [{ name: "Text", extensions: ["txt"] }]
  });
  if (canceled || !filePath) {
    return { success: false, canceled: true };
  }
  try {
    fs.writeFileSync(filePath, params.content, "utf-8");
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message || String(err) };
  }
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
    win = null;
  }
});
electron.app.on("activate", () => {
  if (electron.BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
electron.app.whenReady().then(() => {
  createMenu();
  createWindow();
});
