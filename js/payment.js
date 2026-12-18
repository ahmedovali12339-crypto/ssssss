/* Online Payments: Apple Pay, Google Pay, Bank Card */
(function () {
    let payBackdrop = null;
    let activeItems = [];

    function esc(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function ensurePayModal() {
        if (payBackdrop) return payBackdrop;
        payBackdrop = document.createElement("div");
        payBackdrop.className = "pay-backdrop";
        payBackdrop.innerHTML = `<div class="pay-modal" role="dialog" aria-modal="true" aria-label="Onlayn to‘lov"></div>`;
        document.body.appendChild(payBackdrop);

        payBackdrop.addEventListener("click", (e) => {
            if (e.target === payBackdrop) closeCheckout();
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && payBackdrop.classList.contains("open")) {
                closeCheckout();
            }
        });
        return payBackdrop;
    }

    function closeCheckout() {
        if (payBackdrop) payBackdrop.classList.remove("open");
    }

    function calcTotal(items) {
        return items.reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 1), 0);
    }

    async function tryNativeWallet(methodLabel, total) {
        // Use standard W3C PaymentRequest API if supported by browser/HTTPS
        if (window.PaymentRequest) {
            try {
                const supportedInstruments = [
                    {
                        supportedMethods:
                            methodLabel === "Apple Pay"
                                ? "https://apple.com/apple-pay"
                                : "https://google.com/pay",
                        data:
                            methodLabel === "Apple Pay"
                                ? {
                                      version: 3,
                                      merchantIdentifier: "merchant.shop.demo",
                                      merchantCapabilities: ["supports3DS"],
                                      supportedNetworks: ["visa", "masterCard"],
                                      countryCode: "UZ",
                                      currencyCode: "USD",
                                  }
                                : {
                                      environment: "TEST",
                                      apiVersion: 2,
                                      apiVersionMinor: 0,
                                      allowedPaymentMethods: [
                                          {
                                              type: "CARD",
                                              parameters: {
                                                  allowedAuthMethods: ["PAN_ONLY", "CRYPTOGRAM_3DS"],
                                                  allowedCardNetworks: ["VISA", "MASTERCARD"],
                                              },
                                          },
                                      ],
                                  },
                    },
                ];
                const details = {
                    total: { label: "Jami to‘lov", amount: { currency: "USD", value: total.toFixed(2) } },
                };
                const req = new PaymentRequest(supportedInstruments, details);
                const canPay = await req.canMakePayment();
                if (canPay) {
                    const resp = await req.show();
                    await resp.complete("success");
                    return true;
                }
            } catch {
                // Fall back to interactive demo wallet flow on localhost/http
            }
        }
        return false;
    }

    function renderSuccess(methodLabel, total) {
        const modal = payBackdrop.querySelector(".pay-modal");
        const txnId = "TXN-" + Math.random().toString(36).slice(2, 8).toUpperCase();
        modal.innerHTML = `
            <div class="pay-status-box">
                <div class="pay-status-icon">✓</div>
                <h3>To‘lov muvaffaqiyatli!</h3>
                <p><strong>${esc(methodLabel)}</strong> orqali <strong>$${total.toFixed(2)}</strong> to‘landi.<br>Tranzaksiya ID: <code>${txnId}</code></p>
                <button type="button" class="pay-btn-submit" id="payDoneBtn" style="width:100%;">Tayyor</button>
            </div>
        `;
        modal.querySelector("#payDoneBtn").addEventListener("click", closeCheckout);
        if (window.showToast) {
            window.showToast(`${methodLabel} orqali $${total.toFixed(2)} to‘landi!`, "success", 3600);
        }
    }

    async function processPayment(methodLabel, total) {
        const modal = payBackdrop.querySelector(".pay-modal");
        const buttons = modal.querySelectorAll("button");
        buttons.forEach((b) => (b.disabled = true));

        if (methodLabel === "Apple Pay" || methodLabel === "Google Pay") {
            const nativeOk = await tryNativeWallet(methodLabel, total);
            if (nativeOk) {
                renderSuccess(methodLabel, total);
                return;
            }
        }

        modal.innerHTML = `
            <div class="pay-status-box">
                <div class="pay-status-icon" style="background:#eef2ff;color:#4f46e5;">⏳</div>
                <h3>${esc(methodLabel)} tasdiqlanmoqda...</h3>
                <p>Iltimos kuting, $${total.toFixed(2)} to‘lov amalga oshirilmoqda.</p>
            </div>
        `;
        setTimeout(() => renderSuccess(methodLabel, total), 950);
    }

    function openCheckout(items) {
        activeItems = Array.isArray(items) && items.length ? items : [];
        if (!activeItems.length) {
            if (window.showToast) window.showToast("To‘lov uchun mahsulot tanlanmagan.", "warning");
            return;
        }

        const backdrop = ensurePayModal();
        const modal = backdrop.querySelector(".pay-modal");
        const first = activeItems[0];
        const total = calcTotal(activeItems);
        const countText = activeItems.length > 1 ? `${activeItems.length} ta mahsulot` : "1 dona";

        modal.innerHTML = `
            <div class="pay-header">
                <h2>💳 Onlayn to‘lov</h2>
                <button type="button" class="pay-close" aria-label="Yopish">✕</button>
            </div>

            <div class="pay-summary">
                <div class="pay-summary-info">
                    <img src="${esc(first.thumbnail)}" alt="${esc(first.title)}" />
                    <div style="min-width:0;">
                        <div class="pay-summary-title">${esc(first.title)}</div>
                        <div class="pay-summary-sub">${countText}</div>
                    </div>
                </div>
                <div class="pay-summary-total">$${total.toFixed(2)}</div>
            </div>

            <div class="pay-express-label">Tezkor to‘lov</div>
            <div class="pay-express-grid">
                <button type="button" class="pay-btn-apple" id="payAppleBtn">
                    <span style="font-size:18px;"></span> Pay
                </button>
                <button type="button" class="pay-btn-google" id="payGoogleBtn">
                    <span class="pay-g-badge">G</span> Pay
                </button>
            </div>

            <div class="pay-divider">yoki bank karta orqali</div>

            <form class="pay-card-form" id="payCardForm">
                <input type="text" class="pay-input" id="payCardNum" placeholder="Karta raqami (8600 / 4242 ...)" maxlength="19" required />
                <div class="pay-card-row">
                    <input type="text" class="pay-input" id="payCardExp" placeholder="MM/YY" maxlength="5" required />
                    <input type="password" class="pay-input" id="payCardCvc" placeholder="CVC / CVV" maxlength="4" required />
                </div>
                <button type="submit" class="pay-btn-submit">$${total.toFixed(2)} to‘lash</button>
            </form>
        `;

        modal.querySelector(".pay-close").addEventListener("click", closeCheckout);
        modal.querySelector("#payAppleBtn").addEventListener("click", () => processPayment("Apple Pay", total));
        modal.querySelector("#payGoogleBtn").addEventListener("click", () => processPayment("Google Pay", total));

        const cardNumInput = modal.querySelector("#payCardNum");
        cardNumInput.addEventListener("input", (e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
            e.target.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
        });

        const expInput = modal.querySelector("#payCardExp");
        expInput.addEventListener("input", (e) => {
            const d = e.target.value.replace(/\D/g, "").slice(0, 4);
            e.target.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
        });

        modal.querySelector("#payCardForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const rawNum = cardNumInput.value.replace(/\D/g, "");
            if (rawNum.length < 12) {
                if (window.showToast) window.showToast("Karta raqamini to‘g‘ri kiriting.", "warning");
                return;
            }
            processPayment("Bank karta", total);
        });

        backdrop.classList.add("open");
    }

    window.ShopPayment = {
        openCheckout,
    };
})();
