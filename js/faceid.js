/* Face ID Lock Screen — Strict Owner-Only Facial Recognition */
(function () {
    const OWNER_KEY = "v_face_id_owner_descriptor";
    const OWNER_PIN = "Muhammadali10"; // Required to register/overwrite owner's face
    const MATCH_THRESHOLD = 0.36; // Very strict Euclidean distance threshold
    const REQUIRED_CONSECUTIVE_MATCHES = 3;

    document.body.classList.add("faceid-locked");

    const MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/";
    const SCRIPT_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.js";

    let stream = null;
    let scanTimer = null;
    let modelsReady = false;
    let isEnrolling = false;

    const overlay = document.createElement("div");
    overlay.className = "faceid-overlay";
    overlay.id = "faceidOverlay";
    overlay.innerHTML = `
        <div class="faceid-card">
            <span class="faceid-badge">Face ID Himoya</span>
            <h2 class="faceid-title" id="faceidTitle">Yuzni tekshirish</h2>
            <p class="faceid-sub" id="faceidSub">Ilova faqat egasining yuziga ochiladi. Begona yuzlar kiritilmaydi.</p>

            <div class="faceid-scanner scanning" id="faceidScanner">
                <div class="faceid-video-wrap">
                    <video class="faceid-video" id="faceidVideo" autoplay muted playsinline></video>
                </div>
            </div>

            <div class="faceid-status" id="faceidStatus">AI model yuklanmoqda...</div>

            <input
                type="password"
                id="faceidOwnerPin"
                class="hidden"
                placeholder="Egasi paroli (1-marta sozlash uchun)"
                style="width:100%;height:42px;padding:0 14px;border-radius:11px;border:1px solid rgba(255,255,255,0.18);background:rgba(15,23,42,0.9);color:#fff;font-size:14px;outline:none;"
            />

            <div class="faceid-actions">
                <button type="button" class="faceid-btn" id="faceidActionBtn" disabled>Kuting...</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    const titleEl = overlay.querySelector("#faceidTitle");
    const subEl = overlay.querySelector("#faceidSub");
    const scannerEl = overlay.querySelector("#faceidScanner");
    const videoEl = overlay.querySelector("#faceidVideo");
    const statusEl = overlay.querySelector("#faceidStatus");
    const pinInput = overlay.querySelector("#faceidOwnerPin");
    const actionBtn = overlay.querySelector("#faceidActionBtn");

    function setStatus(msg, mode = "") {
        statusEl.textContent = msg;
        statusEl.className = `faceid-status ${mode}`.trim();
    }

    function stopCamera() {
        if (scanTimer) {
            clearInterval(scanTimer);
            scanTimer = null;
        }
        if (stream) {
            stream.getTracks().forEach((t) => t.stop());
            stream = null;
        }
    }

    function unlockApp() {
        stopCamera();
        scannerEl.className = "faceid-scanner success";
        setStatus("✓ Yuz tasdiqlandi! Xush kelibsiz!", "ok");
        setTimeout(() => {
            document.body.classList.remove("faceid-locked");
            overlay.classList.add("unlocked");
            setTimeout(() => overlay.remove(), 380);
        }, 600);
    }

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            if (window.faceapi) return resolve();
            const s = document.createElement("script");
            s.src = src;
            s.async = true;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
    }

    async function initModelsAndCamera() {
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } },
                audio: false,
            });
            videoEl.srcObject = stream;
        } catch {
            scannerEl.className = "faceid-scanner denied";
            setStatus("Kameraga ruxsat berilmadi!", "err");
            subEl.textContent = "Face ID ishlashi uchun brauzerda kameraga ruxsat bering.";
            actionBtn.disabled = false;
            actionBtn.textContent = "Qayta urinish";
            actionBtn.onclick = () => location.reload();
            return;
        }

        try {
            setStatus("Face ID modellari yuklanmoqda...");
            await loadScript(SCRIPT_URL);
            await Promise.all([
                window.faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                window.faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                window.faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
            ]);
            modelsReady = true;
        } catch {
            scannerEl.className = "faceid-scanner denied";
            setStatus("Face ID modelini yuklab bo‘lmadi (internetni tekshiring).", "err");
            actionBtn.disabled = false;
            actionBtn.textContent = "Qayta urinish";
            actionBtn.onclick = () => location.reload();
            return;
        }

        const savedRaw = localStorage.getItem(OWNER_KEY);
        if (!savedRaw) {
            setupEnrollUI();
        } else {
            startVerification(new Float32Array(JSON.parse(savedRaw)));
        }
    }

    function setupEnrollUI() {
        titleEl.textContent = "Face ID Sozlash (Faqat egasi)";
        subEl.textContent = "Begona shaxslar yuzini saqlab qo‘ymasligi uchun egasi parolini kiriting va kameraga qarang.";
        pinInput.classList.remove("hidden");
        setStatus("Parolni kiriting va tugmani bosing");
        actionBtn.disabled = false;
        actionBtn.textContent = "📸 Mening yuzimni saqlash";

        actionBtn.onclick = async () => {
            if (!modelsReady || isEnrolling) return;
            if (pinInput.value.trim() !== OWNER_PIN) {
                scannerEl.className = "faceid-scanner denied";
                setStatus("⛔ Egasi paroli noto‘g‘ri! Begona shaxs yuz saqlay olmaydi.", "err");
                return;
            }

            isEnrolling = true;
            actionBtn.disabled = true;
            setStatus("Yuzingiz skanerlanmoqda (qimirlamang)...");

            const opts = new window.faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.65 });
            const descriptors = [];
            for (let i = 0; i < 4; i++) {
                const all = await window.faceapi
                    .detectAllFaces(videoEl, opts)
                    .withFaceLandmarks()
                    .withFaceDescriptors();
                if (all.length === 1 && all[0].descriptor) {
                    descriptors.push(all[0].descriptor);
                }
                await new Promise((r) => setTimeout(r, 250));
            }

            isEnrolling = false;
            if (descriptors.length < 2) {
                scannerEl.className = "faceid-scanner denied";
                setStatus("Kamerada faqat 1 ta aniq yuz bo‘lishi kerak! Qayta urining.", "err");
                actionBtn.disabled = false;
                return;
            }

            const avg = new Float32Array(128);
            descriptors.forEach((d) => {
                for (let k = 0; k < 128; k++) avg[k] += d[k] / descriptors.length;
            });

            localStorage.setItem(OWNER_KEY, JSON.stringify(Array.from(avg)));
            pinInput.classList.add("hidden");
            if (window.showToast) window.showToast("Egasi yuzi muvaffaqiyatli saqlandi!", "success");
            unlockApp();
        };
    }

    function startVerification(ownerDescriptor) {
        titleEl.textContent = "Face ID Qulfi";
        subEl.textContent = "Ilova faqat egasining yuziga ochiladi. Begona yuzlar kiritilmaydi.";
        actionBtn.disabled = true;
        actionBtn.textContent = "Yuz tekshirilmoqda...";
        setStatus("Yuz qidirilmoqda...");

        let consecutiveMatches = 0;
        const opts = new window.faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.65 });

        scanTimer = setInterval(async () => {
            if (!modelsReady || videoEl.readyState < 2) return;
            try {
                const detections = await window.faceapi
                    .detectAllFaces(videoEl, opts)
                    .withFaceLandmarks()
                    .withFaceDescriptors();

                if (detections.length === 0) {
                    consecutiveMatches = 0;
                    scannerEl.className = "faceid-scanner scanning";
                    setStatus("Yuzingizni kamera markaziga tuting...");
                    return;
                }

                if (detections.length > 1) {
                    consecutiveMatches = 0;
                    scannerEl.className = "faceid-scanner denied";
                    setStatus("⛔ Kamerada begona odam ham bor! Faqat 1 kishi tursin!", "err");
                    return;
                }

                const dist = window.faceapi.euclideanDistance(detections[0].descriptor, ownerDescriptor);
                if (dist < MATCH_THRESHOLD) {
                    consecutiveMatches += 1;
                    setStatus(`Yuz tasdiqlanmoqda (${consecutiveMatches}/${REQUIRED_CONSECUTIVE_MATCHES})...`, "ok");
                    if (consecutiveMatches >= REQUIRED_CONSECUTIVE_MATCHES) {
                        unlockApp();
                    }
                } else {
                    consecutiveMatches = 0;
                    scannerEl.className = "faceid-scanner denied";
                    setStatus("⛔ Begona yuz! Sizdan boshqa odamga kirish taqiqlangan!", "err");
                }
            } catch {
                // ignore frame error
            }
        }, 320);
    }

    window.lockWithFaceId = function () {
        location.reload();
    };

    initModelsAndCamera();
})();
