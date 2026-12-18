const alluser = document.querySelector(".container");
const logoutBtn = document.querySelector(".admin-logout-btn");
const auth = JSON.parse(localStorage.getItem("authLogin") || "null");

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

if (auth) {
  fetch("https://dummyjson.com/users")
    .then((res) => res.json())
    .then((data) => getUser(data.users))
    .catch(() => showToast("Foydalanuvchilarni yuklashda xatolik yuz berdi.", "error"));
} else {
  showModal({
    title: "Admin ruxsati talab qilinadi",
    message: "Admin panelga kirish uchun avval admin login bilan tizimga kiring.",
    confirmText: "Kirish sahifasiga o‘tish",
  }).then(() => {
    window.location.href = "../html/login.html";
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    const ok = await showModal({
      title: "Admin paneldan chiqish",
      message: "Admin sessiyasini yakunlaysizmi?",
      confirmText: "Chiqish",
      cancelText: "Bekor qilish",
      showCancel: true,
      danger: true,
    });
    if (!ok) return;
    localStorage.removeItem("authLogin");
    showToast("Admin paneldan chiqildi.", "success");
    setTimeout(() => {
      window.location.href = "../html/login.html";
    }, 800);
  });
}

function getUser(items) {
  if (!alluser || !Array.isArray(items)) return;
  alluser.innerHTML = "";

  items.forEach((i) => {
    const newUser = document.createElement("div");
    newUser.className = "user_card";
    const portraitDir = i.gender === "female" ? "women" : "men";
    newUser.innerHTML = `
      <a href="../html/admin%20single.html?user-id=${i.id}">
        <img src="https://randomuser.me/api/portraits/${portraitDir}/${i.id}.jpg" alt="${escapeHtml(i.firstName)}" class="all_img">
      </a>
      <div class="all_body">
        <h1 class="all_title">${escapeHtml(i.firstName)} ${escapeHtml(i.lastName || "")}</h1>
        <strong class="all_phone">${escapeHtml(i.phone)}</strong>
        <p class="all_email">${escapeHtml(i.email)}</p>
        <p class="all_gander">${escapeHtml(i.gender)}</p>
      </div>
    `;
    alluser.appendChild(newUser);
  });
}
