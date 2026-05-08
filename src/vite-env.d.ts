/// <reference types="vite/client" />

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

interface IpcRendererApi {
  on(channel: string, listener: (event: any, ...args: any[]) => void): () => void;
  off(channel: string, listener: (...args: any[]) => void): void;
  send(channel: string, ...args: any[]): void;
  invoke(channel: 'save-file-content', args: { content: string; type: string }): Promise<{ success: boolean; filePath?: string; canceled?: boolean; error?: any }>;
  invoke(channel: 'export-pdf', args?: ExportPdfParams): Promise<ExportResult>;
  invoke(channel: 'export-txt', args: ExportTxtParams): Promise<ExportResult>;
  invoke(channel: string, ...args: any[]): Promise<any>;
}

interface Window {
  ipcRenderer: IpcRendererApi;
}
