const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

app.setName('HumanChart');
if (process.platform === 'linux') app.setDesktopName('humanchart.desktop');
// Isolated test profiles are useful for testing persistence without touching real contacts.
if (process.env.HUMAN_CHART_DATA_DIR) app.setPath('userData', process.env.HUMAN_CHART_DATA_DIR);
const hasLock = app.requestSingleInstanceLock();
if (!hasLock) app.quit();
let window;
let writes = Promise.resolve();
const MAX_BACKUP_BYTES = 25 * 1024 * 1024;

function serialize(data) {
  const json = JSON.stringify(data, null, 2);
  if (!json || Buffer.byteLength(json) > MAX_BACKUP_BYTES) throw new Error('Backup exceeds the 25 MB file limit.');
  if (data.version !== 1 || !Array.isArray(data.people) || !Array.isArray(data.relationships)) throw new Error('Invalid network data.');
  return json;
}

app.whenReady().then(() => {
  if (!hasLock) return;
  const dataFile = path.join(app.getPath('userData'), 'network.json');
  ipcMain.handle('network:load', async () => {
    try { return JSON.parse(await fs.readFile(dataFile, 'utf8')); }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  });
  ipcMain.handle('network:save', (_, data) => {
    const json = serialize(data);
    writes = writes.catch(() => {}).then(async () => {
      await fs.mkdir(path.dirname(dataFile), { recursive: true });
      await fs.writeFile(dataFile + '.tmp', json, { mode: 0o600 });
      await fs.rename(dataFile + '.tmp', dataFile);
    });
    return writes;
  });
  ipcMain.handle('network:export', async (_, data) => {
    const json = serialize(data);
    const result = await dialog.showSaveDialog(window, {
      title: 'Export your network',
      defaultPath: `HumanChart-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'HumanChart backup', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) return false;
    await fs.writeFile(result.filePath, json, { mode: 0o600 });
    return true;
  });
  ipcMain.handle('network:import', async () => {
    const result = await dialog.showOpenDialog(window, { title: 'Import a HumanChart backup', properties: ['openFile'], filters: [{ name: 'HumanChart backup', extensions: ['json'] }] });
    if (result.canceled || !result.filePaths[0]) return null;
    const file = result.filePaths[0];
    if ((await fs.stat(file)).size > MAX_BACKUP_BYTES) throw new Error('The selected file exceeds the 25 MB limit.');
    return JSON.parse(await fs.readFile(file, 'utf8'));
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'HumanChart', submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'quit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, ...(process.env.HUMAN_CHART_DEV ? [{ role: 'toggleDevTools' }] : [])] },
  ]));
  window = new BrowserWindow({
    width: 1480, height: 940, minWidth: 900, minHeight: 640,
    title: 'HumanChart', backgroundColor: '#f8f7f4',
    icon: path.join(__dirname, '../build/icon.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.session.setPermissionRequestHandler((_, __, callback) => callback(false));
  window.webContents.session.setPermissionCheckHandler(() => false);
  window.webContents.on('will-navigate', event => event.preventDefault());
  if (process.env.HUMAN_CHART_DEV) window.loadURL('http://127.0.0.1:5173');
  else window.loadFile(path.join(__dirname, '../dist/index.html'));
});

app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.show(); window.focus(); } });
app.on('window-all-closed', () => app.quit());
let quitting = false;
app.on('before-quit', event => {
  if (quitting) return;
  event.preventDefault();
  writes.finally(() => { quitting = true; app.quit(); });
});
