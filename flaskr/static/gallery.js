const gallery = document.getElementById("gallery");
const items = [...gallery.querySelectorAll(".gallery-item")];
const lightbox = document.getElementById("lightbox");
const expandedImage = document.getElementById("expanded-image");
const closeLightbox = document.querySelector(".close-lightbox");
function calculateRows(targetHeight) {
  const availableWidth = gallery.clientWidth;
  const placed = [];
  let row = [];
  let ratioTotal = 0;
  let y = 0;

  function finishRow() {
    if (!row.length) return;
    const rowHeight = availableWidth / ratioTotal;
    let x = 0;
    row.forEach((entry, index) => {
      const width = index === row.length - 1
        ? availableWidth - x
        : Math.round(rowHeight * entry.ratio);
      placed.push({ item: entry.item, x, y, width, height: rowHeight });
      x += width;
    });
    y += rowHeight;
    row = [];
    ratioTotal = 0;
  }

  items.forEach((item) => {
    const image = item.querySelector("img");
    const ratio = Math.max(1, image.naturalWidth) / Math.max(1, image.naturalHeight);
    row.push({ item, ratio });
    ratioTotal += ratio;
    if (ratioTotal * targetHeight >= availableWidth) finishRow();
  });
  finishRow();

  return { placed, height: y };
}

function packGallery() {
  if (!items.length) return;

  let layout = calculateRows(8);

  // Row breaks change in jumps, so scan all useful sizes and retain the fullest fit.
  for (let targetHeight = 8; targetHeight <= window.innerHeight; targetHeight += 2) {
    const candidate = calculateRows(targetHeight);
    if (candidate.height <= window.innerHeight && candidate.height > layout.height) {
      layout = candidate;
    }
  }

  layout.placed.forEach((position) => {
    const item = position.item;
    const image = item.querySelector("img");
    item.style.width = `${position.width}px`;
    item.style.height = `${position.height}px`;
    image.style.width = `${position.width}px`;
    image.style.height = `${position.height}px`;
    item.style.transform = `translate(${position.x}px, ${position.y}px)`;
  });

  gallery.style.height = `${window.innerHeight}px`;
}

function openImage(image) {
  expandedImage.src = image.currentSrc || image.src;
  expandedImage.alt = image.alt;
  lightbox.showModal();
}

items.forEach((item) => item.addEventListener("click", () => openImage(item.querySelector("img"))));
closeLightbox.addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (event) => { if (event.target === lightbox) lightbox.close(); });

let galleryRevealed = false;

function revealGallery() {
  if (galleryRevealed) return;
  galleryRevealed = true;
  packGallery();
  requestAnimationFrame(() => {
    document.body.classList.remove("gallery-loading");
    document.body.classList.add("gallery-ready");
  });
}

const imagesLoaded = Promise.all(items.map((item) => {
  const image = item.querySelector("img");
  return image.complete ? Promise.resolve() : new Promise((resolve) => {
    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", resolve, { once: true });
  });
}));

imagesLoaded.then(revealGallery);
window.setTimeout(revealGallery, 10000);

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(packGallery, 100);
});
