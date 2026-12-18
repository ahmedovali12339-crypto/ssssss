const ism = document.querySelector(".login_username");
const parol = document.querySelector(".login_password");
const btn = document.querySelector(".login_btn");
const form = document.querySelector(".login");

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const user = {
    username: ism.value.trim(),
    password: parol.value.trim(),
  };

  if (!user.username || !user.password) {
    showToast("Iltimos, login va parolni kiriting.", "warning");
    return;
  }

  if (user.username === "Muhammadali" && user.password === "Muhammadali10") {
    localStorage.setItem("authLogin", JSON.stringify(user));
    showToast("Admin panelga muvaffaqiyatli kirdingiz!", "success");
    setTimeout(() => {
      window.location.href = "../html/admin.html";
    }, 900);
    return;
  }

  btn.disabled = true;
  btn.textContent = "Tekshirilmoqda...";

  fetch("https://dummyjson.com/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: user.username,
      password: user.password,
    }),
  })
    .then((res) => res.json())
    .then((data) => authdata(data))
    .catch(() => {
      showToast("Server bilan bog‘lanishda xatolik yuz berdi.", "error");
    })
    .finally(() => {
      btn.disabled = false;
      btn.textContent = "Tizimga kirish";
    });
});

function authdata(item) {
  if (item && item.accessToken) {
    localStorage.setItem("auth", JSON.stringify(item.accessToken));
    showToast("Siz tizimga kirdingiz!", "success");
    setTimeout(() => {
      window.location.href = "../html/index.html";
    }, 900);
  } else {
    showToast("Login yoki parol noto‘g‘ri!", "error");
  }
}
