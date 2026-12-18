const id = new URLSearchParams(location.search).get("user-id");
const rasmi = document.querySelector(".all_img");
const ismi = document.querySelector(".all_title");
const telefon = document.querySelector(".all_phone");
const email = document.querySelector(".all_email");
const jinsi = document.querySelector(".all_gander");
const locationn = document.querySelector(".loacion__src");
const delet = document.querySelector(".delete-btn");

function getOneUser(person) {
  const lang = person.address?.coordinates?.lng ?? 0;
  const lat = person.address?.coordinates?.lat ?? 0;
  const portraitDir = person.gender === "female" ? "women" : "men";

  rasmi.src = `https://randomuser.me/api/portraits/${portraitDir}/${person.id}.jpg`;
  rasmi.alt = person.firstName || "Foydalanuvchi";
  ismi.textContent = `${person.firstName || ""} ${person.lastName || ""}`.trim();
  telefon.textContent = person.phone || "";
  email.textContent = person.email || "";
  jinsi.textContent = person.gender || "";
  locationn.src = `https://maps.google.com/maps?q=${lat},${lang}&z=15&output=embed`;
}

if (id) {
  fetch(`https://dummyjson.com/users/${id}`)
    .then((res) => res.json())
    .then((data) => getOneUser(data))
    .catch(() => showToast("Foydalanuvchi ma’lumotlarini yuklab bo‘lmadi.", "error"));
} else {
  showToast("Foydalanuvchi ID topilmadi.", "warning");
}

if (delet) {
  delet.addEventListener("click", async () => {
    if (!id) return;
    const confirmed = await showModal({
      title: "Foydalanuvchini o‘chirish",
      message: "Rostdan ham ushbu foydalanuvchini o‘chirmoqchimisiz?",
      confirmText: "Ha, o‘chirish",
      cancelText: "Bekor qilish",
      showCancel: true,
      danger: true,
    });
    if (!confirmed) return;

    fetch(`https://dummyjson.com/users/${id}`, {
      method: "DELETE",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.id) {
          showToast("Foydalanuvchi muvaffaqiyatli o‘chirildi!", "success");
          setTimeout(() => {
            window.location.href = "../html/admin.html";
          }, 1000);
        } else {
          showToast("O‘chirishda xatolik yuz berdi.", "error");
        }
      })
      .catch(() => showToast("Tizimda xatolik yuz berdi.", "error"));
  });
}
