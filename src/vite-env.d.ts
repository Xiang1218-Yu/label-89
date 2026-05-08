/// <reference types="vite/client" />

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

interface Window {
  ipcRenderer: {
    on(channel: string, listener: (event: any, ...args: any[]) => void): () => void;
    off(channel: string, listener: (...args: any[]) => void): void;
    send(channel: string, ...args: any[]): void;
    invoke(channel: string, ...args: any[]): Promise<any>;
    exportFile(params: ExportParams): Promise<ExportResult>;
  };
}
