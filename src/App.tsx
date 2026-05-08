import React, { useState, useEffect } from 'react';
import { Layout, Input, theme, ConfigProvider, message } from 'antd';
import ReactMarkdown from 'react-markdown';
import './App.css';

const { Content, Sider } = Layout;
const { TextArea } = Input;

const App: React.FC = () => {
  const [markdown, setMarkdown] = useState<string>('');
  const [filePath, setFilePath] = useState<string | null>(null);
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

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

    return () => {
      removeFileOpenedListener();
      removeFileNewListener();
      removeSaveTriggerListener();
    };
  }, [markdown]); // Dependency on markdown to ensure latest content is saved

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
      <Layout style={{ height: '100vh' }}>
        <Content style={{ padding: '10px' }}>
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
