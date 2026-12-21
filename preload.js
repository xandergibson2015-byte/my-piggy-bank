const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("piggyBank", {
  getData: () => ipcRenderer.invoke("piggy:get-data"),
  addTransaction: (details) => ipcRenderer.invoke("piggy:transaction", details),
  setGoal: (amountCents) => ipcRenderer.invoke("piggy:set-goal", amountCents),
  clearHistory: () => ipcRenderer.invoke("piggy:clear-history")
});