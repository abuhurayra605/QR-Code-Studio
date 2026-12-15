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
  const $ = id => document.getElementById(id);
  const video = $("scannerVideo");
  const start = $("startScannerBtn");
  const stop = $("stopScannerBtn");
  const result = $("scannerResult");
  const copy = $("copyScanBtn");
  const svg = $("downloadSvgBtn");

  let stream = null;
  let active = false;
  let lastResult = "";
  let lastScan = 0;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  function stopCamera() {
    active = false;
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    start.disabled = false;
    stop.disabled = true;
  }

  function scanFrame(now) {
    if (!active) return;
    requestAnimationFrame(scanFrame);

    if (now - lastScan < 250 || video.readyState < 2) return;
    lastScan = now;

    if (typeof window.jsQR !== "function") {
      result.textContent = "QR decoder library unavailable.";
      stopCamera();
      return;
    }

    const width = Math.min(video.videoWidth, 640);
    if (!width) return;

    const height = Math.round(width * video.videoHeight / video.videoWidth);
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(video, 0, 0, width, height);

    try {
      const image = ctx.getImageData(0, 0, width, height);
      const code = window.jsQR(image.data, width, height, {
        inversionAttempts: "attemptBoth"
      });

      if (code && code.data) {
        lastResult = code.data;
        result.textContent = "Scanned: " + lastResult;
        copy.disabled = false;
        stopCamera();
      }
    } catch (error) {
      result.textContent = "Scanning error. Please try again.";
    }
  }

  start.addEventListener("click", async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      result.textContent = "Camera requires HTTPS and browser permission.";
      return;
    }

    try {
      if (typeof window.jsQR !== "function") {
        result.textContent = "QR decoder did not load. Refresh the page.";
        return;
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } }
      });

      video.srcObject = stream;
      await video.play();

      active = true;
      lastScan = 0;
      start.disabled = true;
      stop.disabled = false;
      result.textContent = "Camera active. Point at a QR code.";
      requestAnimationFrame(scanFrame);
    } catch (error) {
      stopCamera();
      result.textContent =
        error.name === "NotAllowedError"
          ? "Camera permission denied. Allow camera access in browser settings."
          : "Camera unavailable. Check permission and try again.";
    }
  });

  stop.addEventListener("click", stopCamera);

  copy.addEventListener("click", async () => {
    if (!lastResult) return;
    try {
      await navigator.clipboard.writeText(lastResult);
      result.textContent = "Scan result copied.";
    } catch {
      result.textContent = lastResult;
    }
  });

  window.addEventListener("pagehide", stopCamera);
})();
