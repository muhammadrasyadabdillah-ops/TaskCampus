
// MENGAMBIL ELEMEN HTML
const taskForm = document.getElementById("taskForm");
const showFormBtn = document.getElementById("showFormBtn");
const cancelBtn = document.getElementById("cancelBtn");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const closeMenuBtn = document.getElementById("closeMenuBtn");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const navLinks = document.querySelectorAll(".nav-link");

// MENGAMBIL DATA DARI LOCAL STORAGE
let tasks = [];

try {
  tasks = JSON.parse(localStorage.getItem("taskCampus")) || [];
} catch (error) {
  tasks = [];
}

// MENU HAMBURGER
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

// Menutup menu dengan tombol Escape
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

// MENAMPILKAN TANGGAL HARI INI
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

// MENYIMPAN DATA TUGAS
function saveTasks() {
  try {
    localStorage.setItem("taskCampus", JSON.stringify(tasks));
  } catch (error) {
    alert("Data gagal disimpan. Periksa penyimpanan browser kamu.");
  }
}

// MENGUBAH FORMAT TANGGAL
function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

// MENAMPILKAN TUGAS
function renderTasks() {
  taskList.innerHTML = "";

  const keyword = searchInput.value.toLowerCase().trim();

  const filteredTasks = tasks.filter(task =>
    task.name.toLowerCase().includes(keyword) ||
    task.course.toLowerCase().includes(keyword)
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

    const taskName = document.createElement("h4");
    taskName.textContent = task.name;

    const taskDetail = document.createElement("p");
    taskDetail.textContent =
      task.course + " • Deadline: " + formatDate(task.deadline);

    info.appendChild(taskName);
    info.appendChild(taskDetail);

    // Status tugas
    const status = document.createElement("span");

    status.className = task.done
      ? "task-status done"
      : "task-status";

    status.textContent = task.done
      ? "Selesai"
      : "Belum selesai";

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

    item.appendChild(checkbox);
    item.appendChild(info);
    item.appendChild(status);
    item.appendChild(deleteBtn);

    taskList.appendChild(item);
  });
}

// MEMBUKA FORM TAMBAH TUGAS
showFormBtn.addEventListener("click", () => {
  taskForm.classList.remove("hidden");

  document.getElementById("taskName").focus();

  taskForm.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
});

// MENUTUP FORM
cancelBtn.addEventListener("click", () => {
  taskForm.classList.add("hidden");
  taskForm.reset();
});

// MENAMBAHKAN TUGAS BARU
taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("taskName").value.trim();
  const course = document.getElementById("courseName").value.trim();
  const deadline = document.getElementById("taskDeadline").value;

  if (!name || !course || !deadline) {
    alert("Mohon lengkapi semua data tugas.");
    return;
  }

  const newTask = {
    id: Date.now(),
    name: name,
    course: course,
    deadline: deadline,
    done: false
  };

  tasks.push(newTask);

  saveTasks();
  renderTasks();

  taskForm.reset();
  taskForm.classList.add("hidden");

  alert("Tugas berhasil ditambahkan!");
});

// FITUR PENCARIAN
searchInput.addEventListener("input", renderTasks);

// JALANKAN SAAT WEBSITE DIBUKA
showDate();
renderTasks();

// Dark Mode Theme
const themeToggle = document.getElementById("themeToggle");

// Mengambil tema yang tersimpan
const savedTheme = localStorage.getItem("taskCampusTheme");

// Mengatur tema saat website dibuka
if (savedTheme === "dark") {
    document.body.classList.add("dark-mode");
    themeToggle.textContent = "☀️";
} else {
    document.body.classList.remove("dark-mode");
    themeToggle.textContent = "🌙";
}

// Mengganti tema ketika tombol diklik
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