const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

const dataFile = () => path.join(app.getPath("userData"), "piggy-bank-data.json");

function defaultData() {
  return { balanceCents: 0, goalCents: 0, transactions: [] };
}

function readData() {
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile(), "utf8"));
    return {
      balanceCents: Number.isSafeInteger(parsed.balanceCents) && parsed.balanceCents >= 0 ? parsed.balanceCents : 0,
      goalCents: Number.isSafeInteger(parsed.goalCents) && parsed.goalCents >= 0 ? parsed.goalCents : 0,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : []
    };
  } catch {
    return defaultData();
  }
}

function writeData(data) {
  const file = dataFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 760,
    minWidth: 720,
    minHeight: 620,
    backgroundColor: "#fff8fa",
    title: "My Piggy Bank",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.loadFile("index.html");
}

ipcMain.handle("piggy:get-data", () => readData());

ipcMain.handle("piggy:transaction", (_event, details) => {
  const data = readData();
  const amountCents = Number(details?.amountCents);
  const type = details?.type;
  const note = String(details?.note || "").trim().slice(0, 80);

  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    return { ok: false, error: "Enter an amount greater than $0.00." };
  }
  if (type !== "deposit" && type !== "withdrawal") {
    return { ok: false, error: "Choose a valid transaction type." };
  }
  if (type === "withdrawal" && amountCents > data.balanceCents) {
    return { ok: false, error: "You don't have enough money in your piggy bank for that withdrawal." };
  }

  data.balanceCents += type === "deposit" ? amountCents : -amountCents;
  data.transactions.unshift({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    amountCents,
    note: note || (type === "deposit" ? "Money added" : "Money withdrawn"),
    date: new Date().toISOString()
  });
  data.transactions = data.transactions.slice(0, 200);
  writeData(data);
  return { ok: true, data };
});

ipcMain.handle("piggy:set-goal", (_event, amountCents) => {
  if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
    return { ok: false, error: "Enter a valid savings goal." };
  }
  const data = readData();
  data.goalCents = amountCents;
  writeData(data);
  return { ok: true, data };
});

ipcMain.handle("piggy:clear-history", () => {
  const data = readData();
  data.transactions = [];
  writeData(data);
  return { ok: true, data };
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});