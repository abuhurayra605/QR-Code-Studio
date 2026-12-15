const $ = id => document.getElementById(id);

const qrText = $("qrText");
const qrOutput = $("qrOutput");
const generateBtn = $("generateBtn");
const downloadBtn = $("downloadBtn");
const resetBtn = $("resetBtn");
const qrColor = $("qrColor");
const bgColor = $("bgColor");
const charCount = $("charCount");
const message = $("message");

let logoData = "";
let currentText = "";
let currentSize = 220;

function showMessage(text, success = false) {
  message.textContent = text;
  message.style.color = success ? "#4ce5a2" : "#ff9c9c";
}

function escapeField(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/;/g, "\\;")
    .replace(/,/g, "\\,").replace(/:/g, "\\:");
}

function getQRText() {
  const type = $("qrType").value;

  if (type === "text") return qrText.value.trim();

  if (type === "wifi") {
    const ssid = $("wifiName").value.trim();
    const security = $("wifiSecurity").value;
    const password = $("wifiPassword").value;

    if (!ssid) throw new Error("Enter your Wi-Fi network name.");
    if (security !== "nopass" && !password) throw new Error("Enter your Wi-Fi password.");

    return `WIFI:T:${security};S:${escapeField(ssid)};P:${escapeField(password)};H:false;;`;
  }

  const name = $("contactName").value.trim();
  if (!name) throw new Error("Enter the contact name.");

  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeField(name)}`,
    $("contactPhone").value.trim() ? `TEL:${escapeField($("contactPhone").value.trim())}` : "",
    $("contactEmail").value.trim() ? `EMAIL:${escapeField($("contactEmail").value.trim())}` : "",
    $("contactOrg").value.trim() ? `ORG:${escapeField($("contactOrg").value.trim())}` : "",
    "END:VCARD"
  ].filter(Boolean).join("\n");
}

function drawLogo(canvas) {
  return new Promise(resolve => {
    if (!logoData) return resolve(canvas);

    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext("2d");
      const size = Math.round(canvas.width * 0.20);
      const x = (canvas.width - size) / 2;
      const y = (canvas.height - size) / 2;

      ctx.fillStyle = bgColor.value;
      ctx.fillRect(x - 5, y - 5, size + 10, size + 10);
      ctx.drawImage(img, x, y, size, size);
      resolve(canvas);
    };
    img.onerror = () => resolve(canvas);
    img.src = logoData;
  });
}

function getCanvas() {
  const source = qrOutput.querySelector("canvas");
  if (!source) return null;

  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  canvas.getContext("2d").drawImage(source, 0, 0);
  return canvas;
}

function saveHistory(value) {
  try {
    const history = JSON.parse(localStorage.getItem("qrStudioHistory") || "[]");
    history.unshift({ text: value, date: new Date().toLocaleString() });
    localStorage.setItem("qrStudioHistory", JSON.stringify(history.slice(0, 10)));
    renderHistory();
  } catch {
    showMessage("Could not save history in this browser.");
  }
}

function renderHistory() {
  const list = $("historyList");
  let history = [];

  try {
    history = JSON.parse(localStorage.getItem("qrStudioHistory") || "[]");
  } catch {}

  if (!history.length) {
    list.innerHTML = '<p class="hint">Your generated QR codes will appear here.</p>';
    return;
  }

  list.innerHTML = "";
  history.forEach(item => {
    const row = document.createElement("div");
    row.className = "history-item";

    const info = document.createElement("div");
    const preview = document.createElement("strong");
    preview.textContent = item.text.slice(0, 65) + (item.text.length > 65 ? "…" : "");
    const date = document.createElement("small");
    date.textContent = item.date;
    info.append(preview, date);

    const button = document.createElement("button");
    button.className = "small-btn";
    button.textContent = "Reuse";
    button.addEventListener("click", () => {
      $("qrType").value = "text";
      updateTypeFields();
      qrText.value = item.text;
      charCount.textContent = `${item.text.length} / 2000`;
      generateQR();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    row.append(info, button);
    list.appendChild(row);
  });
}

function generateQR(valueFromHistory) {
  if (typeof QRCode === "undefined") {
    showMessage("QR library unavailable. Check the local library file.");
    return;
  }

  let value;
  try {
    value = valueFromHistory || getQRText();
  } catch (error) {
    showMessage(error.message);
    return;
  }

  if (!value) {
    showMessage("Please enter text or details first.");
    return;
  }

  currentText = value;
  currentSize = Number($("qrSize").value);
  qrOutput.innerHTML = "";
  downloadBtn.disabled = true;

  try {
    new QRCode(qrOutput, {
      text: value,
      width: currentSize,
      height: currentSize,
      colorDark: qrColor.value,
      colorLight: bgColor.value,
      correctLevel: QRCode.CorrectLevel.H
    });

    setTimeout(() => {
      const canvas = getCanvas();
      if (!canvas) {
        showMessage("Could not create QR image. Try shorter text.");
        return;
      }

      downloadBtn.disabled = false;
      showMessage("QR Code generated successfully!", true);
      if ($("qrType").value === "text") saveHistory(value);

      if (logoData) {
        const overlay = document.createElement("img");
        overlay.src = logoData;
        overlay.className = "qr-logo-overlay";
        overlay.alt = "QR logo";
        qrOutput.appendChild(overlay);
      }
    }, 100);
  } catch {
    showMessage("Could not generate QR Code. Try shorter text.");
  }
}

function updateTypeFields() {
  const type = $("qrType").value;
  $("textFields").hidden = type !== "text";
  $("wifiFields").hidden = type !== "wifi";
  $("vcardFields").hidden = type !== "vcard";
}

generateBtn.addEventListener("click", () => generateQR());

qrText.addEventListener("input", () => {
  charCount.textContent = `${qrText.value.length} / 2000`;
  message.textContent = "";
});

$("qrType").addEventListener("change", updateTypeFields);

$("qrSize").addEventListener("input", () => {
  $("sizeValue").textContent = $("qrSize").value;
});

$("logoFile").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) {
    logoData = "";
    return;
  }

  if (!file.type.startsWith("image/")) {
    showMessage("Please choose an image file.");
    event.target.value = "";
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    showMessage("Logo must be smaller than 2 MB.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    logoData = reader.result;
    showMessage("Logo loaded. Generate the QR code again.", true);
  };
  reader.readAsDataURL(file);
});

downloadBtn.addEventListener("click", async () => {
  const canvas = getCanvas();
  if (!canvas) {
    showMessage("Generate a QR Code before downloading.");
    return;
  }

  await drawLogo(canvas);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "qr-code-studio.png";
  link.click();
});

resetBtn.addEventListener("click", () => {
  qrText.value = "";
  $("wifiName").value = "";
  $("wifiPassword").value = "";
  $("contactName").value = "";
  $("contactPhone").value = "";
  $("contactEmail").value = "";
  $("contactOrg").value = "";
  $("qrType").value = "text";
  qrColor.value = "#101828";
  bgColor.value = "#ffffff";
  $("qrSize").value = 220;
  $("sizeValue").textContent = "220";
  $("logoFile").value = "";
  logoData = "";
  charCount.textContent = "0 / 2000";
  qrOutput.innerHTML = '<div class="placeholder-icon">▦</div><p>Your QR code will appear here</p><span>Enter details and press Generate</span>';
  downloadBtn.disabled = true;
  message.textContent = "";
  updateTypeFields();
});

$("clearHistoryBtn").addEventListener("click", () => {
  localStorage.removeItem("qrStudioHistory");
  renderHistory();
  showMessage("History cleared.", true);
});

$("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("light-theme");
  const light = document.body.classList.contains("light-theme");
  $("themeBtn").textContent = light ? "🌙 Dark" : "☀️ Light";
  localStorage.setItem("qrStudioTheme", light ? "light" : "dark");
});

if (localStorage.getItem("qrStudioTheme") === "light") {
  document.body.classList.add("light-theme");
  $("themeBtn").textContent = "🌙 Dark";
}

renderHistory();
updateTypeFields();


/* AK_V3_SCANNER_SVG */
(() => {
  const $v3 = id => document.getElementById(id);
  const svgBtn = $v3("downloadSvgBtn");
  const video = $v3("scannerVideo");
  const startBtn = $v3("startScannerBtn");
  const stopBtn = $v3("stopScannerBtn");
  const result = $v3("scannerResult");
  const copyBtn = $v3("copyScanBtn");

  let stream = null;
  let detector = null;
  let scanning = false;
  let lastResult = "";

  function getQRCanvas() {
    return document.querySelector("#qrOutput canvas");
  }

  if (svgBtn) {
    const originalDownload = svgBtn;
    originalDownload.disabled = true;

    const observer = new MutationObserver(() => {
      originalDownload.disabled = !getQRCanvas();
    });
    observer.observe(document.getElementById("qrOutput"), {
      childList: true,
      subtree: true
    });

    originalDownload.addEventListener("click", () => {
      const canvas = getQRCanvas();
      if (!canvas) return;

      try {
        const w = canvas.width;
        const h = canvas.height;
        const ctx = canvas.getContext("2d");
        const pixels = ctx.getImageData(0, 0, w, h);
        const data = pixels.data;
        const parts = [
          `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
          '<rect width="100%" height="100%" fill="white"/>'
        ];

        for (let y = 0; y < h; y++) {
          let start = -1;
          for (let x = 0; x <= w; x++) {
            let dark = false;
            if (x < w) {
              const i = (y * w + x) * 4;
              const brightness = 0.299 * data[i] +
                0.587 * data[i + 1] + 0.114 * data[i + 2];
              dark = brightness < 180;
            }
            if (dark && start === -1) start = x;
            if (!dark && start !== -1) {
              parts.push(`<rect x="${start}" y="${y}" width="${x-start}" height="1" fill="#111"/>`);
              start = -1;
            }
          }
        }

        parts.push("</svg>");
        const blob = new Blob([parts.join("")], {
          type: "image/svg+xml;charset=utf-8"
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "qr-code.svg";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (error) {
        alert("SVG export failed. Please try again.");
      }
    });
  }

  async function stopCamera() {
    scanning = false;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      stream = null;
    }
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    if (startBtn) startBtn.disabled = false;
    if (stopBtn) stopBtn.disabled = true;
  }

  async function scanFrame() {
    if (!scanning || !detector || !video) return;

    if (video.readyState >= 2) {
      try {
        const codes = await detector.detect(video);
        if (codes.length && codes[0].rawValue) {
          lastResult = codes[0].rawValue;
          result.textContent = "Scanned: " + lastResult;
          copyBtn.disabled = false;
          await stopCamera();
          return;
        }
      } catch (error) {
        result.textContent = "Unable to read this frame. Try again.";
      }
    }

    if (scanning) requestAnimationFrame(scanFrame);
  }

  if (startBtn) {
    startBtn.addEventListener("click", async () => {
      if (!("BarcodeDetector" in window)) {
        result.textContent = "QR scanning is not supported by this browser.";
        return;
      }

      try {
        detector = new BarcodeDetector({ formats: ["qr_code"] });
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false
        });
        video.srcObject = stream;
        await video.play();
        scanning = true;
        startBtn.disabled = true;
        stopBtn.disabled = false;
        result.textContent = "Camera active. Point it at a QR code.";
        requestAnimationFrame(scanFrame);
      } catch (error) {
        result.textContent = "Camera unavailable. Allow camera permission and use HTTPS.";
        await stopCamera();
      }
    });

    stopBtn.addEventListener("click", stopCamera);

    copyBtn.addEventListener("click", async () => {
      if (!lastResult) return;
      try {
        await navigator.clipboard.writeText(lastResult);
        result.textContent = "Scan result copied.";
      } catch (error) {
        result.textContent = lastResult;
      }
    });
  }
})();
