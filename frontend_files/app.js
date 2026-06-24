/* ── CONFIG ─────────────────────────────────────────────────────────────── */
const API = "http://localhost:5000";

/* ── ÉTAT ───────────────────────────────────────────────────────────────── */
let token    = localStorage.getItem("tm_token") || null;
let username = localStorage.getItem("tm_username") || null;
let tasks    = [];

/* ── UTILITAIRES ─────────────────────────────────────────────────────────── */
const $  = id => document.getElementById(id);
const show = el => el.classList.remove("hidden");
const hide = el => el.classList.add("hidden");

async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Erreur serveur");
  return data;
}

/* ── AUTHENTIFICATION ────────────────────────────────────────────────────── */
let authMode = "login"; // "login" | "register"

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    authMode = tab.dataset.tab;
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    $("auth-submit").textContent = authMode === "login" ? "Se connecter" : "Créer un compte";
    $("auth-error").classList.add("hidden");
  });
});

$("auth-form").addEventListener("submit", async e => {
  e.preventDefault();
  const uname = $("username").value.trim();
  const pwd   = $("password").value.trim();
  const errEl = $("auth-error");
  hide(errEl);

  try {
    if (authMode === "register") {
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({ username: uname, password: pwd }),
      });
      // Auto-login après inscription
    }
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: uname, password: pwd }),
    });
    token    = data.token;
    username = data.username;
    localStorage.setItem("tm_token", token);
    localStorage.setItem("tm_username", username);
    enterApp();
  } catch (err) {
    errEl.textContent = err.message;
    show(errEl);
  }
});

/* ── NAVIGATION ──────────────────────────────────────────────────────────── */
function enterApp() {
  hide($("auth-screen"));
  show($("app-screen"));
  $("nav-username").textContent = `👤 ${username}`;
  loadTasks();
}

function logout() {
  token    = null;
  username = null;
  localStorage.removeItem("tm_token");
  localStorage.removeItem("tm_username");
  hide($("app-screen"));
  show($("auth-screen"));
  $("auth-form").reset();
}

$("logout-btn").addEventListener("click", logout);

// Démarrage : si token présent, aller directement à l'app
if (token) {
  enterApp();
} else {
  show($("auth-screen"));
}

/* ── TÂCHES : CHARGEMENT ─────────────────────────────────────────────────── */
async function loadTasks() {
  const status   = $("filter-status").value;
  const priority = $("filter-priority").value;
  const params   = new URLSearchParams();
  if (status)   params.set("status", status);
  if (priority) params.set("priority", priority);

  try {
    tasks = await apiFetch(`/tasks?${params}`);
    renderTasks();
    renderStats();
  } catch (err) {
    if (err.message.includes("token") || err.message.includes("401")) logout();
  }
}

$("filter-status").addEventListener("change", loadTasks);
$("filter-priority").addEventListener("change", loadTasks);

/* ── TÂCHES : RENDU ──────────────────────────────────────────────────────── */
const STATUS_LABELS   = { todo: "À faire", in_progress: "En cours", done: "Terminé" };
const PRIORITY_LABELS = { low: "Basse", medium: "Moyenne", high: "Haute" };

function renderTasks() {
  const list = $("tasks-list");
  list.innerHTML = "";

  if (tasks.length === 0) {
    show($("empty-msg"));
    return;
  }
  hide($("empty-msg"));

  tasks.forEach(task => {
    const card = document.createElement("div");
    card.className = `task-card${task.status === "done" ? " done" : ""}`;
    card.innerHTML = `
      <div class="task-check ${task.status === "done" ? "checked" : ""}"
           data-id="${task.id}" title="Marquer comme terminé"></div>
      <div class="task-body">
        <div class="task-title">${escHtml(task.title)}</div>
        ${task.description ? `<div class="task-desc">${escHtml(task.description)}</div>` : ""}
        <div class="task-meta">
          <span class="badge ${statusBadge(task.status)}">${STATUS_LABELS[task.status]}</span>
          <span class="badge ${priorityBadge(task.priority)}">${PRIORITY_LABELS[task.priority]}</span>
          ${task.due_date ? `<span class="badge badge-date">📅 ${formatDate(task.due_date)}</span>` : ""}
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-icon edit" data-id="${task.id}" title="Modifier">✏️</button>
        <button class="btn-icon delete" data-id="${task.id}" title="Supprimer">🗑️</button>
      </div>
    `;
    list.appendChild(card);
  });

  // Events sur les cartes
  list.querySelectorAll(".task-check").forEach(el => {
    el.addEventListener("click", () => toggleDone(+el.dataset.id));
  });
  list.querySelectorAll(".btn-icon.edit").forEach(el => {
    el.addEventListener("click", () => openEditModal(+el.dataset.id));
  });
  list.querySelectorAll(".btn-icon.delete").forEach(el => {
    el.addEventListener("click", () => deleteTask(+el.dataset.id));
  });
}

function renderStats() {
  $("stat-total").textContent      = tasks.length;
  // On recharge sans filtre pour avoir les vraies stats globales
  apiFetch("/tasks").then(all => {
    $("stat-total").textContent      = all.length;
    $("stat-todo").textContent       = all.filter(t => t.status === "todo").length;
    $("stat-inprogress").textContent = all.filter(t => t.status === "in_progress").length;
    $("stat-done").textContent       = all.filter(t => t.status === "done").length;
  }).catch(() => {});
}

/* ── TÂCHES : ACTIONS ────────────────────────────────────────────────────── */
async function toggleDone(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  const newStatus = task.status === "done" ? "todo" : "done";
  try {
    await apiFetch(`/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status: newStatus }),
    });
    loadTasks();
  } catch (err) { alert(err.message); }
}

async function deleteTask(id) {
  if (!confirm("Supprimer cette tâche ?")) return;
  try {
    await apiFetch(`/tasks/${id}`, { method: "DELETE" });
    loadTasks();
  } catch (err) { alert(err.message); }
}

/* ── MODAL ───────────────────────────────────────────────────────────────── */
function openModal(title = "Nouvelle tâche") {
  $("modal-title").textContent = title;
  show($("modal-overlay"));
}

function closeModal() {
  hide($("modal-overlay"));
  $("task-form").reset();
  $("task-id").value = "";
  $("task-submit").textContent = "Créer";
  hide($("task-error"));
}

$("new-task-btn").addEventListener("click", () => {
  $("task-id").value = "";
  $("task-submit").textContent = "Créer";
  openModal("Nouvelle tâche");
});
$("modal-close").addEventListener("click", closeModal);
$("modal-cancel").addEventListener("click", closeModal);
$("modal-overlay").addEventListener("click", e => {
  if (e.target === $("modal-overlay")) closeModal();
});

function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  $("task-id").value       = task.id;
  $("task-title").value    = task.title;
  $("task-desc").value     = task.description || "";
  $("task-status").value   = task.status;
  $("task-priority").value = task.priority;
  $("task-due").value      = task.due_date || "";
  $("task-submit").textContent = "Enregistrer";
  openModal("Modifier la tâche");
}

$("task-form").addEventListener("submit", async e => {
  e.preventDefault();
  const errEl = $("task-error");
  hide(errEl);

  const id       = $("task-id").value;
  const payload  = {
    title:       $("task-title").value.trim(),
    description: $("task-desc").value.trim(),
    status:      $("task-status").value,
    priority:    $("task-priority").value,
    due_date:    $("task-due").value || null,
  };

  try {
    if (id) {
      await apiFetch(`/tasks/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await apiFetch("/tasks", { method: "POST", body: JSON.stringify(payload) });
    }
    closeModal();
    loadTasks();
  } catch (err) {
    errEl.textContent = err.message;
    show(errEl);
  }
});

/* ── HELPERS ─────────────────────────────────────────────────────────────── */
function escHtml(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
function statusBadge(s) {
  return { todo: "badge-todo", in_progress: "badge-progress", done: "badge-done" }[s] || "badge-todo";
}
function priorityBadge(p) {
  return { high: "badge-high", medium: "badge-medium", low: "badge-low" }[p] || "badge-medium";
}
function formatDate(d) {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}
