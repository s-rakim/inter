const { app, BrowserWindow, desktopCapturer, session } = require("electron");
const fs = require("fs");
const http = require("http");
const net = require("net");
const path = require("path");
const { pathToFileURL } = require("url");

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
          reject(new Error("Timed out waiting for local Cluely server."));
        } else {
          setTimeout(ping, 150);
        }
      });
    };
    ping();
  });
}

async function createDesktopWindow() {
  loadOptionalEnvFile();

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
      callback({ video: sources[0] });
    } catch {
      callback({});
    }
  });

  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 640,
    title: "Cluely Open",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Undetectable window flag: excludes the Electron window from screen shares & captures
  win.setContentProtection(true);

  await win.loadURL(`http://127.0.0.1:${port}`);
}

app.whenReady().then(createDesktopWindow).catch((err) => {
  console.error("Failed to launch Cluely desktop:", err);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
