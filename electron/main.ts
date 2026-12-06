import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env.DIST = path.join(__dirname, '../dist');
process.env.VITE_PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(__dirname, '../public');

let win: BrowserWindow | null;

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Auto Analytics Pro',
    icon: path.join(process.env.VITE_PUBLIC!, 'logo.jpg'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.setMenuBarVisibility(false);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(process.env.DIST!, 'index.html'));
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

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
});

function buildAuthHtml(firebaseConfig: Record<string, string>): string {
  const safeConfig = JSON.stringify(firebaseConfig);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Auto Analytics Pro - Google Sign-In</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0b1120; color: #f8fafc; display: flex; min-height: 100vh; align-items: center; justify-content: center; }
    .card { background: #131c31; border: 1px solid #23304c; border-radius: 18px; padding: 32px; max-width: 380px; width: 90%; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.4); }
    h2 { margin: 0 0 8px 0; font-size: 22px; }
    p { margin: 0 0 20px 0; color: #94a3b8; font-size: 14px; }
    button { width: 100%; padding: 12px 18px; border-radius: 9999px; border: none; background: #3b5998; color: #fff; font-size: 15px; font-weight: 600; cursor: pointer; }
    button:hover { background: #2d477d; }
    .err { color: #fca5a5; background: rgba(220,38,38,0.16); border: 1px solid rgba(220,38,38,0.35); padding: 10px; border-radius: 10px; font-size: 13px; margin-bottom: 14px; display: none; }
  </style>
  <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js"></script>
</head>
<body>
  <div class="card">
    <h2>Auto Analytics Pro</h2>
    <p id="status">Opening Google Sign-In...</p>
    <div id="err" class="err"></div>
    <button id="btn" onclick="startAuth()">Continue with Google</button>
  </div>
  <script>
    firebase.initializeApp(${safeConfig});
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    async function startAuth() {
      const errEl = document.getElementById('err');
      const statusEl = document.getElementById('status');
      errEl.style.display = 'none';
      statusEl.textContent = 'Waiting for Google Sign-In...';
      try {
        const result = await firebase.auth().signInWithPopup(provider);
        const cred = firebase.auth.GoogleAuthProvider.credentialFromResult(result);
        if (!cred || !cred.idToken) {
          throw new Error('No Google ID token returned.');
        }
        await fetch('/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: cred.idToken, accessToken: cred.accessToken || '' })
        });
        statusEl.textContent = 'Signed in! You can close this tab and return to Auto Analytics Pro.';
        document.getElementById('btn').style.display = 'none';
        setTimeout(() => window.close(), 1200);
      } catch (e) {
        statusEl.textContent = 'Click below to sign in with Google.';
        errEl.textContent = e && e.message ? e.message : 'Sign-in failed.';
        errEl.style.display = 'block';
      }
    }

    startAuth();
  </script>
</body>
</html>`;
}

ipcMain.handle('open-external', (_event, url: string) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    shell.openExternal(url);
  }
});

ipcMain.handle('google-auth', (_event, firebaseConfig: Record<string, string>) => {
  return new Promise<{ idToken: string; accessToken: string }>((resolve, reject) => {
    let settled = false;
    const server = http.createServer((req, res) => {
      if (req.method === 'GET' && req.url?.startsWith('/start')) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(buildAuthHtml(firebaseConfig));
        return;
      }

      if (req.method === 'POST' && req.url === '/callback') {
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            server.close();
            if (win) {
              if (win.isMinimized()) win.restore();
              win.show();
              win.focus();
            }
            try {
              const parsed = JSON.parse(body);
              resolve({ idToken: parsed.idToken, accessToken: parsed.accessToken || '' });
            } catch {
              reject(new Error('Invalid auth callback payload.'));
            }
          }
        });
        return;
      }

      res.writeHead(404);
      res.end();
    });

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        server.close();
        reject(new Error('Google Sign-In timed out.'));
      }
    }, 180_000);

    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        settled = true;
        clearTimeout(timer);
        server.close();
        reject(new Error('Failed to start local auth server.'));
        return;
      }
      shell.openExternal(`http://localhost:${address.port}/start`);
    });
  });
});
