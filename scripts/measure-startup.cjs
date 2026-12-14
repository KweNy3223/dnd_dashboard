const { app, BrowserWindow } = require('electron');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { performance } = require('node:perf_hooks');

const profile = mkdtempSync(join(tmpdir(), 'dnd-startup-'));
app.setPath('userData', profile);
app.on('window-all-closed', event => event.preventDefault());
app.on('quit', () => {
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
});

app.whenReady().then(async () => {
  const { registerWorkspaceFiles } = await import('../src/main/workspaceFiles.mjs');
  const { pathToFileURL } = require('node:url');
  const renderer = pathToFileURL(join(__dirname, '../out/renderer/index.html')).href;
  const samples = [];
  for (let run = 0; run < 6; run++) {
    const start = performance.now();
    const win = new BrowserWindow({
      show: false,
      webPreferences: { preload: join(__dirname, '../out/preload/index.js'), backgroundThrottling: false },
    });
    registerWorkspaceFiles(win, renderer);
    await win.loadURL(renderer);
    await win.webContents.executeJavaScript(`new Promise(resolve => {
      if (document.querySelector('.main-board')) return resolve();
      const observer = new MutationObserver(() => {
        if (document.querySelector('.main-board')) { observer.disconnect(); resolve(); }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    })`);
    samples.push(Math.round(performance.now() - start));
    win.destroy();
  }
  console.log(JSON.stringify({ coldMs: samples[0], warmMs: samples.slice(1) }));
  app.quit();
}).catch(error => {
  console.error(error);
  app.exit(1);
});
