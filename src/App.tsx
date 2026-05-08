import React, { useState, useEffect, useCallback } from 'react';
import { Layout, Input, theme, ConfigProvider, message, Button, Dropdown, Spin } from 'antd';
import { ExportOutlined } from '@ant-design/icons';
import ReactMarkdown from 'react-markdown';
import './App.css';

const { Content, Sider } = Layout;
const { TextArea } = Input;

const App: React.FC = () => {
  const [markdown, setMarkdown] = useState<string>('');
  const [filePath, setFilePath] = useState<string | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const handleExport = useCallback(async (format: ExportFormat): Promise<void> => {
    setExporting(true);
    try {
      let result: ExportResult;
      if (format === 'pdf') {
        result = await window.ipcRenderer.invoke('export-pdf', {});
      } else {
        result = await window.ipcRenderer.invoke('export-txt', { content: markdown });
      }

      if (result.success) {
        message.success(`Exported to ${result.filePath}`);
      } else if (result.canceled) {
        // user canceled
      } else {
        message.error(`Export failed: ${result.error || 'Unknown error'}`);
      }
    } catch (error: any) {
      message.error(`Export error: ${error.message || String(error)}`);
    } finally {
      setExporting(false);
    }
  }, [markdown]);

  useEffect(() => {
    // Listen for file opened event
    const removeFileOpenedListener = window.ipcRenderer.on('file-opened', (_event, { filePath, content }) => {
      setMarkdown(content);
      setFilePath(filePath);
      message.success(`Opened: ${filePath}`);
    });

    // Listen for file new event
    const removeFileNewListener = window.ipcRenderer.on('file-new', () => {
      setMarkdown('');
      setFilePath(null);
      message.info('New file created');
    });

    // Listen for save trigger
    const removeSaveTriggerListener = window.ipcRenderer.on('trigger-save', async (_event, type) => {
      try {
        const result = await window.ipcRenderer.invoke('save-file-content', { content: markdown, type });
        if (result.success) {
          setFilePath(result.filePath);
          message.success('File saved successfully');
        } else if (result.canceled) {
          // Do nothing if canceled
        } else {
          message.error('Failed to save file');
        }
      } catch (error) {
        console.error('Save failed:', error);
        message.error('An error occurred while saving');
      }
    });

    const removeExportTriggerListener = window.ipcRenderer.on('trigger-export', (_event, format: ExportFormat) => {
      handleExport(format);
    });

    return () => {
      removeFileOpenedListener();
      removeFileNewListener();
      removeSaveTriggerListener();
      removeExportTriggerListener();
    };
  }, [markdown, handleExport]);

  // Update window title when filePath changes
  useEffect(() => {
    const title = filePath ? `Markdown Editor - ${filePath}` : 'Markdown Editor - Untitled';
    document.title = title;
  }, [filePath]);

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1677ff',
        },
      }}
    >
      <Layout style={{ height: '100vh', position: 'relative' }}>
        {exporting && (
          <div style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(255,255,255,0.7)',
            gap: 12,
          }}>
            <Spin size="large" />
            <span style={{ color: '#1677ff', fontSize: 14 }}>Exporting...</span>
          </div>
        )}
        <Content style={{ padding: '10px' }}>
          <Layout style={{ height: '100%', background: colorBgContainer, borderRadius: borderRadiusLG, overflow: 'hidden' }}>
            <Sider width="50%" style={{ background: colorBgContainer, borderRight: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '6px 10px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'flex-end' }}>
                <Dropdown
                  menu={{
                    items: [
                      { key: 'pdf', label: 'Export as PDF' },
                      { key: 'txt', label: 'Export as Text' },
                    ],
                    onClick: ({ key }) => handleExport(key as ExportFormat),
                  }}
                  trigger={['click']}
                >
                  <Button icon={<ExportOutlined />} size="small" disabled={exporting}>
                    Export
                  </Button>
                </Dropdown>
              </div>
              <TextArea
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                style={{
                  flex: 1,
                  minHeight: 'calc(100vh - 80px)',
                  resize: 'none',
                  border: 'none',
                  borderRadius: 0,
                  padding: '16px',
                  fontSize: '16px',
                  fontFamily: 'monospace',
                  backgroundColor: '#f9f9f9',
                  lineHeight: '1.8',
                }}
                placeholder="Start typing..."
              />
            </Sider>
            <Content style={{ padding: '10px', overflowY: 'auto' }}>
              <div className="markdown-body">
                <ReactMarkdown>{markdown}</ReactMarkdown>
              </div>
            </Content>
          </Layout>
        </Content>
      </Layout>
    </ConfigProvider>
  );
};

export default App;
