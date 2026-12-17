import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Enable automatic Wayland/X11 Ozone backend selection on Linux before app is ready.
if (process.platform === 'linux') {
  if (
    !app.commandLine.hasSwitch('ozone-platform') &&
    !app.commandLine.hasSwitch('ozone-platform-hint') &&
    !process.env.ELECTRON_OZONE_PLATFORM_HINT
  ) {
    app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
  }
}

process.env.DIST = path.join(__dirname, '../dist');
process.env.VITE_PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(__dirname, '../public');

let win: BrowserWindow | null;
let staticServer: http.Server | null = null;
let staticServerUrl: string | null = null;

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
const PREFERRED_LOCAL_PORT = 47831;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function startStaticServer(distDir: string): Promise<string> {
  if (staticServerUrl) {
    return Promise.resolve(staticServerUrl);
  }

  const rootDir = path.resolve(distDir);
  const server = http.createServer(async (req, res) => {
    try {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const relativePath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      let filePath = path.resolve(rootDir, relativePath);

      if (!filePath.startsWith(rootDir + path.sep) && filePath !== rootDir) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      try {
        const stat = await fs.stat(filePath);
        if (stat.isDirectory()) {
          filePath = path.join(rootDir, 'index.html');
        }
      } catch {
        // SPA fallback for BrowserRouter routes
        filePath = path.join(rootDir, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      const data = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(500);
      res.end('Internal Server Error');
    }
  });

  staticServer = server;

  return new Promise((resolve, reject) => {
    const listenOnPort = (port: number) => {
      server.once('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE' && port !== 0) {
          listenOnPort(0);
        } else {
          reject(err);
        }
      });
      server.listen(port, '127.0.0.1', () => {
        const address = server.address();
        const boundPort = typeof address === 'object' && address ? address.port : port;
        staticServerUrl = `http://localhost:${boundPort}`;
        resolve(staticServerUrl);
      });
    };

    listenOnPort(PREFERRED_LOCAL_PORT);
  });
}

async function createWindow() {
  win = new BrowserWindow({
    width: 1100,
    height: 700,
    minWidth: 900,
    minHeight: 600,
    title: 'Auto Analytics',
    icon: path.join(process.env.VITE_PUBLIC!, 'logo.jpg'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.setMenuBarVisibility(false);

  win.webContents.on('did-create-window', (childWin) => {
    childWin.on('closed', () => {
      if (win && !win.isDestroyed()) {
        win.focus();
        win.webContents.focus();
        win.webContents.send('auth-popup-closed');
      }
    });
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    const url = await startStaticServer(process.env.DIST!);
    win.loadURL(url);
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
    win = null;
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('will-quit', () => {
  staticServer?.close();
  staticServer = null;
  staticServerUrl = null;
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  void createWindow();
});

ipcMain.handle('open-external', (_event, url: string) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    shell.openExternal(url);
  }
});
