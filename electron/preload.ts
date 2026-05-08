import { ipcRenderer, contextBridge } from 'electron'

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

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('ipcRenderer', {
  on(channel: string, listener: (event: Electron.IpcRendererEvent, ...args: any[]) => void) {
    const subscription = (event: Electron.IpcRendererEvent, ...args: any[]) => listener(event, ...args)
    ipcRenderer.on(channel, subscription)

    return () => {
      ipcRenderer.removeListener(channel, subscription)
    }
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args
    return ipcRenderer.off(channel, ...omit)
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args
    return ipcRenderer.send(channel, ...omit)
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args
    return ipcRenderer.invoke(channel, ...omit)
  },

  exportFile(params: ExportParams): Promise<ExportResult> {
    return ipcRenderer.invoke('export-file', params)
  }
})
