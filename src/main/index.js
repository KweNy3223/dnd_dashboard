const { app, BrowserWindow, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('node:url');
import { registerWorkspaceFiles } from './workspaceFiles.mjs';

// Регистрация AppUserModelId для правильной группировки и отображения иконки в панели задач Windows
if (process.platform === 'win32') {
  app.setAppUserModelId('com.dnd.dashboard');
}

function createWindow() {
  nativeTheme.themeSource = 'dark';

  // Иконка приложения для окна и панели задач Windows
  let iconPath = path.join(__dirname, '../../resources/icon.ico');
  if (app.isPackaged) {
    const candidates = [
      path.join(process.resourcesPath, 'resources', 'icon.ico'),
      path.join(process.resourcesPath, 'icon.ico'),
      path.join(__dirname, '../../resources/icon.ico')
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) {
        iconPath = c;
        break;
      }
    }
  }

  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 880,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#101418',
    title: 'DnD Dashboard — Master Suite',
    icon: iconPath,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#11121400',
      symbolColor: '#dbdee1',
      height: 60
    },
    webPreferences: {
      preload: app.isPackaged
        ? path.join(process.resourcesPath, 'out', 'preload', 'index.js')
        : path.join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      sandbox: true
    }
  });

  if (fs.existsSync(iconPath)) {
    win.setIcon(iconPath);
  }

  win.removeMenu();

  const rendererPath = app.isPackaged
    ? path.join(process.resourcesPath, 'out', 'renderer', 'index.html')
    : path.join(__dirname, '../renderer/index.html');
  const devServerUrl = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL;
  const rendererUrl = devServerUrl ? new URL(devServerUrl).href : pathToFileURL(rendererPath).href;
  registerWorkspaceFiles(win, rendererUrl);
  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
  });
  win.loadURL(rendererUrl);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
