"use strict";const r=require("electron"),c=require("node:path"),l=require("node:fs");process.env.DIST=c.join(__dirname,"../dist");process.env.VITE_PUBLIC=r.app.isPackaged?process.env.DIST:c.join(process.env.DIST,"../public");let e;const h=process.env.VITE_DEV_SERVER_URL;let d=null;function g(n){return d?`${c.basename(d,c.extname(d))}.${n}`:`untitled.${n}`}async function y(n){if(!e)return{success:!1,error:"No window available"};const{canceled:a,filePath:i}=await r.dialog.showSaveDialog(e,{defaultPath:g("txt"),filters:[{name:"Text File",extensions:["txt"]}]});if(a||!i)return{success:!1,canceled:!0};try{return l.writeFileSync(i,n,"utf-8"),{success:!0,filePath:i}}catch(t){return console.error("Failed to export as text:",t),{success:!1,error:String(t)}}}async function S(n){if(!e)return{success:!1,error:"No window available"};const{canceled:a,filePath:i}=await r.dialog.showSaveDialog(e,{defaultPath:g("pdf"),filters:[{name:"PDF File",extensions:["pdf"]}]});if(a||!i)return{success:!1,canceled:!0};let t=null,o=null;try{const s=`<!DOCTYPE html>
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
<div id="content">${n}</div>
</body>
</html>`,p=r.app.getPath("temp");t=c.join(p,`md_export_${Date.now()}.html`),l.writeFileSync(t,s,"utf-8"),o=new r.BrowserWindow({width:1200,height:900,show:!0,x:-1e4,y:-1e4,webPreferences:{sandbox:!1,offscreen:!1}}),await new Promise((u,f)=>{const x=setTimeout(()=>{o?.webContents.removeListener("dom-ready",m),f(new Error("Page load timeout"))},15e3),m=()=>{clearTimeout(x),o?.webContents.executeJavaScript("document.fonts.ready").then(()=>{setTimeout(u,500)}).catch(()=>{setTimeout(u,1e3)})};o?.webContents.once("dom-ready",m),o?.loadFile(t).catch(f)});const w=await o.webContents.printToPDF({pageSize:"A4",printBackground:!0,margins:{top:.4,bottom:.4,left:.4,right:.4}});l.writeFileSync(i,w),o.close(),o=null;try{t&&l.existsSync(t)&&l.unlinkSync(t)}catch{}return{success:!0,filePath:i}}catch(s){if(console.error("Failed to export as PDF:",s),o){try{o.close()}catch{}o=null}try{t&&l.existsSync(t)&&l.unlinkSync(t)}catch{}return{success:!1,error:String(s)}}}function b(){e=new r.BrowserWindow({icon:c.join(process.env.VITE_PUBLIC,"vite.svg"),webPreferences:{preload:c.join(__dirname,"preload.js")}}),e.webContents.on("did-finish-load",()=>{e?.webContents.send("main-process-message",new Date().toLocaleString())}),h?e.loadURL(h):e.loadFile(c.join(process.env.DIST,"index.html"))}const v=()=>{const n=process.platform==="darwin",a=[...n?[{label:r.app.name,submenu:[{role:"about"},{type:"separator"},{role:"services"},{type:"separator"},{role:"hide"},{role:"hideOthers"},{role:"unhide"},{type:"separator"},{role:"quit"}]}]:[],{label:"File",submenu:[{label:"New",accelerator:"CmdOrCtrl+N",click:()=>{e&&(d=null,e.webContents.send("file-new"))}},{label:"Open",accelerator:"CmdOrCtrl+O",click:async()=>{if(!e)return;const{canceled:t,filePaths:o}=await r.dialog.showOpenDialog(e,{properties:["openFile"],filters:[{name:"Markdown",extensions:["md","markdown"]}]});if(!t&&o.length>0){const s=o[0];d=s;const p=l.readFileSync(s,"utf-8");e.webContents.send("file-opened",{filePath:s,content:p})}}},{label:"Save",accelerator:"CmdOrCtrl+S",click:()=>{e&&e.webContents.send("trigger-save","save")}},{label:"Save As",accelerator:"CmdOrCtrl+Shift+S",click:()=>{e&&e.webContents.send("trigger-save","save-as")}},{type:"separator"},{label:"Export as PDF",accelerator:"CmdOrCtrl+Shift+E",click:()=>{e&&e.webContents.send("trigger-export","pdf")}},{label:"Export as Text",accelerator:"CmdOrCtrl+Shift+T",click:()=>{e&&e.webContents.send("trigger-export","text")}},n?{role:"close"}:{role:"quit"}]},{label:"Edit",submenu:[{role:"undo"},{role:"redo"},{type:"separator"},{role:"cut"},{role:"copy"},{role:"paste"},...n?[{role:"pasteAndMatchStyle"},{role:"delete"},{role:"selectAll"},{type:"separator"},{label:"Speech",submenu:[{role:"startSpeaking"},{role:"stopSpeaking"}]}]:[{role:"delete"},{type:"separator"},{role:"selectAll"}]]},{label:"View",submenu:[{role:"resetZoom"},{role:"zoomIn"},{role:"zoomOut"},{type:"separator"},{role:"togglefullscreen"}]},{label:"Window",submenu:[{role:"minimize"},{role:"zoom"},...n?[{type:"separator"},{role:"front"},{type:"separator"},{role:"window"}]:[{role:"close"}]]}],i=r.Menu.buildFromTemplate(a);r.Menu.setApplicationMenu(i)};r.ipcMain.handle("save-file-content",async(n,{content:a,type:i})=>{if(!e)return{success:!1};let t=d;if(i==="save-as"||!t){const{canceled:o,filePath:s}=await r.dialog.showSaveDialog(e,{defaultPath:t||void 0,filters:[{name:"Markdown",extensions:["md","markdown"]}]});if(o||!s)return{success:!1,canceled:!0};t=s}try{return l.writeFileSync(t,a,"utf-8"),d=t,{success:!0,filePath:t}}catch(o){return console.error("Failed to save file:",o),{success:!1,error:o}}});r.ipcMain.handle("export-file",async(n,a)=>a.exportType==="text"?y(a.content):a.exportType==="pdf"?S(a.htmlContent):{success:!1,error:"Invalid export type"});r.app.on("window-all-closed",()=>{process.platform!=="darwin"&&(r.app.quit(),e=null)});r.app.on("activate",()=>{r.BrowserWindow.getAllWindows().length===0&&b()});r.app.whenReady().then(()=>{v(),b()});
