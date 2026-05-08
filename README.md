# Markdown Editor

Markdown Editor 是一个基于现代 Web 技术构建的本地离线 Markdown 编辑器。它结合了 Electron 的桌面能力和 React 的组件化优势，提供流畅的 Markdown 写作与实时预览体验。

## ✨ 功能特性

- **实时预览**：左侧编辑，右侧实时渲染 Markdown 效果。
- **文件操作**：支持创建新文件、打开本地文件、保存及另存为。
- **快捷键支持**：
  - `Ctrl/Cmd + N`: 新建文件
  - `Ctrl/Cmd + O`: 打开文件
  - `Ctrl/Cmd + S`: 保存文件
  - `Ctrl/Cmd + Shift + S`: 另存为
- **简洁界面**：基于 Ant Design 6.1.0 的现代化 UI 设计。
- **完全离线**：所有数据存储在本地，无需联网，保护隐私。
- **跨平台**：支持 Windows、macOS 和 Linux。

## 🛠 技术栈

本项目采用以下核心技术构建：

- **Core**: [Electron](https://www.electronjs.org/) (v40.0.0)
- **Framework**: [React](https://react.dev/) (v19.2.0) + [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite](https://vitejs.dev/) (v7.2.4)
- **UI Library**: [Ant Design](https://ant.design/) (v6.1.0)
- **Styling**: GitHub Markdown CSS
- **Packaging**: [electron-builder](https://www.electron.build/)

## 🚀 开发指南 (Development)

### 前置要求

- Node.js (推荐 v18 或更高版本)
- npm (Node.js 自带)

### 1. 安装依赖

在项目根目录下运行：

```bash
npm install
```

### 2. 启动开发模式

这将同时启动 Vite 开发服务器和 Electron 应用窗口，支持热重载（HMR）。

```bash
npm run dev
```

## 📦 构建指南 (Build)

本项目支持生成 Windows、macOS 和 Linux 的独立安装包。构建产物将输出到 `release/1.0.0/` 目录下。

### 构建 Windows 安装包

生成 `.exe` 安装程序（建议在 Windows 环境下运行）：

```bash
npm run build:win
```

> **产物**: `release/1.0.0/Markdown Editor-Windows-1.0.0-Setup.exe`

### 构建 macOS 安装包

生成 `.dmg` 安装映像（建议在 macOS 环境下运行）：

```bash
npm run build:mac
```

> **产物**: `release/1.0.0/Markdown Editor-Mac-1.0.0-Installer.dmg`

### 构建 Linux 安装包

生成 `.AppImage` 文件（建议在 Linux 环境下运行）：

```bash
npm run build:linux
```

> **产物**: `release/1.0.0/Markdown Editor-Linux-1.0.0.AppImage`

### 注意事项

- **跨平台构建**：虽然 `electron-builder` 支持一定的跨平台构建，但最稳定可靠的方式是在对应的操作系统上进行构建。
- **构建流程**：所有 `build:*` 命令会自动先执行 `npm run build` (TypeScript 编译 + Vite 构建)，然后再执行 electron 打包。

## 📂 项目结构

```
label-89/
├── dist/               # Vite 构建生成的渲染进程静态资源
├── dist-electron/      # TypeScript 编译生成的主进程代码
├── electron/           # Electron 主进程与预加载脚本源码
│   ├── main.ts         # 主进程入口 (菜单、窗口、IPC)
│   └── preload.ts      # 预加载脚本 (安全暴露 API 给渲染进程)
├── src/                # React 渲染进程源码
│   ├── App.tsx         # 主应用组件
│   └── main.tsx        # React 入口
├── release/            # 打包生成的安装包目录
├── package.json        # 项目配置与脚本
└── vite.config.ts      # Vite 配置
```

## 📄 许可证

Private / Proprietary
