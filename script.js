/* TASKCAMPUS - Aplikasi manajemen tugas kuliah */
"use strict";

const $ = (id) => document.getElementById(id);
const taskForm = $("taskForm");
const taskList = $("taskList");
const searchInput = $("searchInput");
const taskName = $("taskName");
const courseName = $("courseName");
const taskDeadline = $("taskDeadline");
const taskPriority = $("taskPriority");
const taskNotes = $("taskNotes");
const sidebar = $("sidebar");
const menuToggle = $("menuToggle");
const sidebarOverlay = $("sidebarOverlay");
const navLinks = document.querySelectorAll(".nav-link");
const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function loadArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
let tasks = loadArray("taskCampus").map((task, index) => ({
  ...task,
  id: task.id ?? (Date.now() + index),
  name: task.name || "",
  course: task.course || "",
  deadline: task.deadline || "",
  priority: ["high", "medium", "low"].includes(task.priority) ? task.priority : "medium",
  notes: task.notes || "",
  done: Boolean(task.done),
  createdAt: task.createdAt || Date.now()
}));
let schedules = loadArray("taskCampusSchedules");
let editingTaskId = null;
let editingScheduleId = null;
let calendarDate = new Date();
let selectedCalendarDate = dateKey(new Date());

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function parseDate(value) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function isOverdue(task) {
  const due = parseDate(task.deadline);
  return Boolean(due && !task.done && due < startOfToday());
}
function daysUntil(task) {
  const due = parseDate(task.deadline);
  if (!due) return Infinity;
  return Math.round((due - startOfToday()) / 86400000);
}
function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString("id-ID", options) : "-";
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}
function saveTasks() {
  try {
    localStorage.setItem("taskCampus", JSON.stringify(tasks));
    return true;
  } catch (error) {
    alert("Data tugas gagal disimpan. Ruang penyimpanan browser mungkin penuh.");
    return false;
  }
}
function saveSchedules() {
  try {
    localStorage.setItem("taskCampusSchedules", JSON.stringify(schedules));
    return true;
  } catch {
    alert("Jadwal gagal disimpan.");
    return false;
  }
}
function priorityLabel(priority) {
  return ({ high: "Prioritas Tinggi", medium: "Prioritas Sedang", low: "Prioritas Rendah" })[priority] || "Prioritas Sedang";
}
function showDate() {
  $("todayText").textContent = new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
}
function openMenu() {
  sidebar.classList.add("open");
  sidebarOverlay.classList.add("show");
  document.body.classList.add("menu-open");
  menuToggle.setAttribute("aria-expanded", "true");
}
function closeMenu() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("show");
  document.body.classList.remove("menu-open");
  menuToggle.setAttribute("aria-expanded", "false");
}
menuToggle.addEventListener("click", openMenu);
$("closeMenuBtn").addEventListener("click", closeMenu);
sidebarOverlay.addEventListener("click", closeMenu);
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeMenu();
});

const sectionMeta = {
  dashboard: ["Dashboard", "Pantau semua aktivitas akademikmu."],
  "daftar-tugas": ["Tugas Saya", "Kelola tugas dan deadline perkuliahan."],
  kalender: ["Kalender", "Lihat jadwal deadline dalam tampilan bulanan."],
  jadwal: ["Jadwal Kuliah", "Susun jadwal perkuliahan mingguan."],
  notifikasi: ["Notifikasi", "Jangan sampai melewatkan deadline tugas."],
  pengaturan: ["Pengaturan", "Kelola preferensi dan data aplikasi."]
};
function navigateTo(section) {
  if (!sectionMeta[section]) section = "dashboard";
  document.querySelectorAll(".page-section").forEach(el => el.classList.toggle("hidden", el.id !== section));
  navLinks.forEach(link => link.classList.toggle("active", link.dataset.section === section));
  $("pageHeading").textContent = sectionMeta[section][0];
  $("pageSubtitle").textContent = sectionMeta[section][1];
  closeMenu();
  if (section === "kalender") renderCalendar();
  if (section === "notifikasi") renderNotifications();
  if (section === "jadwal") renderSchedules();
}
navLinks.forEach(link => link.addEventListener("click", event => {
  event.preventDefault();
  const section = link.dataset.section;
  history.replaceState(null, "", `#${section}`);
  navigateTo(section);
}));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => navigateTo(button.dataset.go)));

function renderTasks() {
  if (!taskList) return;
  const keyword = searchInput.value.toLowerCase().trim();
  const status = $("statusFilter").value;
  const priority = $("priorityFilter").value;
  const sort = $("sortTasks").value;

  let visible = tasks.filter(task => {
    const matchesText = [task.name, task.course, task.notes].some(value => String(value || "").toLowerCase().includes(keyword));
    const matchesStatus = status === "all" ||
      (status === "done" && task.done) ||
      (status === "pending" && !task.done && !isOverdue(task)) ||
      (status === "overdue" && isOverdue(task));
    const matchesPriority = priority === "all" || task.priority === priority;
    return matchesText && matchesStatus && matchesPriority;
  });

  visible.sort((a, b) => {
    if (sort === "priority") return ({ high: 0, medium: 1, low: 2 }[a.priority] - ({ high: 0, medium: 1, low: 2 }[b.priority])) || (a.deadline || "").localeCompare(b.deadline || "");
    if (sort === "newest") return (b.createdAt || b.id) - (a.createdAt || a.id);
    if (sort === "oldest") return (a.createdAt || a.id) - (b.createdAt || b.id);
    return (a.deadline || "9999-99-99").localeCompare(b.deadline || "9999-99-99");
  });

  const total = tasks.length;
  const completed = tasks.filter(task => task.done).length;
  const pending = total - completed;
  $("totalTasks").textContent = total;
  $("completedTasks").textContent = completed;
  $("pendingTasks").textContent = pending;
  const percent = total ? Math.round(completed / total * 100) : 0;
  $("progressPercent").textContent = `${percent}%`;
  $("progressText").textContent = total ? `${completed} dari ${total} tugas selesai` : "Belum ada tugas";
  $("progressFill").style.width = `${percent}%`;

  taskList.innerHTML = "";
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-message";
    empty.textContent = tasks.length ? "Tidak ada tugas yang cocok dengan pencarian atau filter." : "Belum ada tugas. Tambahkan tugas pertamamu!";
    taskList.appendChild(empty);
    renderDashboardExtras();
    updateNotificationCount();
    return;
  }

  visible.forEach(task => {
    const item = document.createElement("article");
    item.className = "task-item";
    const dueLabel = isOverdue(task) ? "Terlambat" : task.done ? "Selesai" : daysUntil(task) === 0 ? "Deadline hari ini" : daysUntil(task) === 1 ? "Besok" : "Deadline: " + formatDate(task.deadline);
    item.innerHTML = `
      <input class="task-check" type="checkbox" aria-label="Tandai tugas selesai" ${task.done ? "checked" : ""}>
      <div class="task-info ${task.done ? "completed" : ""}">
        <h4>${escapeHTML(task.name)}</h4>
        <p>${escapeHTML(task.course)} • ${escapeHTML(dueLabel)}</p>
        <span class="task-priority priority-${task.priority}">${priorityLabel(task.priority)}</span>
        ${task.notes ? `<p class="task-notes">Catatan: ${escapeHTML(task.notes)}</p>` : ""}
      </div>
      <span class="task-status ${task.done ? "done" : isOverdue(task) ? "late" : ""}">${task.done ? "Selesai" : isOverdue(task) ? "Terlambat" : "Belum selesai"}</span>
      <div class="task-actions"><button class="edit-button" type="button" title="Edit tugas" aria-label="Edit tugas">✎</button><button class="delete-button" type="button" title="Hapus tugas" aria-label="Hapus tugas">×</button></div>`;
    item.querySelector(".task-check").addEventListener("change", event => {
      task.done = event.target.checked;
      saveTasks();
      renderAll();
    });
    item.querySelector(".edit-button").addEventListener("click", () => editTask(task.id));
    item.querySelector(".delete-button").addEventListener("click", () => deleteTask(task.id));
    taskList.appendChild(item);
  });
  renderDashboardExtras();
  updateNotificationCount();
}
function renderDashboardExtras() {
  const upcoming = tasks.filter(task => !task.done && !isOverdue(task) && parseDate(task.deadline))
    .sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4);
  const container = $("upcomingTasks");
  container.innerHTML = "";
  if (!upcoming.length) {
    container.innerHTML = '<p class="empty-message">Tidak ada deadline mendatang.</p>';
    return;
  }
  upcoming.forEach(task => {
    const row = document.createElement("div");
    row.className = "upcoming-item";
    row.innerHTML = `<div><strong>${escapeHTML(task.name)}</strong><p>${escapeHTML(task.course)}</p></div><span>${formatDate(task.deadline, {day:"numeric",month:"short"})}</span>`;
    container.appendChild(row);
  });
}
function renderAll() {
  renderTasks();
  renderCalendar();
  renderNotifications();
  renderSchedules();
}

function openAddForm() {
  editingTaskId = null;
  taskForm.reset();
  $("formTitle").textContent = "Tambah Tugas Baru";
  $("submitTaskBtn").textContent = "Simpan Tugas";
  taskPriority.value = "medium";
  taskForm.classList.remove("hidden");
  taskName.focus();
  taskForm.scrollIntoView({ behavior: "smooth", block: "center" });
}
$("showFormBtn").addEventListener("click", openAddForm);
function resetTaskForm() {
  editingTaskId = null;
  taskForm.reset();
  taskForm.classList.add("hidden");
  $("formTitle").textContent = "Tambah Tugas Baru";
  $("submitTaskBtn").textContent = "Simpan Tugas";
}
$("cancelBtn").addEventListener("click", resetTaskForm);
function editTask(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  editingTaskId = id;
  taskName.value = task.name;
  courseName.value = task.course;
  taskDeadline.value = task.deadline;
  taskPriority.value = task.priority;
  taskNotes.value = task.notes || "";
  $("formTitle").textContent = "Edit Tugas";
  $("submitTaskBtn").textContent = "Simpan Perubahan";
  taskForm.classList.remove("hidden");
  taskForm.scrollIntoView({ behavior: "smooth", block: "center" });
  taskName.focus();
}
function deleteTask(id) {
  if (!confirm("Yakin ingin menghapus tugas ini?")) return;
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  renderAll();
}
taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = {
    name: taskName.value.trim(),
    course: courseName.value.trim(),
    deadline: taskDeadline.value,
    priority: taskPriority.value,
    notes: taskNotes.value.trim()
  };
  if (!data.name || !data.course || !data.deadline) return alert("Mohon lengkapi nama tugas, mata kuliah, dan deadline.");
  if (!["high", "medium", "low"].includes(data.priority)) return alert("Prioritas tidak valid.");
  if (editingTaskId !== null) {
    const task = tasks.find(item => item.id === editingTaskId);
    if (!task) return;
    Object.assign(task, data);
    alert("Tugas berhasil diperbarui.");
  } else {
    tasks.push({ id: Date.now(), ...data, done: false, createdAt: Date.now() });
    alert("Tugas berhasil ditambahkan.");
  }
  saveTasks();
  resetTaskForm();
  renderAll();
});
["searchInput", "statusFilter", "priorityFilter", "sortTasks"].forEach(id => $(id).addEventListener(id === "searchInput" ? "input" : "change", renderTasks));

/* Kalender bulanan */
function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  $("calendarTitle").textContent = `${monthNames[month]} ${year}`;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid = $("calendarGrid");
  grid.innerHTML = "";
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement("div");
    blank.className = "calendar-cell blank";
    grid.appendChild(blank);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const key = dateKey(new Date(year, month, day));
    const dayTasks = tasks.filter(task => task.deadline === key && !task.done);
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "calendar-cell" +
      (key === dateKey(new Date()) ? " today" : "") +
      (key === selectedCalendarDate ? " selected" : "") +
      (dayTasks.length ? " has-tasks" : "");
    cell.innerHTML = `<span>${day}</span>${dayTasks.length ? `<i>${dayTasks.length}</i>` : ""}`;
    cell.setAttribute("aria-label", `${day} ${monthNames[month]} ${year}${dayTasks.length ? `, ${dayTasks.length} deadline` : ""}`);
    cell.addEventListener("click", () => {
      selectedCalendarDate = key;
      renderCalendar();
      renderSelectedDateTasks();
    });
    grid.appendChild(cell);
  }
  renderSelectedDateTasks();
}
function renderSelectedDateTasks() {
  const date = parseDate(selectedCalendarDate);
  $("selectedDateTitle").textContent = date ? `Tugas pada ${date.toLocaleDateString("id-ID", {weekday:"long",day:"numeric",month:"long",year:"numeric"})}` : "Tugas pada tanggal terpilih";
  const box = $("selectedDateTasks");
  const matching = tasks.filter(task => task.deadline === selectedCalendarDate);
  box.innerHTML = "";
  if (!matching.length) {
    box.innerHTML = '<p class="empty-message">Tidak ada tugas pada tanggal ini.</p>';
    return;
  }
  matching.forEach(task => {
    const row = document.createElement("div");
    row.className = "selected-task";
    row.innerHTML = `<span class="mini-status ${task.done ? "done" : ""}"></span><div><strong>${escapeHTML(task.name)}</strong><p>${escapeHTML(task.course)} · ${task.done ? "Selesai" : "Belum selesai"}</p></div>`;
    box.appendChild(row);
  });
}
$("prevMonth").addEventListener("click", () => { calendarDate.setMonth(calendarDate.getMonth() - 1); renderCalendar(); });
$("nextMonth").addEventListener("click", () => { calendarDate.setMonth(calendarDate.getMonth() + 1); renderCalendar(); });
$("calendarTodayBtn").addEventListener("click", () => {
  calendarDate = new Date();
  selectedCalendarDate = dateKey(new Date());
  renderCalendar();
});

/* Jadwal kuliah mingguan */
const scheduleForm = $("scheduleForm");
function resetScheduleForm() {
  editingScheduleId = null;
  scheduleForm.reset();
  scheduleForm.classList.add("hidden");
  $("scheduleFormTitle").textContent = "Tambah Jadwal Kuliah";
  $("saveScheduleBtn").textContent = "Simpan Jadwal";
}
$("showScheduleFormBtn").addEventListener("click", () => {
  editingScheduleId = null;
  scheduleForm.reset();
  $("scheduleFormTitle").textContent = "Tambah Jadwal Kuliah";
  $("saveScheduleBtn").textContent = "Simpan Jadwal";
  scheduleForm.classList.remove("hidden");
  $("scheduleCourse").focus();
});
$("cancelScheduleBtn").addEventListener("click", resetScheduleForm);
scheduleForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = {
    course: $("scheduleCourse").value.trim(),
    day: $("scheduleDay").value,
    start: $("scheduleStart").value,
    end: $("scheduleEnd").value,
    room: $("scheduleRoom").value.trim(),
    lecturer: $("scheduleLecturer").value.trim()
  };
  if (!data.course || !data.start || !data.end) return alert("Lengkapi nama mata kuliah dan jam kuliah.");
  if (data.end <= data.start) return alert("Jam selesai harus setelah jam mulai.");
  if (editingScheduleId !== null) {
    const item = schedules.find(x => x.id === editingScheduleId);
    if (item) Object.assign(item, data);
  } else {
    schedules.push({ id: Date.now(), ...data });
  }
  saveSchedules();
  resetScheduleForm();
  renderSchedules();
});
function renderSchedules() {
  const box = $("scheduleList");
  if (!box) return;
  box.innerHTML = "";
  const sorted = [...schedules].sort((a, b) => dayNames.indexOf(a.day) - dayNames.indexOf(b.day) || a.start.localeCompare(b.start));
  if (!sorted.length) {
    box.innerHTML = '<p class="empty-message">Belum ada jadwal kuliah. Tambahkan jadwal pertamamu.</p>';
    return;
  }
  dayNames.forEach(day => {
    const items = sorted.filter(item => item.day === day);
    if (!items.length) return;
    const group = document.createElement("div");
    group.className = "schedule-day";
    group.innerHTML = `<h3>${day}</h3>`;
    items.forEach(item => {
      const card = document.createElement("div");
      card.className = "schedule-item";
      card.innerHTML = `<div class="schedule-time">${escapeHTML(item.start)}<span>—</span>${escapeHTML(item.end)}</div><div class="schedule-details"><strong>${escapeHTML(item.course)}</strong><p>${[item.room, item.lecturer].filter(Boolean).map(escapeHTML).join(" · ") || "Detail belum ditambahkan"}</p></div><div class="task-actions"><button class="edit-button" type="button" aria-label="Edit jadwal">✎</button><button class="delete-button" type="button" aria-label="Hapus jadwal">×</button></div>`;
      card.querySelector(".edit-button").addEventListener("click", () => {
        editingScheduleId = item.id;
        $("scheduleCourse").value = item.course;
        $("scheduleDay").value = item.day;
        $("scheduleStart").value = item.start;
        $("scheduleEnd").value = item.end;
        $("scheduleRoom").value = item.room || "";
        $("scheduleLecturer").value = item.lecturer || "";
        $("scheduleFormTitle").textContent = "Edit Jadwal Kuliah";
        $("saveScheduleBtn").textContent = "Simpan Perubahan";
        scheduleForm.classList.remove("hidden");
        scheduleForm.scrollIntoView({behavior:"smooth",block:"center"});
      });
      card.querySelector(".delete-button").addEventListener("click", () => {
        if (!confirm(`Hapus jadwal ${item.course}?`)) return;
        schedules = schedules.filter(x => x.id !== item.id);
        saveSchedules();
        renderSchedules();
      });
      group.appendChild(card);
    });
    box.appendChild(group);
  });
}

/* Notifikasi deadline */
function getNotifications() {
  const notices = [];
  tasks.filter(task => !task.done).forEach(task => {
    const days = daysUntil(task);
    if (days < 0) notices.push({ type: "overdue", task, message: `Terlambat ${Math.abs(days)} hari` });
    else if (days === 0) notices.push({ type: "today", task, message: "Deadline hari ini" });
    else if (days <= 3) notices.push({ type: "soon", task, message: days === 1 ? "Deadline besok" : `Deadline ${days} hari lagi` });
  });
  return notices.sort((a, b) => a.task.deadline.localeCompare(b.task.deadline));
}
function renderNotifications() {
  const box = $("notificationList");
  if (!box) return;
  const notices = getNotifications();
  box.innerHTML = "";
  if (!notices.length) {
    box.innerHTML = '<p class="empty-message">Aman! Tidak ada deadline mendesak saat ini.</p>';
  } else {
    notices.forEach(notice => {
      const item = document.createElement("div");
      item.className = `notification-item ${notice.type}`;
      item.innerHTML = `<span class="notification-symbol">${notice.type === "overdue" ? "!" : "◷"}</span><div><strong>${escapeHTML(notice.task.name)}</strong><p>${escapeHTML(notice.task.course)} · ${escapeHTML(notice.message)} · ${formatDate(notice.task.deadline)}</p></div>`;
      box.appendChild(item);
    });
  }
  updateNotificationCount();
}
function updateNotificationCount() {
  const count = getNotifications().length;
  const badge = $("navNotificationCount");
  badge.textContent = count;
  badge.classList.toggle("hidden", count === 0);
}
$("refreshNotificationsBtn").addEventListener("click", renderNotifications);
$("requestNotificationBtn").addEventListener("click", async () => {
  if (!("Notification" in window)) return alert("Browser ini tidak mendukung notifikasi.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return alert("Izin notifikasi tidak diberikan.");
  alert("Notifikasi browser diaktifkan. Pengingat akan dicek selama halaman TaskCampus terbuka.");
  checkBrowserNotifications();
});
function checkBrowserNotifications() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const today = dateKey(new Date());
  const sentKey = `taskCampusNotice-${today}`;
  let sent = [];
  try { sent = JSON.parse(sessionStorage.getItem(sentKey)) || []; } catch {}
  getNotifications().forEach(notice => {
    const key = `${notice.task.id}-${notice.type}`;
    if (sent.includes(key)) return;
    new Notification("TaskCampus — Pengingat Tugas", {
      body: `${notice.task.name}: ${notice.message}. Deadline ${formatDate(notice.task.deadline)}.`
    });
    sent.push(key);
  });
  sessionStorage.setItem(sentKey, JSON.stringify(sent));
}

/* Pengaturan, backup, dan pemulihan */
function applyTheme(theme) {
  document.body.classList.toggle("dark-mode", theme === "dark");
  $("themeToggle").textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem("taskCampusTheme", theme);
}
function toggleTheme() {
  applyTheme(document.body.classList.contains("dark-mode") ? "light" : "dark");
}
$("themeToggle").addEventListener("click", toggleTheme);
$("settingsThemeBtn").addEventListener("click", toggleTheme);
applyTheme(localStorage.getItem("taskCampusTheme") === "dark" ? "dark" : "light");

$("exportBtn").addEventListener("click", () => {
  const backup = {
    app: "TaskCampus",
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    schedules
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `TaskCampus-backup-${dateKey(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
});
$("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.schedules)) {
      throw new Error("Format backup tidak sesuai.");
    }
    if (!confirm("Impor backup akan mengganti daftar tugas dan jadwal saat ini. Lanjutkan?")) return;
    tasks = data.tasks.map((task, index) => ({
      id: task.id ?? Date.now() + index,
      name: String(task.name || ""),
      course: String(task.course || ""),
      deadline: String(task.deadline || ""),
      priority: ["high", "medium", "low"].includes(task.priority) ? task.priority : "medium",
      notes: String(task.notes || ""),
      done: Boolean(task.done),
      createdAt: task.createdAt || Date.now()
    }));
    schedules = data.schedules.map((item, index) => ({ ...item, id: item.id ?? Date.now() + index }));
    saveTasks();
    saveSchedules();
    renderAll();
    alert("Backup berhasil dipulihkan.");
  } catch (error) {
    alert(`Gagal mengimpor file: ${error.message}`);
  } finally {
    event.target.value = "";
  }
});
$("clearDataBtn").addEventListener("click", () => {
  if (!confirm("PERINGATAN: semua tugas dan jadwal akan dihapus dari browser ini. Pastikan kamu sudah membuat backup jika diperlukan. Lanjutkan?")) return;
  tasks = [];
  schedules = [];
  saveTasks();
  saveSchedules();
  renderAll();
  alert("Seluruh data TaskCampus di browser ini telah dihapus.");
});

/* Inisialisasi */
function renderInitialSection() {
  const requested = location.hash.replace("#", "");
  navigateTo(sectionMeta[requested] ? requested : "dashboard");
}
showDate();
renderAll();
renderInitialSection();
checkBrowserNotifications();
setInterval(checkBrowserNotifications, 60000);
