/* Shared Toast, Modal & Shopping Cart Drawer helpers */
(function () {
    let toastContainer = null;
    let modalBackdrop = null;
    let activeResolve = null;

    function escapeHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }
    window.escapeHtml = escapeHtml;

    function ensureToastContainer() {
        if (!toastContainer) {
            toastContainer = document.createElement("div");
            toastContainer.className = "ui-toast-container";
            toastContainer.setAttribute("aria-live", "polite");
            document.body.appendChild(toastContainer);
        }
        return toastContainer;
    }

    window.showToast = function (message, type = "info", duration = 3000) {
        const container = ensureToastContainer();
        const toast = document.createElement("div");
        toast.className = `ui-toast ui-toast--${type}`;
        const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
        toast.textContent = `${icons[type] || "ℹ️"} ${message}`;
        container.appendChild(toast);

        requestAnimationFrame(() => toast.classList.add("show"));
        setTimeout(() => {
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 240);
        }, duration);
    };

    function closeModal(result) {
        if (!modalBackdrop) return;
        modalBackdrop.classList.remove("open");
        if (activeResolve) {
            const resolve = activeResolve;
            activeResolve = null;
            resolve(result);
        }
    }
    window.closeUiModal = closeModal;

    function ensureModal() {
        if (modalBackdrop) return modalBackdrop;
        modalBackdrop = document.createElement("div");
        modalBackdrop.className = "ui-modal-backdrop";
        modalBackdrop.innerHTML = `
            <div class="ui-modal" role="dialog" aria-modal="true" aria-labelledby="uiModalTitle">
                <button type="button" class="ui-modal-close" aria-label="Yopish">✕</button>
                <h2 class="ui-modal-title" id="uiModalTitle"></h2>
                <div class="ui-modal-body" id="uiModalBody"></div>
                <div class="ui-modal-actions" id="uiModalActions"></div>
            </div>
        `;
        document.body.appendChild(modalBackdrop);

        modalBackdrop.addEventListener("click", (e) => {
            if (e.target === modalBackdrop) closeModal(false);
        });
        modalBackdrop.querySelector(".ui-modal-close").addEventListener("click", () => closeModal(false));
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && modalBackdrop.classList.contains("open")) {
                closeModal(false);
            }
        });
        return modalBackdrop;
    }

    window.showModal = function ({
        title = "Xabar",
        message = "",
        html = "",
        confirmText = "OK",
        cancelText = "Bekor qilish",
        showCancel = false,
        danger = false,
    } = {}) {
        const backdrop = ensureModal();
        const titleEl = backdrop.querySelector("#uiModalTitle");
        const bodyEl = backdrop.querySelector("#uiModalBody");
        const actionsEl = backdrop.querySelector("#uiModalActions");

        titleEl.textContent = title;
        if (html) {
            bodyEl.innerHTML = html;
        } else {
            bodyEl.textContent = message;
        }

        actionsEl.innerHTML = "";
        if (showCancel) {
            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "ui-btn ui-btn-secondary";
            cancelBtn.textContent = cancelText;
            cancelBtn.addEventListener("click", () => closeModal(false));
            actionsEl.appendChild(cancelBtn);
        }

        const confirmBtn = document.createElement("button");
        confirmBtn.type = "button";
        confirmBtn.className = `ui-btn ${danger ? "ui-btn-danger" : "ui-btn-primary"}`;
        confirmBtn.textContent = confirmText;
        confirmBtn.addEventListener("click", () => closeModal(true));
        actionsEl.appendChild(confirmBtn);

        backdrop.classList.add("open");
        confirmBtn.focus();

        return new Promise((resolve) => {
            activeResolve = resolve;
        });
    };

    // -----------------------------------------------------------------------
    // Persistent Shopping Cart + Slide-over Drawer
    // -----------------------------------------------------------------------
    const CART_KEY = "v_shop_cart";
    let cartBackdrop = null;

    function getCart() {
        try {
            return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
        } catch {
            return [];
        }
    }

    function saveCart(items) {
        localStorage.setItem(CART_KEY, JSON.stringify(items));
        updateCartBadges();
    }

    function updateCartBadges() {
        const count = getCart().reduce((sum, it) => sum + (it.qty || 1), 0);
        document.querySelectorAll("[data-cart-count]").forEach((el) => {
            el.textContent = String(count);
        });
    }

    function renderCartDrawer() {
        if (!cartBackdrop) return;
        const itemsEl = cartBackdrop.querySelector(".ui-cart-items");
        const totalEl = cartBackdrop.querySelector("[data-cart-total]");
        const items = getCart();

        if (!items.length) {
            itemsEl.innerHTML = `<p style="text-align:center;color:#64748b;padding:40px 10px;">Savatingiz hozircha bo‘sh.</p>`;
            totalEl.textContent = "$0.00";
            return;
        }

        let total = 0;
        itemsEl.innerHTML = items
            .map((it) => {
                total += Number(it.price) * Number(it.qty);
                return `
                    <div class="ui-cart-item" data-id="${it.id}">
                        <img src="${escapeHtml(it.thumbnail)}" alt="${escapeHtml(it.title)}" />
                        <div class="ui-cart-item-info">
                            <div class="ui-cart-item-title">${escapeHtml(it.title)}</div>
                            <div class="ui-cart-item-price">$${(Number(it.price) * Number(it.qty)).toFixed(2)}</div>
                        </div>
                        <div class="ui-cart-qty">
                            <button type="button" data-act="dec" aria-label="Kamaytirish">−</button>
                            <span>${it.qty}</span>
                            <button type="button" data-act="inc" aria-label="Oshirish">+</button>
                            <button type="button" data-act="del" aria-label="O‘chirish" style="color:#dc2626;">✕</button>
                        </div>
                    </div>
                `;
            })
            .join("");

        totalEl.textContent = `$${total.toFixed(2)}`;

        itemsEl.querySelectorAll(".ui-cart-item").forEach((row) => {
            const id = Number(row.dataset.id);
            row.querySelector('[data-act="inc"]').addEventListener("click", () => {
                const list = getCart();
                const found = list.find((x) => x.id === id);
                if (found) found.qty += 1;
                saveCart(list);
                renderCartDrawer();
            });
            row.querySelector('[data-act="dec"]').addEventListener("click", () => {
                let list = getCart();
                const found = list.find((x) => x.id === id);
                if (found) {
                    found.qty -= 1;
                    if (found.qty <= 0) list = list.filter((x) => x.id !== id);
                }
                saveCart(list);
                renderCartDrawer();
            });
            row.querySelector('[data-act="del"]').addEventListener("click", () => {
                saveCart(getCart().filter((x) => x.id !== id));
                renderCartDrawer();
            });
        });
    }

    function openCartDrawer() {
        if (!cartBackdrop) {
            cartBackdrop = document.createElement("div");
            cartBackdrop.className = "ui-cart-backdrop";
            cartBackdrop.innerHTML = `
                <aside class="ui-cart-drawer" aria-label="Savat">
                    <div class="ui-cart-header">
                        <h2>🛒 Savatingiz</h2>
                        <button type="button" class="ui-modal-close" style="position:static;" aria-label="Yopish">✕</button>
                    </div>
                    <div class="ui-cart-items"></div>
                    <div class="ui-cart-footer">
                        <div class="ui-cart-total">
                            <span>Jami:</span>
                            <span data-cart-total>$0.00</span>
                        </div>
                        <button type="button" class="ui-btn ui-btn-primary" data-cart-checkout>Buyurtma berish</button>
                    </div>
                </aside>
            `;
            document.body.appendChild(cartBackdrop);

            cartBackdrop.addEventListener("click", (e) => {
                if (e.target === cartBackdrop) cartBackdrop.classList.remove("open");
            });
            cartBackdrop.querySelector(".ui-modal-close").addEventListener("click", () => {
                cartBackdrop.classList.remove("open");
            });
            cartBackdrop.querySelector("[data-cart-checkout]").addEventListener("click", async () => {
                const items = getCart();
                if (!items.length) {
                    showToast("Savat bo‘sh!", "warning");
                    return;
                }
                const total = items.reduce((s, it) => s + Number(it.price) * Number(it.qty), 0);
                cartBackdrop.classList.remove("open");
                const ok = await showModal({
                    title: "Buyurtmani tasdiqlash",
                    message: `${items.length} xil mahsulot (Jami: $${total.toFixed(2)}) uchun buyurtma rasmiylashtirilsinmi?`,
                    confirmText: "Tasdiqlash",
                    cancelText: "Bekor qilish",
                    showCancel: true,
                });
                if (ok) {
                    saveCart([]);
                    showToast("Buyurtmangiz qabul qilindi! Rahmat!", "success", 3800);
                }
            });
        }
        renderCartDrawer();
        cartBackdrop.classList.add("open");
    }

    window.ShopCart = {
        add(product) {
            const list = getCart();
            const existing = list.find((x) => x.id === product.id);
            if (existing) {
                existing.qty += 1;
            } else {
                list.push({
                    id: product.id,
                    title: product.title,
                    price: Number(product.price),
                    thumbnail: product.thumbnail,
                    qty: 1,
                });
            }
            saveCart(list);
            showToast(`${product.title} savatga qo‘shildi!`, "success");
        },
        open: openCartDrawer,
        updateBadges: updateCartBadges,
    };

    document.addEventListener("DOMContentLoaded", updateCartBadges);
})();
