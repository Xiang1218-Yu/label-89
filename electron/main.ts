import { app, BrowserWindow, Menu, dialog, ipcMain } from 'electron'
import path from 'node:path'
import fs from 'node:fs'

// const __dirname = path.dirname(fileURLToPath(import.meta.url))
// Note: When built, __dirname will be available in CJS or handled by the bundler.
// Since we are using vite-plugin-electron which builds to CJS by default (usually), __dirname works.

process.env.DIST = path.join(__dirname, '../dist')
process.env.VITE_PUBLIC = app.isPackaged ? process.env.DIST : path.join(process.env.DIST, '../public')

let win: BrowserWindow | null
// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']

// Store current file path
let currentFilePath: string | null = null

interface ExportResult {
  success: boolean
  canceled?: boolean
  filePath?: string
  error?: string
}

interface ExportParams {
  content: string
  htmlContent: string
  exportType: 'pdf' | 'text'
}

function getDefaultFileName(extension: string): string {
  if (currentFilePath) {
    const baseName = path.basename(currentFilePath, path.extname(currentFilePath))
    return `${baseName}.${extension}`
  }
  return `untitled.${extension}`
}

async function exportAsText(content: string): Promise<ExportResult> {
  if (!win) return { success: false, error: 'No window available' }

  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: getDefaultFileName('txt'),
    filters: [{ name: 'Text File', extensions: ['txt'] }]
  })

  if (canceled || !filePath) {
    return { success: false, canceled: true }
  }

  try {
    fs.writeFileSync(filePath, content, 'utf-8')
    return { success: true, filePath }
  } catch (err) {
    console.error('Failed to export as text:', err)
    return { success: false, error: String(err) }
  }
}

async function exportAsPdf(htmlContent: string): Promise<ExportResult> {
  if (!win) return { success: false, error: 'No window available' }

  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: getDefaultFileName('pdf'),
    filters: [{ name: 'PDF File', extensions: ['pdf'] }]
  })

  if (canceled || !filePath) {
    return { success: false, canceled: true }
  }

  let tempHtmlPath: string | null = null
  let pdfWindow: BrowserWindow | null = null

  try {
    const tempHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    @page {
      size: A4;
      margin: 2cm;
    }
    * {
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
    }
    body {
      font-family: 'PingFang SC', 'PingFangSC-Regular', 'Hiragino Sans GB', 'HiraginoSansGB-W3', 'Microsoft YaHei', 'MicrosoftYaHei', 'STHeiti', 'Source Han Sans SC', 'Noto Sans SC', 'WenQuanYi Micro Hei', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      padding: 40px;
      line-height: 1.8;
      font-size: 14px;
      color: #333;
      background: white;
    }
    h1, h2, h3, h4, h5, h6 {
      margin-top: 24px;
      margin-bottom: 16px;
      font-weight: 600;
      line-height: 1.25;
      page-break-after: avoid;
      page-break-inside: avoid;
    }
    h1 { font-size: 2em; border-bottom: 1px solid #eee; padding-bottom: 0.3em; }
    h2 { font-size: 1.5em; border-bottom: 1px solid #eee; padding-bottom: 0.3em; }
    h3 { font-size: 1.25em; }
    p { margin: 16px 0; }
    code {
      background: #f6f8fa;
      padding: 0.2em 0.4em;
      border-radius: 3px;
      font-size: 0.9em;
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
    }
    pre {
      background: #f6f8fa;
      padding: 16px;
      border-radius: 6px;
      overflow-x: auto;
      page-break-inside: avoid;
    }
    pre code { background: none; padding: 0; }
    blockquote {
      margin: 0;
      padding: 0 1em;
      color: #6a737d;
      border-left: 0.25em solid #dfe2e5;
      page-break-inside: avoid;
    }
    ul, ol { padding-left: 2em; }
    li { page-break-inside: avoid; }
    a { color: #0366d6; text-decoration: none; }
    a:hover { text-decoration: underline; }
    table {
      border-collapse: collapse;
      width: 100%;
      margin: 16px 0;
      page-break-inside: avoid;
    }
    th, td {
      border: 1px solid #dfe2e5;
      padding: 6px 13px;
    }
    th { background: #f6f8fa; font-weight: 600; }
    hr { border: 0; border-top: 1px solid #eaecef; margin: 24px 0; }
    img { max-width: 100%; height: auto; page-break-inside: avoid; }
    .test-cn { font-size: 16px; }
  </style>
</head>
<body>
<div id="content">${htmlContent}</div>
</body>
</html>`

    const tempDir = app.getPath('temp')
    tempHtmlPath = path.join(tempDir, `md_export_${Date.now()}.html`)
    fs.writeFileSync(tempHtmlPath, tempHtml, 'utf-8')

    pdfWindow = new BrowserWindow({
      width: 1200,
      height: 900,
      show: true,
      x: -10000,
      y: -10000,
      webPreferences: {
        sandbox: false,
        offscreen: false
      }
    })

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        pdfWindow?.webContents.removeListener('dom-ready', onDomReady)
        reject(new Error('Page load timeout'))
      }, 15000)

      const onDomReady = () => {
        clearTimeout(timeout)
        pdfWindow?.webContents.executeJavaScript('document.fonts.ready').then(() => {
          setTimeout(resolve, 500)
        }).catch(() => {
          setTimeout(resolve, 1000)
        })
      }

      pdfWindow?.webContents.once('dom-ready', onDomReady)
      pdfWindow?.loadFile(tempHtmlPath!).catch(reject)
    })

    const pdfBuffer = await pdfWindow.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      margins: {
        top: 0.4,
        bottom: 0.4,
        left: 0.4,
        right: 0.4
      }
    })

    fs.writeFileSync(filePath, pdfBuffer)
    pdfWindow.close()
    pdfWindow = null

    try {
      if (tempHtmlPath && fs.existsSync(tempHtmlPath)) {
        fs.unlinkSync(tempHtmlPath)
      }
    } catch {
    }

    return { success: true, filePath }
  } catch (err) {
    console.error('Failed to export as PDF:', err)
    if (pdfWindow) {
      try { pdfWindow.close() } catch {}
      pdfWindow = null
    }
    try {
      if (tempHtmlPath && fs.existsSync(tempHtmlPath)) {
        fs.unlinkSync(tempHtmlPath)
      }
    } catch {
    }
    return { success: false, error: String(err) }
  }
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(process.env.DIST, 'index.html'))
  }
}

// Menu Definition
const createMenu = () => {
  const isMac = process.platform === 'darwin'

  const template: any[] = [
    // { role: 'appMenu' }
    ...(isMac
      ? [{
          label: app.name,
          submenu: [
            { role: 'about' },
            { type: 'separator' },
            { role: 'services' },
            { type: 'separator' },
            { role: 'hide' },
            { role: 'hideOthers' },
            { role: 'unhide' },
            { type: 'separator' },
            { role: 'quit' }
          ]
        }]
      : []),
    // { role: 'fileMenu' }
    {
      label: 'File',
      submenu: [
        {
          label: 'New',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            if (!win) return
            currentFilePath = null
            win.webContents.send('file-new')
          }
        },
        {
          label: 'Open',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            if (!win) return
            const { canceled, filePaths } = await dialog.showOpenDialog(win, {
              properties: ['openFile'],
              filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }]
            })
            if (!canceled && filePaths.length > 0) {
              const filePath = filePaths[0]
              currentFilePath = filePath
              const content = fs.readFileSync(filePath, 'utf-8')
              win.webContents.send('file-opened', { filePath, content })
            }
          }
        },
        {
          label: 'Save',
          accelerator: 'CmdOrCtrl+S',
          click: () => {
            if (!win) return
            win.webContents.send('trigger-save', 'save')
          }
        },
        {
          label: 'Save As',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => {
            if (!win) return
            win.webContents.send('trigger-save', 'save-as')
          }
        },
        { type: 'separator' },
        {
          label: 'Export as PDF',
          accelerator: 'CmdOrCtrl+Shift+E',
          click: () => {
            if (!win) return
            win.webContents.send('trigger-export', 'pdf')
          }
        },
        {
          label: 'Export as Text',
          accelerator: 'CmdOrCtrl+Shift+T',
          click: () => {
            if (!win) return
            win.webContents.send('trigger-export', 'text')
          }
        },
        isMac ? { role: 'close' } : { role: 'quit' }
      ]
    },
    // { role: 'editMenu' }
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        ...(isMac
          ? [
              { role: 'pasteAndMatchStyle' },
              { role: 'delete' },
              { role: 'selectAll' },
              { type: 'separator' },
              {
                label: 'Speech',
                submenu: [
                  { role: 'startSpeaking' },
                  { role: 'stopSpeaking' }
                ]
              }
            ]
          : [
              { role: 'delete' },
              { type: 'separator' },
              { role: 'selectAll' }
            ])
      ]
    },
    // { role: 'viewMenu' }
    {
      label: 'View',
      submenu: [
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    // { role: 'windowMenu' }
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac
          ? [
              { type: 'separator' },
              { role: 'front' },
              { type: 'separator' },
              { role: 'window' }
            ]
          : [
              { role: 'close' }
            ])
      ]
    }
    // REMOVED HELP MENU
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

// IPC Handlers
ipcMain.handle('save-file-content', async (event, { content, type }) => {
  if (!win) return { success: false }

  let savePath = currentFilePath

  if (type === 'save-as' || !savePath) {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      defaultPath: savePath || undefined,
      filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }]
    })
    if (canceled || !filePath) {
      return { success: false, canceled: true }
    }
    savePath = filePath
  }

  try {
    fs.writeFileSync(savePath, content, 'utf-8')
    currentFilePath = savePath
    return { success: true, filePath: savePath }
  } catch (err) {
    console.error('Failed to save file:', err)
    return { success: false, error: err }
  }
})

ipcMain.handle('export-file', async (event, params: ExportParams): Promise<ExportResult> => {
  if (params.exportType === 'text') {
    return exportAsText(params.content)
  } else if (params.exportType === 'pdf') {
    return exportAsPdf(params.htmlContent)
  }
  return { success: false, error: 'Invalid export type' }
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  createMenu()
  createWindow()
})
