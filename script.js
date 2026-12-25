// Mengambil Elemen HTML
const taskForm = document.getElementById("taskForm");
const showFormBtn = document.getElementById("showFormBtn");
const cancelBtn = document.getElementById("cancelBtn");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");

const taskName = document.getElementById("taskName");
const courseName = document.getElementById("courseName");
const taskDeadline = document.getElementById("taskDeadline");
const taskPriority = document.getElementById("taskPriority");
const taskNotes = document.getElementById("taskNotes");

const formTitle = document.getElementById("formTitle");
const submitTaskBtn = document.getElementById("submitTaskBtn");

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const closeMenuBtn = document.getElementById("closeMenuBtn");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const navLinks = document.querySelectorAll(".nav-link");

// Mengambil data localStorage
let tasks = [];
let editingTaskId = null;

try {
  const savedTasks = JSON.parse(localStorage.getItem("taskCampus"));

  if (Array.isArray(savedTasks)) {
    tasks = savedTasks;
  }
} catch (error) {
  tasks = [];
}

// Menyesuaikan data tugas lama
// agar tetap bisa digunakan dengan fitur baru.

tasks = tasks.map(task => ({
  ...task,
  done: Boolean(task.done),
  priority: task.priority || "medium",
  notes: task.notes || ""
}));
// Menu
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
closeMenuBtn.addEventListener("click", closeMenu);
sidebarOverlay.addEventListener("click", closeMenu);

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeMenu();
  }
});

// Navigasi menu
navLinks.forEach(link => {
  link.addEventListener("click", () => {
    navLinks.forEach(item => item.classList.remove("active"));
    link.classList.add("active");
    closeMenu();
  });
});
// Menampilan tanggal hari ini
function showDate() {
  const now = new Date();

  document.getElementById("todayText").textContent =
    now.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });

  document.getElementById("calendarDay").textContent =
    now.getDate();

  document.getElementById("calendarMonth").textContent =
    now.toLocaleDateString("id-ID", {
      month: "long"
    });

  document.getElementById("calendarYear").textContent =
    now.getFullYear();
}
// Menyimpan data
function saveTasks() {
  try {
    localStorage.setItem("taskCampus", JSON.stringify(tasks));
  } catch (error) {
    alert("Data gagal disimpan. Periksa penyimpanan browser kamu.");
  }
}
// Format Tanggal
function formatDate(date) {
  if (!date) return "-";

  const dateObject = new Date(date + "T00:00:00");

  if (Number.isNaN(dateObject.getTime())) {
    return "-";
  }

  return dateObject.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}
// Label
function getPriorityLabel(priority) {
  const priorities = {
    high: "Prioritas Tinggi",
    medium: "Prioritas Sedang",
    low: "Prioritas Rendah"
  };

  return priorities[priority] || "Prioritas Sedang";
}
// Menampilkan Tugas
function renderTasks() {
  taskList.innerHTML = "";

  const keyword = searchInput.value.toLowerCase().trim();

  const filteredTasks = tasks.filter(task =>
    (task.name || "").toLowerCase().includes(keyword) ||
    (task.course || "").toLowerCase().includes(keyword) ||
    (task.notes || "").toLowerCase().includes(keyword)
  );

  // Menghitung jumlah tugas
  const total = tasks.length;
  const completed = tasks.filter(task => task.done).length;
  const pending = total - completed;

  document.getElementById("totalTasks").textContent = total;
  document.getElementById("completedTasks").textContent = completed;
  document.getElementById("pendingTasks").textContent = pending;

  // Jika tugas tidak ditemukan
  if (filteredTasks.length === 0) {
    const emptyMessage = document.createElement("div");
    emptyMessage.className = "empty-message";

    emptyMessage.textContent = keyword
      ? "Tugas yang kamu cari tidak ditemukan."
      : "Belum ada tugas. Yuk, tambahkan tugas pertamamu!";

    taskList.appendChild(emptyMessage);
    return;
  }

  // Menampilkan setiap tugas
  filteredTasks.forEach(task => {
    const item = document.createElement("div");
    item.className = "task-item";

    // Checkbox tugas
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", "Tandai tugas selesai");

    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    // Informasi tugas
    const info = document.createElement("div");

    info.className = task.done
      ? "task-info completed"
      : "task-info";

    const name = document.createElement("h4");
    name.textContent = task.name;

    const detail = document.createElement("p");
    detail.textContent =
      task.course + " • Deadline: " + formatDate(task.deadline);

    // Label prioritas
    const priority = document.createElement("span");

    const priorityValue = ["high", "medium", "low"].includes(task.priority)
      ? task.priority
      : "medium";

    priority.className = "task-priority priority-" + priorityValue;
    priority.textContent = getPriorityLabel(priorityValue);

    info.appendChild(name);
    info.appendChild(detail);
    info.appendChild(priority);

    // Catatan tugas
    if (task.notes) {
      const notes = document.createElement("p");
      notes.className = "task-notes";
      notes.textContent = "Catatan: " + task.notes;

      info.appendChild(notes);
    }

    // Status tugas
    const status = document.createElement("span");

    status.className = task.done
      ? "task-status done"
      : "task-status";

    status.textContent = task.done
      ? "Selesai"
      : "Belum selesai";

    // Area tombol edit dan hapus
    const actions = document.createElement("div");
    actions.className = "task-actions";

    // Tombol edit
    const editBtn = document.createElement("button");

    editBtn.className = "edit-button";
    editBtn.textContent = "✎";
    editBtn.title = "Edit tugas";
    editBtn.setAttribute("aria-label", "Edit tugas");

    editBtn.addEventListener("click", () => {
      editTask(task.id);
    });

    // Tombol hapus
    const deleteBtn = document.createElement("button");

    deleteBtn.className = "delete-button";
    deleteBtn.textContent = "×";
    deleteBtn.title = "Hapus tugas";
    deleteBtn.setAttribute("aria-label", "Hapus tugas");

    deleteBtn.addEventListener("click", () => {
      const confirmDelete = confirm(
        "Yakin ingin menghapus tugas ini?"
      );

      if (confirmDelete) {
        tasks = tasks.filter(item => item.id !== task.id);
        saveTasks();
        renderTasks();
      }
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    item.appendChild(checkbox);
    item.appendChild(info);
    item.appendChild(status);
    item.appendChild(actions);

    taskList.appendChild(item);
  });
}
// Membuka Form
function openAddForm() {
  editingTaskId = null;

  taskForm.reset();

  formTitle.textContent = "Tambah Tugas Baru";
  submitTaskBtn.textContent = "Simpan Tugas";

  taskPriority.value = "medium";

  taskForm.classList.remove("hidden");

  taskName.focus();

  taskForm.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

showFormBtn.addEventListener("click", openAddForm);
// Fitur edit Tugas
function editTask(id) {
  const task = tasks.find(item => item.id === id);

  if (!task) return;

  editingTaskId = id;

  taskName.value = task.name;
  courseName.value = task.course;
  taskDeadline.value = task.deadline;
  taskPriority.value = task.priority || "medium";
  taskNotes.value = task.notes || "";

  formTitle.textContent = "Edit Tugas";
  submitTaskBtn.textContent = "Simpan Perubahan";

  taskForm.classList.remove("hidden");

  taskForm.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  taskName.focus();
}

// MENUTUP FORM

cancelBtn.addEventListener("click", () => {
  editingTaskId = null;

  taskForm.reset();
  taskForm.classList.add("hidden");

  formTitle.textContent = "Tambah Tugas Baru";
  submitTaskBtn.textContent = "Simpan Tugas";
});

// MENAMBAHKAN DAN MENGEDIT TUGAS

taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = taskName.value.trim();
  const course = courseName.value.trim();
  const deadline = taskDeadline.value;
  const priority = taskPriority.value;
  const notes = taskNotes.value.trim();

  if (!name || !course || !deadline) {
    alert("Mohon lengkapi semua data tugas.");
    return;
  }

  if (!["high", "medium", "low"].includes(priority)) {
    alert("Pilih prioritas tugas yang benar.");
    return;
  }

  // Jika sedang mengedit tugas
  if (editingTaskId !== null) {
    const task = tasks.find(item => item.id === editingTaskId);

    if (!task) return;

    task.name = name;
    task.course = course;
    task.deadline = deadline;
    task.priority = priority;
    task.notes = notes;

    alert("Tugas berhasil diperbarui!");
  }

  // Jika menambahkan tugas baru
  else {
    const newTask = {
      id: Date.now(),
      name: name,
      course: course,
      deadline: deadline,
      priority: priority,
      notes: notes,
      done: false
    };

    tasks.push(newTask);

    alert("Tugas berhasil ditambahkan!");
  }

  saveTasks();
  renderTasks();

  editingTaskId = null;

  taskForm.reset();
  taskForm.classList.add("hidden");

  formTitle.textContent = "Tambah Tugas Baru";
  submitTaskBtn.textContent = "Simpan Tugas";
});

// FITUR PENCARIAN

searchInput.addEventListener("input", renderTasks);

// DARK MODE

const themeToggle = document.getElementById("themeToggle");

const savedTheme = localStorage.getItem("taskCampusTheme");

if (savedTheme === "dark") {
  document.body.classList.add("dark-mode");
  themeToggle.textContent = "☀️";
} else {
  document.body.classList.remove("dark-mode");
  themeToggle.textContent = "🌙";
}

themeToggle.addEventListener("click", function () {
  document.body.classList.toggle("dark-mode");

  if (document.body.classList.contains("dark-mode")) {
    themeToggle.textContent = "☀️";
    localStorage.setItem("taskCampusTheme", "dark");
  } else {
    themeToggle.textContent = "🌙";
    localStorage.setItem("taskCampusTheme", "light");
  }
});

showDate();
renderTasks();