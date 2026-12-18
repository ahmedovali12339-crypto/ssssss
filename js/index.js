const quti = document.querySelector("#contaner");
const qidiruv = document.querySelector(".search");
const sorted = document.querySelector("#select");
const categorySelect = document.querySelector("#categorySelect");
const logout = document.querySelector(".sign");

const auth = localStorage.getItem("auth");
const WISHLIST_KEY = "v_shop_wishlist";

let allProducts = [];
let showWishlistOnly = false;

function getWishlist() {
  try {
    return JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveWishlist(ids) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
}

function toggleWishlist(id) {
  const list = getWishlist();
  const exists = list.includes(id);
  const next = exists ? list.filter((x) => x !== id) : [...list, id];
  saveWishlist(next);
  showToast(exists ? "Sevimlilardan olib tashlandi." : "Sevimlilarga qo‘shildi!", exists ? "info" : "success");
  applyFiltersAndRender();
}

function wordcut(item, len) {
  if (!item) return "";
  return item.length > len ? `${item.slice(0, len)}...` : item;
}

function showSkeletons() {
  if (!quti) return;
  quti.innerHTML = Array.from({ length: 8 })
    .map(() => `<div class="skeleton-card" aria-hidden="true"></div>`)
    .join("");
}

function openProductModal(product) {
  showModal({
    title: product.title,
    html: `
      <img class="ui-modal-product-img" src="${escapeHtml(product.thumbnail)}" alt="${escapeHtml(product.title)}" />
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <div class="ui-modal-price" style="margin-bottom:0;">$${escapeHtml(product.price)}</div>
        <span style="font-size:13px;font-weight:600;color:#d97706;">⭐ ${escapeHtml(product.rating ?? "4.8")} • ${escapeHtml(product.category || "")}</span>
      </div>
      <p>${escapeHtml(product.description)}</p>
    `,
    confirmText: "Batafsil sahifaga o‘tish",
    cancelText: "Yopish",
    showCancel: true,
  }).then((confirmed) => {
    if (confirmed) {
      window.location.href = `./single.html?card-id=${product.id}`;
    }
  });
}

function populateCategories(products) {
  if (!categorySelect) return;
  const cats = [...new Set(products.map((p) => p.category).filter(Boolean))];
  const current = categorySelect.value;
  categorySelect.innerHTML = `<option value="">Barcha kategoriyalar</option>` +
    cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c.charAt(0).toUpperCase() + c.slice(1))}</option>`).join("");
  if (cats.includes(current)) categorySelect.value = current;
}

function applyFiltersAndRender() {
  let list = [...allProducts];
  const cat = categorySelect ? categorySelect.value : "";
  if (cat) list = list.filter((p) => p.category === cat);

  if (showWishlistOnly) {
    const wishIds = getWishlist();
    list = list.filter((p) => wishIds.includes(p.id));
  }
  getData(list);
}

function getData(items) {
  if (!quti) return;
  quti.innerHTML = "";

  if (!items || items.length === 0) {
    quti.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#64748b;padding:42px;font-size:15px;">Mos mahsulot topilmadi.</p>`;
    return;
  }

  const wishIds = getWishlist();

  items.forEach((i) => {
    const isWished = wishIds.includes(i.id);
    const newDiv = document.createElement("div");
    newDiv.className = "div";
    newDiv.innerHTML = `
      <div class="div_meta_row">
        <span class="div_cat">${escapeHtml(i.category || "Mahsulot")}</span>
        <button type="button" class="div_wish" title="Sevimlilarga" aria-label="Sevimlilarga">${isWished ? "❤️" : "🤍"}</button>
      </div>
      <a href="./single.html?card-id=${i.id}" class="div_link">
        <img class="div_img" src="${escapeHtml(i.thumbnail)}" alt="${escapeHtml(i.title)}">
        <h1 class="div_title">${escapeHtml(wordcut(i.title, 20))}</h1>
        <div class="div_price_row">
          <strong class="div_price">$${escapeHtml(i.price)}</strong>
          <span class="div_rating">⭐ ${escapeHtml(i.rating ?? "4.8")}</span>
        </div>
        <p class="div_desc">${escapeHtml(wordcut(i.description, 88))}</p>
      </a>
      <div class="div_actions" style="grid-template-columns: 1fr;">
        <button type="button" class="div_btn">Tez ko‘rish</button>
      </div>
    `;
    newDiv.querySelector(".div_wish").addEventListener("click", () => toggleWishlist(i.id));
    newDiv.querySelector(".div_btn").addEventListener("click", () => openProductModal(i));
    quti.appendChild(newDiv);
  });
}

saveWishlist(getWishlist());

if (auth) {
  logout.textContent = "Chiqish";
  showSkeletons();
  fetch("https://dummyjson.com/products?limit=30")
    .then((res) => res.json())
    .then((data) => {
      allProducts = data.products || [];
      populateCategories(allProducts);
      applyFiltersAndRender();
    })
    .catch(() => showToast("Mahsulotlarni yuklashda xatolik yuz berdi.", "error"));
} else {
  logout.textContent = "Kirish";
  showModal({
    title: "Ro‘yxatdan o‘tish talab qilinadi",
    message: "Do‘kondan foydalanish uchun avval tizimga kiring.",
    confirmText: "Kirish sahifasiga o‘tish",
  }).then(() => {
    window.location.href = "../html/login.html";
  });
}

if (qidiruv) {
  let searchTimer = null;
  qidiruv.addEventListener("keyup", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const q = encodeURIComponent(e.target.value.trim());
      showSkeletons();
      fetch(`https://dummyjson.com/products/search?q=${q}`)
        .then((res) => res.json())
        .then((data) => {
          allProducts = data.products || [];
          applyFiltersAndRender();
        })
        .catch(() => showToast("Qidiruvda xatolik yuz berdi.", "error"));
    }, 250);
  });
}

if (sorted) {
  sorted.addEventListener("change", (e) => {
    const url = e.target.value
      ? `https://dummyjson.com/products?sortBy=price&order=${e.target.value}&limit=30`
      : "https://dummyjson.com/products?limit=30";

    showSkeletons();
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        allProducts = data.products || [];
        applyFiltersAndRender();
      })
      .catch(() => showToast("Saralashda xatolik yuz berdi.", "error"));
  });
}

if (categorySelect) {
  categorySelect.addEventListener("change", applyFiltersAndRender);
}

if (logout) {
  logout.addEventListener("click", async () => {
    if (!localStorage.getItem("auth")) {
      window.location.href = "../html/login.html";
      return;
    }
    const ok = await showModal({
      title: "Tizimdan chiqish",
      message: "Rostdan ham tizimdan chiqmoqchimisiz?",
      confirmText: "Ha, chiqish",
      cancelText: "Qolish",
      showCancel: true,
      danger: true,
    });
    if (!ok) return;

    localStorage.removeItem("auth");
    showToast("Siz tizimdan chiqdingiz.", "success");
    setTimeout(() => {
      window.location.href = "../html/login.html";
    }, 900);
  });
}
