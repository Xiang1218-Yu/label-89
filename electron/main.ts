import { app, BrowserWindow, Menu, dialog, ipcMain } from 'electron'
import path from 'node:path'
import fs from 'node:fs'

type ExportFormat = 'pdf' | 'txt'

interface ExportPdfParams {
}

interface ExportTxtParams {
  content: string
}

interface ExportResult {
  success: boolean
  filePath?: string
  canceled?: boolean
  error?: string
}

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
            win.webContents.send('trigger-export', 'txt')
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

ipcMain.handle('export-pdf', async (_event, _params: ExportPdfParams): Promise<ExportResult> => {
  if (!win) return { success: false, error: 'No window available' }

  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: currentFilePath
      ? currentFilePath.replace(/\.(md|markdown)$/, '.pdf')
      : 'untitled.pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  })

  if (canceled || !filePath) {
    return { success: false, canceled: true }
  }

  try {
    await win.webContents.executeJavaScript(`
      document.body.classList.add('printing-pdf')
    `)

    const pdfData = await win.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      margins: { marginType: 'default' }
    })

    await win.webContents.executeJavaScript(`
      document.body.classList.remove('printing-pdf')
    `)

    fs.writeFileSync(filePath, pdfData)

    return { success: true, filePath }
  } catch (err: any) {
    try {
      await win.webContents.executeJavaScript(`
        document.body.classList.remove('printing-pdf')
      `)
    } catch {}
    return { success: false, error: err.message || String(err) }
  }
})

ipcMain.handle('export-txt', async (_event, params: ExportTxtParams): Promise<ExportResult> => {
  if (!win) return { success: false, error: 'No window available' }

  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: currentFilePath
      ? currentFilePath.replace(/\.(md|markdown)$/, '.txt')
      : 'untitled.txt',
    filters: [{ name: 'Text', extensions: ['txt'] }]
  })

  if (canceled || !filePath) {
    return { success: false, canceled: true }
  }

  try {
    fs.writeFileSync(filePath, params.content, 'utf-8')
    return { success: true, filePath }
  } catch (err: any) {
    return { success: false, error: err.message || String(err) }
  }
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
