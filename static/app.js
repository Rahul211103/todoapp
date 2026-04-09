const API = "https://todoapp-backend-nl3u.onrender.com";

loadTasks();

async function loadTasks() {
  const res = await fetch(`${API}/tasks`);
  const tasks = await res.json();
  const list = document.getElementById("task-list");
  list.innerHTML = "";
  tasks.forEach(task => {
    const li = document.createElement("li");
    if (task.done) li.classList.add("done");
    li.innerHTML = `
      <input type="checkbox" ${task.done ? "checked" : ""}
             onchange="toggleTask('${task.id}')">
      <span>${task.title}</span>
      <button class="delete-btn" onclick="deleteTask('${task.id}')">Delete</button>
    `;
    list.appendChild(li);
  });
}

async function addTask() {
  const input = document.getElementById("task-input");
  const title = input.value.trim();
  if (!title) return;
  await fetch(`${API}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title })
  });
  input.value = "";
  loadTasks();
}

async function toggleTask(id) {
  await fetch(`${API}/tasks/${id}`, { method: "PUT" });
  loadTasks();
}

async function deleteTask(id) {
  await fetch(`${API}/tasks/${id}`, { method: "DELETE" });
  loadTasks();
}