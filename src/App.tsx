import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Layout, Input, theme, ConfigProvider, message, Spin } from 'antd';
import ReactMarkdown from 'react-markdown';
import './App.css';

const { Content, Sider } = Layout;
const { TextArea } = Input;

const App: React.FC = () => {
  const [markdown, setMarkdown] = useState<string>('');
  const [filePath, setFilePath] = useState<string | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);
  const markdownRef = useRef<HTMLDivElement>(null);
  const markdownRefForExport = useRef<HTMLDivElement>(null);
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const handleExport = useCallback(async (exportType: 'pdf' | 'text') => {
    if (exporting) return;
    setExporting(true);

    const hide = message.loading({
      content: exportType === 'pdf' ? 'Exporting PDF...' : 'Exporting Text...',
      duration: 0,
    });

    try {
      const htmlContent = markdownRefForExport.current?.innerHTML || markdownRef.current?.innerHTML || '';
      const result = await window.ipcRenderer.exportFile({
        content: markdown,
        htmlContent,
        exportType
      });
      hide();
      if (result.success) {
        message.success(`Exported successfully: ${result.filePath}`);
      } else if (result.canceled) {
      } else {
        message.error(`Failed to export: ${result.error || 'Unknown error'}`);
      }
    } catch (error) {
      hide();
      console.error('Export failed:', error);
      message.error('An error occurred while exporting');
    } finally {
      setExporting(false);
    }
  }, [exporting, markdown]);

  useEffect(() => {
    const removeFileOpenedListener = window.ipcRenderer.on('file-opened', (_event, { filePath, content }) => {
      setMarkdown(content);
      setFilePath(filePath);
      message.success(`Opened: ${filePath}`);
    });

    const removeFileNewListener = window.ipcRenderer.on('file-new', () => {
      setMarkdown('');
      setFilePath(null);
      message.info('New file created');
    });

    const removeSaveTriggerListener = window.ipcRenderer.on('trigger-save', async (_event, type) => {
      try {
        const result = await window.ipcRenderer.invoke('save-file-content', { content: markdown, type });
        if (result.success) {
          setFilePath(result.filePath);
          message.success('File saved successfully');
        } else if (result.canceled) {
        } else {
          message.error('Failed to save file');
        }
      } catch (error) {
        console.error('Save failed:', error);
        message.error('An error occurred while saving');
      }
    });

    const removeExportTriggerListener = window.ipcRenderer.on('trigger-export', (_event, exportType: 'pdf' | 'text') => {
      handleExport(exportType);
    });

    return () => {
      removeFileOpenedListener();
      removeFileNewListener();
      removeSaveTriggerListener();
      removeExportTriggerListener();
    };
  }, [markdown, handleExport]);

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
      <Layout style={{ height: '100vh' }}>
        <Content style={{ padding: '10px' }}>
          <Spin
            spinning={exporting}
            tip="Exporting..."
            size="large"
          >
            <Layout style={{ height: '100%', background: colorBgContainer, borderRadius: borderRadiusLG, overflow: 'hidden' }}>
              <Sider width="50%" style={{ background: colorBgContainer, borderRight: '1px solid #f0f0f0' }}>
                <TextArea
                  value={markdown}
                  onChange={(e) => setMarkdown(e.target.value)}
                  style={{
                    height: '100%',
                    resize: 'none',
                    border: 'none',
                    borderRadius: 0,
                    padding: '10px',
                    fontSize: '16px',
                    fontFamily: 'monospace',
                    backgroundColor: '#f9f9f9'
                  }}
                  placeholder="Start typing..."
                />
              </Sider>
              <Content style={{ padding: '10px', overflowY: 'auto' }}>
                <div ref={markdownRef} className="markdown-body">
                  <ReactMarkdown>{markdown}</ReactMarkdown>
                </div>
                <div
                  ref={markdownRefForExport}
                  className="markdown-body"
                  style={{ position: 'absolute', left: '-9999px', top: 0, width: '800px' }}
                >
                  <ReactMarkdown>{markdown}</ReactMarkdown>
                </div>
              </Content>
            </Layout>
          </Spin>
        </Content>
      </Layout>
    </ConfigProvider>
  );
};

export default App;
