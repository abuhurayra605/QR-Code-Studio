const qrText = document.getElementById("qrText");
const qrOutput = document.getElementById("qrOutput");
const generateBtn = document.getElementById("generateBtn");
const downloadBtn = document.getElementById("downloadBtn");
const resetBtn = document.getElementById("resetBtn");
const qrColor = document.getElementById("qrColor");
const bgColor = document.getElementById("bgColor");
const charCount = document.getElementById("charCount");
const message = document.getElementById("message");

let qrInstance = null;

qrText.addEventListener("input", () => {
  charCount.textContent = `${qrText.value.length} / 2000`;
  message.textContent = "";
});

generateBtn.addEventListener("click", () => {
  const value = qrText.value.trim();

  if (!value) {
    message.textContent = "Please enter text or a URL first.";
    qrText.focus();
    return;
  }

  if (typeof QRCode === "undefined") {
    message.textContent = "QR library unavailable. Check your internet connection.";
    return;
  }

  qrOutput.innerHTML = "";
  downloadBtn.disabled = true;

  try {
    qrInstance = new QRCode(qrOutput, {
      text: value,
      width: 220,
      height: 220,
      colorDark: qrColor.value,
      colorLight: bgColor.value,
      correctLevel: QRCode.CorrectLevel.H
    });

    message.style.color = "#4ce5a2";
    message.textContent = "QR Code generated successfully!";
    downloadBtn.disabled = false;
  } catch (error) {
    message.style.color = "#ff9c9c";
    message.textContent = "Could not generate QR Code. Try shorter text.";
  }
});

downloadBtn.addEventListener("click", () => {
  const image = qrOutput.querySelector("img");
  const canvas = qrOutput.querySelector("canvas");

  let imageUrl = "";

  if (image && image.src) {
    imageUrl = image.src;
  } else if (canvas) {
    imageUrl = canvas.toDataURL("image/png");
  }

  if (!imageUrl) {
    message.textContent = "Generate a QR Code before downloading.";
    return;
  }

  const link = document.createElement("a");
  link.href = imageUrl;
  link.download = "qr-code-studio.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
});

resetBtn.addEventListener("click", () => {
  qrText.value = "";
  qrColor.value = "#101828";
  bgColor.value = "#ffffff";
  charCount.textContent = "0 / 2000";
  qrOutput.innerHTML = `
    <div class="placeholder-icon">▦</div>
    <p>Your QR code will appear here</p>
    <span>Enter text and press Generate</span>
  `;
  downloadBtn.disabled = true;
  message.textContent = "";
  message.style.color = "";
  qrInstance = null;
});
