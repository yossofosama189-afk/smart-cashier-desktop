const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

app.disableHardwareAcceleration();

function getDataDir() {
  try {
    const docsDir = path.join(app.getPath('documents'), 'SmartCashier_Data');
    fs.mkdirSync(docsDir, { recursive: true });
    return docsDir;
  } catch (e) {
    const fallback = path.join(app.getPath('userData'), 'SmartCashier_Data');
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

function getDbFilePath() {
  return path.join(getDataDir(), 'database.json');
}

function getBackupsDir() {
  const dir = path.join(getDataDir(), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function createBackupFile(tag) {
  try {
    const dbPath = getDbFilePath();
    if (!fs.existsSync(dbPath)) return null;
    const backupsDir = getBackupsDir();
    const today = new Date().toISOString().slice(0, 10);
    const safeTag = String(tag || 'auto').replace(/[^a-zA-Z0-9_-]/g, '');
    const backupName = `backup_${today}_${safeTag}.json`;
    const backupPath = path.join(backupsDir, backupName);
    if (safeTag === 'daily' && fs.existsSync(backupPath)) return backupPath;
    fs.copyFileSync(dbPath, backupPath);

    // Keep only last 30 backups to save disk space
    const files = fs.readdirSync(backupsDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ name: f, mtime: fs.statSync(path.join(backupsDir, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    for (let i = 30; i < files.length; i++) {
      try { fs.unlinkSync(path.join(backupsDir, files[i].name)); } catch (e) {}
    }
    return backupPath;
  } catch (e) {
    return null;
  }
}

ipcMain.on('db:path', (event) => {
  event.returnValue = getDataDir();
});

ipcMain.on('db:load', (event) => {
  try {
    const dbPath = getDbFilePath();
    if (fs.existsSync(dbPath)) {
      createBackupFile('daily');
      event.returnValue = fs.readFileSync(dbPath, 'utf8');
      return;
    }
  } catch (e) {}
  event.returnValue = null;
});

ipcMain.on('db:save', (event, jsonString) => {
  try {
    const dbPath = getDbFilePath();
    const tmpPath = dbPath + '.tmp';
    fs.writeFileSync(tmpPath, jsonString, 'utf8');
    fs.renameSync(tmpPath, dbPath);
  } catch (e) {}
});

ipcMain.handle('db:backup', async (event, tag) => {
  return createBackupFile(tag || 'manual');
});

ipcMain.handle('db:openFolder', async () => {
  const dir = getDataDir();
  await shell.openPath(dir);
  return dir;
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    title: 'Smart Cashier',
    icon: path.join(__dirname, '..', 'icon.png'),
    backgroundColor: '#0f172a',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));

  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
