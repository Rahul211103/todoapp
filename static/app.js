const API = "http://localhost:8000";

let allTasks = [];
let currentFilter = "all";

// Auto-display today's date in the header
const today = new Date();
document.getElementById("today-date").textContent = today.toLocaleDateString("en-IN", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

// Streak logic (stored in localStorage)
let streakData = JSON.parse(localStorage.getItem("streakData") || '{"count":0,"days":[]}');
const todayStr = today.toISOString().split("T")[0];

function updateStreak() {
  const hasDoneToday = allTasks.some(t => t.done);
  if (hasDoneToday && !streakData.days.includes(todayStr)) {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yStr = yesterday.toISOString().split("T")[0];
    streakData.count = streakData.days.includes(yStr) ? streakData.count + 1 : 1;
    streakData.days.push(todayStr);
    streakData.days = streakData.days.slice(-30);
    localStorage.setItem("streakData", JSON.stringify(streakData));
  }

  document.getElementById("streak-count").textContent =
    streakData.count + (streakData.count === 1 ? " day streak" : " day streak");

  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const dotsEl = document.getElementById("streak-dots");
  dotsEl.innerHTML = "";
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split("T")[0];
    const dayIdx = (d.getDay() + 6) % 7;
    const dot = document.createElement("div");
    dot.className = "dot" + (streakData.days.includes(ds) ? " dot-done" : "") + (ds === todayStr ? " dot-today" : "");
    dot.title = ds;
    dot.textContent = days[dayIdx];
    dotsEl.appendChild(dot);
  }
}

function updateProgress() {
  const done = allTasks.filter(t => t.done).length;
  const total = allTasks.length;
  document.getElementById("progress-label").textContent = `${done} / ${total} done`;
  document.getElementById("progress-fill").style.width = total ? Math.round(done / total * 100) + "%" : "0%";
}

function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderTasks();
}

function renderTasks() {
  let tasks = allTasks;
  if (currentFilter === "active") tasks = allTasks.filter(t => !t.done);
  else if (currentFilter === "done") tasks = allTasks.filter(t => t.done);

  const list = document.getElementById("task-list");
  list.innerHTML = "";

  if (tasks.length === 0) {
    list.innerHTML = '<li class="empty-state">No tasks here yet</li>';
    updateProgress();
    updateStreak();
    return;
  }

  tasks.forEach(task => {
    const li = document.createElement("li");
    if (task.done) li.classList.add("done");

    const priorityClass = "badge-" + (task.priority || "medium");
    const priorityLabel = (task.priority || "medium").charAt(0).toUpperCase() + (task.priority || "medium").slice(1);

    const dateLabel = task.createdDate
      ? new Date(task.createdDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : "";

    li.innerHTML = `
      <input type="checkbox" ${task.done ? "checked" : ""} onchange="toggleTask('${task.id}')">
      <div class="task-body">
        <span class="task-title">${task.title}</span>
        <div class="task-meta">
          <span class="badge ${priorityClass}">${priorityLabel}</span>
          ${dateLabel ? `<span class="date-chip">Added ${dateLabel}</span>` : ""}
        </div>
      </div>
      <button class="delete-btn" onclick="deleteTask('${task.id}')">Delete</button>
    `;
    list.appendChild(li);
  });

  updateProgress();
  updateStreak();
}

// Load tasks once on page load
async function loadTasks() {
  const res = await fetch(`${API}/tasks`);
  allTasks = await res.json();
  renderTasks();
}

// OPTIMISTIC ADD — show instantly, sync in background
async function addTask() {
  const input = document.getElementById("task-input");
  const title = input.value.trim();
  if (!title) return;
  const priority = document.getElementById("priority-sel").value;

  // 1. Create a temporary task and show it immediately
  const tempId = "temp_" + Date.now();
  const tempTask = { id: tempId, title, done: false, priority, createdDate: todayStr };
  allTasks.push(tempTask);
  input.value = "";
  renderTasks();

  // 2. Send to backend in background, replace temp with real task
  try {
    const res = await fetch(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, priority })
    });
    const saved = await res.json();
    allTasks = allTasks.map(t => t.id === tempId ? saved : t);
    renderTasks();
  } catch (e) {
    console.error("Add failed, keeping local task:", e);
  }
}

// OPTIMISTIC TOGGLE — flip instantly, sync in background
async function toggleTask(id) {
  allTasks = allTasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
  renderTasks();

  try {
    await fetch(`${API}/tasks/${id}`, { method: "PUT" });
  } catch (e) {
    // Roll back on failure
    allTasks = allTasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
    renderTasks();
  }
}

// OPTIMISTIC DELETE — remove instantly, sync in background
async function deleteTask(id) {
  const removed = allTasks.find(t => t.id === id);
  allTasks = allTasks.filter(t => t.id !== id);
  renderTasks();

  try {
    await fetch(`${API}/tasks/${id}`, { method: "DELETE" });
  } catch (e) {
    // Roll back on failure
    allTasks.push(removed);
    renderTasks();
  }
}

loadTasks();