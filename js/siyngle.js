const id = new URLSearchParams(location.search).get("card-id");

const img = document.querySelector(".singe_img");
const thumbsEl = document.querySelector("#singleThumbs");
const title = document.querySelector(".single_title");
const metaEl = document.querySelector("#singleMeta");
const price = document.querySelector("._single_price");
const text = document.querySelector(".single_tarif");
const allcoments = document.querySelector(".coment_div");
const inp_comment = document.querySelector(".add_comment");
const btn_comment1 = document.querySelector(".btn_cancel");
const btn_comment2 = document.querySelector(".btn_add-cooment");

let currentProduct = null;

function getSingleData(item) {
  currentProduct = item;
  if (img) {
    img.src = item.thumbnail;
    img.alt = item.title || "Mahsulot";
  }
  if (title) title.textContent = item.title;
  if (price) price.textContent = `$${item.price}`;
  if (text) text.textContent = item.description;

  if (metaEl) {
    const badges = [
      item.category ? `🏷️ ${item.category}` : null,
      item.brand ? `🏢 ${item.brand}` : null,
      item.rating ? `⭐ ${item.rating}` : null,
      typeof item.stock === "number" ? `📦 Ombor: ${item.stock} ta` : null,
    ].filter(Boolean);
    metaEl.innerHTML = badges
      .map(
        (b) =>
          `<span style="padding:4px 10px;border-radius:999px;background:#eef2ff;color:#4f46e5;font-size:12px;font-weight:600;">${escapeHtml(b)}</span>`
      )
      .join("");
  }

  if (thumbsEl && Array.isArray(item.images) && item.images.length > 1) {
    thumbsEl.innerHTML = item.images
      .slice(0, 5)
      .map(
        (src, idx) =>
          `<img src="${escapeHtml(src)}" alt="Rasm ${idx + 1}" data-thumb="${escapeHtml(src)}" style="width:56px;height:56px;object-fit:cover;border-radius:10px;border:2px solid ${idx === 0 ? "#4f46e5" : "transparent"};cursor:pointer;background:#f8fafc;">`
      )
      .join("");
    thumbsEl.querySelectorAll("[data-thumb]").forEach((t) => {
      t.addEventListener("click", () => {
        img.src = t.dataset.thumb;
        thumbsEl.querySelectorAll("[data-thumb]").forEach((x) => (x.style.borderColor = "transparent"));
        t.style.borderColor = "#4f46e5";
      });
    });
  }
}

if (id) {
  fetch(`https://dummyjson.com/products/${id}`)
    .then((res) => res.json())
    .then((data) => getSingleData(data))
    .catch(() => showToast("Mahsulot ma’lumotini yuklab bo‘lmadi.", "error"));
} else {
  showToast("Mahsulot ID topilmadi.", "warning");
}

function createCommentElement(comment) {
  const wrap = document.createElement("div");
  const likesCount = Number(comment.likes ?? 0);
  const authorName = comment.user?.fullName || "Mehmon";

  wrap.innerHTML = `
    <div class="com">
      <div class="prafile">
        <i class="fa-solid fa-user"></i>
        <h1>${escapeHtml(authorName)}</h1>
      </div>
      <p>${escapeHtml(comment.body)}</p>
      <i class="fa-regular fa-thumbs-up" role="button" title="Yoqdi" style="cursor:pointer;"></i>
      <span class="like-count">${likesCount}</span>
      <i class="fa-regular fa-thumbs-down" role="button" title="Yoqmadi" style="cursor:pointer;margin-left:8px;"></i>
    </div>
  `;

  const likeBtn = wrap.querySelector(".fa-thumbs-up");
  const dislikeBtn = wrap.querySelector(".fa-thumbs-down");
  const countEl = wrap.querySelector(".like-count");
  let voted = null;

  likeBtn.addEventListener("click", () => {
    if (voted === "up") return;
    voted = "up";
    countEl.textContent = String(Number(countEl.textContent) + 1);
    likeBtn.style.color = "#16a34a";
    dislikeBtn.style.color = "";
  });

  dislikeBtn.addEventListener("click", () => {
    if (voted === "down") return;
    if (voted === "up") {
      countEl.textContent = String(Math.max(0, Number(countEl.textContent) - 1));
    }
    voted = "down";
    dislikeBtn.style.color = "#dc2626";
    likeBtn.style.color = "";
  });

  return wrap;
}

function getallcoments(comments) {
  if (!allcoments) return;
  allcoments.innerHTML = "";
  comments.slice(0, 5).forEach((comment) => {
    allcoments.appendChild(createCommentElement(comment));
  });
}

fetch("https://dummyjson.com/comments")
  .then((res) => res.json())
  .then((data) => getallcoments(data.comments || []))
  .catch(() => showToast("Izohlarni yuklashda xatolik yuz berdi.", "error"));

if (btn_comment1) {
  btn_comment1.addEventListener("click", () => {
    inp_comment.value = "";
    inp_comment.focus();
    showToast("Izoh bekor qilindi.", "info");
  });
}

if (btn_comment2) {
  btn_comment2.addEventListener("click", () => {
    const bodyText = inp_comment.value.trim();
    if (!bodyText) {
      showToast("Iltimos, avval izoh matnini yozing.", "warning");
      inp_comment.focus();
      return;
    }

    btn_comment2.disabled = true;
    fetch("https://dummyjson.com/comments/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        body: bodyText,
        postId: 3,
        userId: 5,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        allcoments.prepend(createCommentElement(data));
        inp_comment.value = "";
        showToast("Izohingiz qo‘shildi!", "success");
      })
      .catch(() => showToast("Izoh yuborishda xatolik yuz berdi.", "error"))
      .finally(() => {
        btn_comment2.disabled = false;
      });
  });
}
