const video = document.getElementById("camera");
const canvas = document.getElementById("captureCanvas");
const ctx = canvas.getContext("2d");
const startBtn = document.getElementById("startCamera");
const captureBtn = document.getElementById("capture");
const switchBtn = document.getElementById("switchCamera");
const statusText = document.getElementById("status");
const cameraMessage = document.getElementById("cameraMessage");
const countdownEl = document.getElementById("countdown");
const flash = document.getElementById("flash");
const gallery = document.getElementById("gallery");
const emptyGallery = document.getElementById("emptyGallery");
const undoBtn = document.getElementById("undo");
const downloadAllBtn = document.getElementById("downloadAll");
const photoCount = document.getElementById("photoCount");
const modal = document.getElementById("previewModal");
const previewImage = document.getElementById("previewImage");
const downloadOne = document.getElementById("downloadOne");

let stream = null;
let facingMode = "user";
let currentFilter = "normal";
let photos = [];
let busy = false;

const filters = {
  normal: "none",
  grayscale: "grayscale(1)",
  sepia: "sepia(1)",
  invert: "invert(1)"
};

function setStatus(message) { statusText.textContent = message; }
function applyVideoFilter() { video.style.filter = filters[currentFilter]; }

document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.toggle("active", b === button));
    applyVideoFilter();
  });
});

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus("Browser tidak mendukung kamera. Gunakan HTTPS atau localhost.");
    return;
  }
  try {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    video.srcObject = stream;
    await video.play();
    video.style.display = "block";
    cameraMessage.style.display = "none";
    captureBtn.disabled = false;
    switchBtn.disabled = false;
    startBtn.textContent = "Kamera Aktif";
    applyVideoFilter();
    setStatus("Kamera aktif. Pilih filter lalu tekan POTRET.");
  } catch (error) {
    setStatus("Kamera tidak bisa dibuka. Izinkan akses kamera pada browser.");
  }
}
startBtn.addEventListener("click", startCamera);

switchBtn.addEventListener("click", async () => {
  facingMode = facingMode === "user" ? "environment" : "user";
  await startCamera();
});

function filteredCanvasFrame() {
  const width = video.videoWidth;
  const height = video.videoHeight;
  canvas.width = width;
  canvas.height = height;
  ctx.save();
  ctx.translate(width, 0);
  ctx.scale(-1, 1);
  ctx.filter = filters[currentFilter];
  ctx.drawImage(video, 0, 0, width, height);
  ctx.restore();
  ctx.filter = "none";
}

function downloadData(dataUrl, filename) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function renderGallery() {
  gallery.innerHTML = "";
  if (photos.length === 0) {
    gallery.appendChild(emptyGallery);
    emptyGallery.style.display = "block";
  } else {
    photos.forEach((photo, index) => {
      const card = document.createElement("button");
      card.className = "photo-card";
      card.type = "button";
      const img = document.createElement("img");
      img.src = photo.data;
      img.alt = `Foto ${index + 1}`;
      const label = document.createElement("span");
      label.textContent = photo.name;
      card.append(img, label);
      card.addEventListener("click", () => openPreview(photo));
      gallery.appendChild(card);
    });
  }
  photoCount.textContent = `${photos.length} foto`;
  undoBtn.disabled = photos.length === 0;
  downloadAllBtn.disabled = photos.length === 0;
}

function openPreview(photo) {
  previewImage.src = photo.data;
  downloadOne.href = photo.data;
  downloadOne.download = photo.name;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}
function closePreview() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}
document.getElementById("closePreview").addEventListener("click", closePreview);
modal.addEventListener("click", event => { if (event.target === modal) closePreview(); });

captureBtn.addEventListener("click", async () => {
  if (!stream || busy) return;
  busy = true;
  captureBtn.disabled = true;
  for (let number = 3; number > 0; number--) {
    countdownEl.textContent = number;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  countdownEl.textContent = "";
  filteredCanvasFrame();
  flash.classList.remove("on");
  void flash.offsetWidth;
  flash.classList.add("on");
  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  const name = `photobooth_${stamp}.jpg`;
  photos.push({ name, data: canvas.toDataURL("image/jpeg", 0.92) });
  renderGallery();
  setStatus("Foto berhasil diambil!");
  captureBtn.disabled = false;
  busy = false;
});

undoBtn.addEventListener("click", () => {
  if (!photos.length) return;
  photos.pop();
  renderGallery();
  setStatus("Foto terakhir dihapus dari galeri.");
});

downloadAllBtn.addEventListener("click", () => {
  if (!photos.length) return;
  photos.forEach((photo, index) => {
    setTimeout(() => downloadData(photo.data, photo.name), index * 350);
  });
  setStatus("Mengunduh foto satu per satu. Izinkan beberapa unduhan jika browser meminta.");
});

window.addEventListener("beforeunload", () => {
  if (stream) stream.getTracks().forEach(track => track.stop());
});
renderGallery();
