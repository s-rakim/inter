const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("cluelyDesktop", {
  isDesktop: true,
  setStealthSettings: (opts) => ipcRenderer.invoke("cluely:set-stealth", opts),
  hideWindow: () => ipcRenderer.invoke("cluely:hide-window"),
});
