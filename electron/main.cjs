const {
  app,
  BrowserWindow,
  desktopCapturer,
  globalShortcut,
  ipcMain,
  session,
} = require("electron");
const fs = require("fs");
const http = require("http");
const net = require("net");
const path = require("path");
const { pathToFileURL } = require("url");

let mainWindow = null;

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 3000;
      server.close(() => resolve(port));
    });
  });
}

function loadOptionalEnvFile() {
  const candidates = [
    path.join(path.dirname(process.execPath), ".env"),
    path.join(app.getPath("userData"), ".env"),
    path.join(app.getAppPath(), ".env"),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      require("dotenv").config({ path: envPath });
      break;
    }
  }
}

function waitForServer(port, timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const ping = () => {
      const req = http.get(`http://127.0.0.1:${port}/api/providers`, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() - started > timeoutMs) {
          reject(new Error("Timed out waiting for local server."));
        } else {
          setTimeout(ping, 150);
        }
      });
    };
    ping();
  });
}

function applyStealthSettings(win, opts = {}) {
  if (!win || win.isDestroyed()) return;
  const contentProtection = opts.contentProtection !== false;
  const skipTaskbar = opts.skipTaskbar !== false;
  const alwaysOnTop = opts.alwaysOnTop !== false;
  const anonymousTitle = opts.anonymousTitle !== false;

  // Excludes window from Windows WDA_EXCLUDEFROMCAPTURE & macOS NSWindowSharingNone
  win.setContentProtection(contentProtection);
  // Hides window from taskbar and Alt+Tab task switcher
  win.setSkipTaskbar(skipTaskbar);
  // Floats cleanly above full-screen meetings without stealing focus when shown
  win.setAlwaysOnTop(alwaysOnTop, alwaysOnTop ? "screen-saver" : "normal");
  win.setTitle(anonymousTitle ? "" : "Cluely Open");
}

async function createDesktopWindow() {
  loadOptionalEnvFile();
  app.setName("System Audio Helper");

  const port = await getFreePort();
  const appRoot = app.getAppPath();

  process.env.NODE_ENV = "production";
  process.env.PORT = String(port);
  process.env.APP_DIST_DIR = path.join(appRoot, "dist");

  const serverEntry = path.join(appRoot, "dist-server", "server.mjs");
  await import(pathToFileURL(serverEntry).href);
  await waitForServer(port);

  // Enable screen & microphone permissions inside Electron desktop shell
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === "media" || permission === "display-capture");
  });

  session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ["screen", "window"],
      });
      // Exclude our own stealth window from captured sources if present
      const safeSource =
        sources.find(
          (s) => s.name && s.name !== "System Audio Helper" && s.name !== "Cluely Open"
        ) || sources[0];
      callback({ video: safeSource });
    } catch {
      callback({});
    }
  });

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 640,
    title: "",
    autoHideMenuBar: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  applyStealthSettings(mainWindow, {
    contentProtection: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    anonymousTitle: true,
  });

  ipcMain.handle("cluely:set-stealth", (_event, opts) => {
    applyStealthSettings(mainWindow, opts);
    return true;
  });

  ipcMain.handle("cluely:hide-window", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide();
    }
    return true;
  });

  // Global panic shortcut: Ctrl/Cmd + Shift + H hides or restores without stealing focus
  globalShortcut.register("CommandOrControl+Shift+H", () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.showInactive();
    }
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}`);
}

app.whenReady().then(createDesktopWindow).catch((err) => {
  console.error("Failed to launch desktop shell:", err);
  app.quit();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  session.defaultSession.clearCache().catch(() => {});
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
