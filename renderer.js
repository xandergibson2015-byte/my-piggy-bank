const money = (cents) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const byId = (id) => document.getElementById(id);
let appData = { balanceCents: 0, goalCents: 0, transactions: [] };

function showMessage(message, success = false) {
  const el = byId("message");
  el.textContent = message;
  el.className = success ? "message success" : "message";
  window.clearTimeout(showMessage.timer);
  showMessage.timer = window.setTimeout(() => { el.textContent = ""; }, 3500);
}

function render() {
  byId("balance").textContent = money(appData.balanceCents);
  const goal = appData.goalCents;
  if (goal > 0) {
    const percent = Math.min(100, Math.round((appData.balanceCents / goal) * 100));
    byId("goal-amount").textContent = `${money(appData.balanceCents)} of ${money(goal)}`;
    byId("goal-caption").textContent = appData.balanceCents >= goal ? "You reached your savings goal! Great job!" : `${money(goal - appData.balanceCents)} left to reach your goal.`;
    byId("goal-percent").textContent = `${percent}%`;
    byId("progress-fill").style.width = `${percent}%`;
  } else {
    byId("goal-amount").textContent = "No goal set yet";
    byId("goal-caption").textContent = "Choose a goal to track your progress.";
    byId("goal-percent").textContent = "—";
    byId("progress-fill").style.width = "0%";
  }

  const list = byId("transaction-list");
  byId("transaction-count").textContent = `${appData.transactions.length} transaction${appData.transactions.length === 1 ? "" : "s"}`;
  if (!appData.transactions.length) {
    list.innerHTML = '<div class="empty-state"><span>🐽</span><strong>Your piggy bank is waiting!</strong><p>Add your first deposit to get started.</p></div>';
    return;
  }
  list.replaceChildren();
  for (const tx of appData.transactions) {
    const row = document.createElement("div");
    row.className = "transaction";
    const icon = document.createElement("div");
    icon.className = `transaction-icon ${tx.type}`;
    icon.textContent = tx.type === "deposit" ? "＋" : "−";
    const info = document.createElement("div");
    info.className = "transaction-info";
    const note = document.createElement("div");
    note.className = "transaction-note";
    note.textContent = tx.note;
    const date = document.createElement("div");
    date.className = "transaction-date";
    date.textContent = new Date(tx.date).toLocaleString();
    info.append(note, date);
    const amount = document.createElement("div");
    amount.className = `transaction-amount ${tx.type}`;
    amount.textContent = `${tx.type === "deposit" ? "+" : "−"}${money(tx.amountCents)}`;
    row.append(icon, info, amount);
    list.append(row);
  }
}

function amountToCents(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const cents = Math.round(amount * 100);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

async function submitTransaction(event, type) {
  event.preventDefault();
  const prefix = type === "deposit" ? "deposit" : "withdraw";
  const amountCents = amountToCents(byId(`${prefix}-amount`).value);
  if (amountCents === null) {
    showMessage("Please enter a valid amount greater than $0.00.");
    return;
  }
  const result = await window.piggyBank.addTransaction({
    type,
    amountCents,
    note: byId(`${prefix}-note`).value
  });
  if (!result.ok) {
    showMessage(result.error);
    return;
  }
  appData = result.data;
  render();
  byId(`${prefix}-amount`).value = "";
  byId(`${prefix}-note`).value = "";
  showMessage(type === "deposit" ? "Money added to your piggy bank!" : "Withdrawal recorded.", true);
}

byId("deposit-form").addEventListener("submit", (event) => submitTransaction(event, "deposit"));
byId("withdraw-form").addEventListener("submit", (event) => submitTransaction(event, "withdrawal"));

byId("edit-goal").addEventListener("click", async () => {
  const current = appData.goalCents ? (appData.goalCents / 100).toFixed(2) : "";
  const answer = window.prompt("What is your savings goal in dollars? Enter 0 to clear your goal.", current);
  if (answer === null) return;
  const amount = Number(answer);
  if (!Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(Math.round(amount * 100))) {
    showMessage("Please enter a valid goal amount.");
    return;
  }
  const result = await window.piggyBank.setGoal(Math.round(amount * 100));
  if (!result.ok) {
    showMessage(result.error);
    return;
  }
  appData = result.data;
  render();
  showMessage(amount === 0 ? "Savings goal cleared." : "Savings goal updated!", true);
});


byId("clear-history").addEventListener("click", async () => {
  if (appData.transactions.length === 0) {
    showMessage("There is no transaction history to clear.");
    return;
  }

  const confirmed = window.confirm(
    "Are you sure you want to clear your entire transaction history? This cannot be undone."
  );

  if (!confirmed) return;

  const result = await window.piggyBank.clearHistory();

  if (!result.ok) {
    showMessage("Unable to clear transaction history.");
    return;
  }

  appData = result.data;
  render();
  showMessage("Transaction history cleared successfully!", true);
});

(async function init() {
  appData = await window.piggyBank.getData();
  render();
})();