const listings = [
  { name: "Faraway Fields", type: "Game", genre: "Adventure", description: "A little journey through the wild.", icon: "🏕️", rating: "4.9", price: "Free", art: "fields", badge: "New" },
  { name: "Moss & Moon", type: "Game", genre: "Relaxing", description: "Grow a garden among the stars.", icon: "🌙", rating: "4.8", price: "Free", art: "moon", badge: "Cozy" },
  { name: "Daylight", type: "App", genre: "Productivity", description: "A calmer way to plan your day.", icon: "☀️", rating: "4.7", price: "Free", art: "daylight", badge: "Popular" },
  { name: "Little by Little", type: "Game", genre: "Puzzle", description: "Tiny puzzles. Surprisingly big ideas.", icon: "🧩", rating: "4.9", price: "Free", art: "puzzle", badge: "Editor's pick" },
  { name: "Paperplane", type: "App", genre: "Creative", description: "Collect thoughts, sketches, and sparks.", icon: "✈️", rating: "4.6", price: "Free", art: "paper", badge: "" },
  { name: "Cloudline", type: "Game", genre: "Adventure", description: "Find your way across the open sky.", icon: "☁️", rating: "4.8", price: "Free", art: "cloud", badge: "" },
  { name: "Soft Focus", type: "App", genre: "Productivity", description: "Make a little room to concentrate.", icon: "◉", rating: "4.5", price: "Free", art: "focus", badge: "New" },
  { name: "Sunday Club", type: "Game", genre: "Relaxing", description: "Take the scenic route, every time.", icon: "🍊", rating: "4.7", price: "Free", art: "sunday", badge: "" },
];

const grid = document.querySelector("#listing-grid");
const detailPage = document.querySelector("#detail-page");
const storefront = document.querySelector("#storefront");
const ownerPanel = document.querySelector("#owner-panel");
const searchInput = document.querySelector("#search");
const emptyState = document.querySelector("#empty-state");
const resultCount = document.querySelector("#result-count");
const sortSelect = document.querySelector("#sort");
const toast = document.querySelector("#toast");
let activeType = "All";
let activeGenre = "All";
let toastTimer;

const artThemes = {
  fields: "linear-gradient(135deg,#501521,#a42b3d 55%,#251018)",
  moon: "linear-gradient(135deg,#35121e,#752037 58%,#171019)",
  daylight: "linear-gradient(135deg,#70202a,#c53845 60%,#31121a)",
  puzzle: "linear-gradient(135deg,#581723,#9c2937 55%,#29111a)",
  paper: "linear-gradient(135deg,#7e1d32,#b63b51 58%,#32121e)",
  cloud: "linear-gradient(135deg,#471625,#93283b 58%,#201018)",
  focus: "linear-gradient(135deg,#511625,#872139 55%,#211018)",
  sunday: "linear-gradient(135deg,#84202c,#c74442 55%,#35111a)",
};
const databasePromise = new Promise((resolve, reject) => {
  if (!("indexedDB" in window)) {
    reject(new Error("This browser does not support local file storage."));
    return;
  }
  const request = window.indexedDB.open("pixelport-owner-studio", 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore("listings", { keyPath: "id" });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error("Could not open local storage."));
});
let userListings = [];
let listingImageUrls = [];

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function renderListings() {
  const query = searchInput.value.trim().toLowerCase();
  for (const url of listingImageUrls) URL.revokeObjectURL(url);
  listingImageUrls = [];
  const filtered = [...listings.map((item) => ({ ...item, id: `sample:${item.name}` })), ...userListings]
    .filter((item) => activeType === "All" || `${item.type}s` === activeType)
    .filter((item) => activeGenre === "All" || item.genre === activeGenre)
    .filter((item) => `${item.name} ${item.type} ${item.genre} ${item.description}`.toLowerCase().includes(query));

  if (sortSelect.value === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sortSelect.value === "rating") filtered.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));

  grid.innerHTML = filtered.map((item) => {
    const coverUrl = item.photo ? URL.createObjectURL(item.photo) : null;
    if (coverUrl) listingImageUrls.push(coverUrl);
    const currentRelease = item.releases?.at(-1);
    return `
    <article class="listing-card">
      <div class="card-art" style="background:${artThemes[item.art]}">
        ${item.badge || item.releases ? `<span class="art-tag">${escapeHTML(item.badge || "Owner upload")}</span>` : ""}
        ${coverUrl ? `<img class="card-cover" src="${coverUrl}" alt="${escapeHTML(item.name)} cover">` : `<span class="art-emoji" aria-hidden="true">${escapeHTML(item.icon)}</span>`}
      </div>
      <div class="card-info">
        <div class="card-title-row"><h4>${escapeHTML(item.name)}</h4>${item.rating ? `<span class="rating"><span>★</span>${escapeHTML(item.rating)}</span>` : ""}</div>
        <p class="card-meta">${escapeHTML(item.type)} <span aria-hidden="true">·</span> ${escapeHTML(item.genre)}${currentRelease ? ` <span aria-hidden="true">·</span> v${escapeHTML(currentRelease.version)}` : ""}</p>
        <p class="card-description">${escapeHTML(item.description)}</p>
        <div class="card-bottom"><span class="price">${currentRelease ? "DOWNLOAD" : escapeHTML(item.price)}</span><div class="card-actions"><button class="details-button" data-listing-id="${escapeHTML(item.id)}">Details</button><button class="get-button" data-listing-id="${escapeHTML(item.id)}" ${currentRelease ? 'data-owner-listing="true"' : ""}>${currentRelease ? "Download" : "Get"}</button></div></div>
      </div>
    </article>
  `;
  }).join("");

  resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? "pick" : "picks"}`;
  grid.hidden = filtered.length === 0;
  emptyState.hidden = filtered.length !== 0;
}

function getCatalogListings() {
  return [...listings.map((item) => ({ ...item, id: `sample:${item.name}` })), ...userListings];
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return "Unknown size";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

let detailImageUrl;

function renderDetail(item) {
  if (detailImageUrl) URL.revokeObjectURL(detailImageUrl);
  const isOwnerListing = Array.isArray(item.releases);
  const currentRelease = isOwnerListing ? item.releases.at(-1) : null;
  const platform = item.platform || "Android";
  const cover = item.photo
    ? `<img class="detail-cover-image" src="${detailImageUrl = URL.createObjectURL(item.photo)}" alt="${escapeHTML(item.name)} app cover">`
    : `<span class="detail-cover-icon" aria-hidden="true">${escapeHTML(item.icon || "▣")}</span>`;
  const history = isOwnerListing ? item.releases.map((release, index) => `
    <div class="detail-release-row">
      <div><strong>Version ${escapeHTML(release.version)}</strong><small>${escapeHTML(release.fileName)} · ${formatFileSize(release.file.size)}</small></div>
      <button class="history-download" data-listing-id="${escapeHTML(item.id)}" data-release-index="${index}">Download</button>
    </div>
  `).reverse().join("") : '<p class="detail-muted">Release history will be available when downloads are connected.</p>';

  detailPage.innerHTML = `
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#discover">Home</a><span>/</span><span>${escapeHTML(platform)}</span><span>/</span><span>${escapeHTML(item.genre)}</span></nav>
    <article class="product-summary">
      <div class="detail-cover" style="background:${artThemes[item.art] || "linear-gradient(135deg,#501521,#a42b3d)"}">${cover}</div>
      <div class="product-heading">
        <div class="eyebrow section-eyebrow">${escapeHTML(item.type).toUpperCase()} / ${escapeHTML(platform).toUpperCase()}</div>
        <h1>${escapeHTML(item.name)}</h1>
        <p class="product-subtitle">${escapeHTML(item.genre)} · Independent release</p>
        <div class="product-rating">${item.rating ? `<span class="rating-stars">★★★★★</span><strong>${escapeHTML(item.rating)}</strong><span>Community rating</span>` : '<span class="new-release-tag">NEW RELEASE</span>'}</div>
        <div class="product-download">
          <button class="detail-download" data-listing-id="${escapeHTML(item.id)}" ${isOwnerListing ? 'data-owner-listing="true"' : ""}>${isOwnerListing ? `Download v${escapeHTML(currentRelease.version)}` : "Download"}</button>
          <span>${isOwnerListing ? `${formatFileSize(currentRelease.file.size)} · ${escapeHTML(currentRelease.fileName)}` : "Download links not connected for this sample listing"}</span>
        </div>
        <p class="product-version">${isOwnerListing ? `Current version ${escapeHTML(currentRelease.version)}` : "Preview listing"} · ${escapeHTML(platform)}</p>
      </div>
    </article>
    <div class="detail-columns">
      <div class="detail-main-column">
        <section class="detail-content-block"><h2>About this ${item.type.toLowerCase()}</h2><p>${escapeHTML(item.description)}</p></section>
        <section class="detail-content-block"><h2>Version history</h2><div class="detail-release-list">${history}</div></section>
      </div>
      <aside class="detail-facts">
        <h2>Download details</h2>
        <dl>
          <div><dt>Platform</dt><dd>${escapeHTML(platform)}</dd></div>
          <div><dt>Category</dt><dd>${escapeHTML(item.genre)}</dd></div>
          <div><dt>Type</dt><dd>${escapeHTML(item.type)}</dd></div>
          <div><dt>Version</dt><dd>${escapeHTML(currentRelease?.version || "—")}</dd></div>
          <div><dt>File size</dt><dd>${currentRelease ? formatFileSize(currentRelease.file.size) : "Not available"}</dd></div>
        </dl>
      </aside>
    </div>
    <a class="detail-back" href="#discover">← Back to all games and apps</a>
  `;
}

function showDetail(item, updateLocation = false) {
  renderDetail(item);
  storefront.hidden = true;
  ownerPanel.hidden = true;
  detailPage.hidden = false;
  if (updateLocation) window.location.hash = `listing/${encodeURIComponent(item.id)}`;
}

function routeFromHash() {
  const route = window.location.hash.slice(1);
  if (route === "owner-panel") {
    storefront.hidden = true;
    detailPage.hidden = true;
    ownerPanel.hidden = false;
    return;
  }
  if (route.startsWith("listing/")) {
    let listingId;
    try {
      listingId = decodeURIComponent(route.slice("listing/".length));
    } catch {
      listingId = "";
    }
    const listing = getCatalogListings().find((item) => item.id === listingId);
    if (listing) {
      showDetail(listing);
      return;
    }
  }
  if (detailImageUrl) URL.revokeObjectURL(detailImageUrl);
  detailImageUrl = undefined;
  storefront.hidden = false;
  ownerPanel.hidden = true;
  detailPage.hidden = true;
}

function getStoredListings() {
  return databasePromise.then((database) => new Promise((resolve, reject) => {
    const request = database.transaction("listings", "readonly").objectStore("listings").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not read saved listings."));
  }));
}

function saveStoredListing(listing) {
  return databasePromise.then((database) => new Promise((resolve, reject) => {
    const transaction = database.transaction("listings", "readwrite");
    transaction.objectStore("listings").put(listing);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not save this listing."));
    transaction.onabort = () => reject(transaction.error || new Error("Saving this listing was cancelled."));
  }));
}

function removeStoredListing(id) {
  return databasePromise.then((database) => new Promise((resolve, reject) => {
    const transaction = database.transaction("listings", "readwrite");
    transaction.objectStore("listings").delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not remove this listing."));
    transaction.onabort = () => reject(transaction.error || new Error("Removing this listing was cancelled."));
  }));
}

function downloadRelease(release) {
  const url = URL.createObjectURL(release.file);
  const link = document.createElement("a");
  link.href = url;
  link.download = release.fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let ownerImageUrls = [];

function renderOwnerListings() {
  const ownerList = document.querySelector("#owner-list-items");
  const ownerCount = document.querySelector("#owner-count");
  for (const url of ownerImageUrls) URL.revokeObjectURL(url);
  ownerImageUrls = [];
  ownerCount.textContent = `${userListings.length} ${userListings.length === 1 ? "listing" : "listings"}`;
  if (userListings.length === 0) {
    ownerList.innerHTML = '<p class="owner-empty">No listings yet. Upload a game or app to get started.</p>';
    return;
  }

  ownerList.innerHTML = userListings.map((listing) => {
    const photoUrl = listing.photo ? URL.createObjectURL(listing.photo) : "";
    if (photoUrl) ownerImageUrls.push(photoUrl);
    const latestVersion = listing.releases.at(-1)?.version || "unknown";
    const releaseHistory = listing.releases.map((release, index) => `
      <button class="history-download" data-listing-id="${escapeHTML(listing.id)}" data-release-index="${index}">
        Download v${escapeHTML(release.version)} <span>${escapeHTML(release.fileName)}</span>
      </button>
    `).join("");
    return `
      <article class="owner-entry">
        ${photoUrl ? `<img src="${photoUrl}" alt="${escapeHTML(listing.name)} cover">` : ""}
        <div class="owner-entry-info">
          <strong>${escapeHTML(listing.name)}</strong>
          <small>${escapeHTML(listing.type)} · ${escapeHTML(listing.platform || "Android")} · ${escapeHTML(listing.genre)} · ${listing.releases.length} ${listing.releases.length === 1 ? "release" : "releases"} · latest v${escapeHTML(latestVersion)}</small>
        </div>
        <details class="release-history">
          <summary>Release history (${listing.releases.length})</summary>
          <div>${releaseHistory}</div>
        </details>
        <button class="delete-entry" data-delete-id="${escapeHTML(listing.id)}">Delete</button>
      </article>
    `;
  }).join("");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3200);
}

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    activeType = button.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach((chip) => {
      const selected = chip === button;
      chip.classList.toggle("selected", selected);
      chip.setAttribute("aria-pressed", String(selected));
    });
    renderListings();
  });
});

document.querySelectorAll("[data-store-filter]").forEach((link) => {
  link.addEventListener("click", () => {
    activeType = link.dataset.storeFilter;
    document.querySelectorAll(".filter-chip").forEach((chip) => {
      const selected = chip.dataset.filter === activeType;
      chip.classList.toggle("selected", selected);
      chip.setAttribute("aria-pressed", String(selected));
    });
    renderListings();
  });
});

document.querySelectorAll(".category-tile").forEach((button) => {
  button.addEventListener("click", () => {
    activeGenre = button.dataset.genre;
    document.querySelectorAll(".category-tile").forEach((tile) => tile.classList.toggle("selected", tile === button));
    renderListings();
  });
});

searchInput.addEventListener("input", renderListings);
sortSelect.addEventListener("change", renderListings);
grid.addEventListener("click", (event) => {
  const detailButton = event.target.closest(".details-button");
  if (detailButton) {
    const listing = getCatalogListings().find((item) => item.id === detailButton.dataset.listingId);
    if (listing) showDetail(listing, true);
    return;
  }
  const button = event.target.closest(".get-button");
  if (!button) return;
  if (button.dataset.ownerListing === "true") {
    const listing = userListings.find((item) => item.id === button.dataset.listingId);
    const release = listing?.releases.at(-1);
    if (release) downloadRelease(release);
    return;
  }
  showToast(`${button.dataset.listingId.replace("sample:", "")} is a sample listing. Download links aren't connected yet.`);
});
detailPage.addEventListener("click", (event) => {
  const downloadButton = event.target.closest(".detail-download, .history-download");
  if (!downloadButton) return;
  const listing = userListings.find((item) => item.id === downloadButton.dataset.listingId);
  if (downloadButton.dataset.ownerListing === "true" && listing) {
    const release = listing.releases.at(-1);
    if (release) downloadRelease(release);
    return;
  }
  if (downloadButton.classList.contains("history-download") && listing) {
    const release = listing.releases[Number(downloadButton.dataset.releaseIndex)];
    if (release) downloadRelease(release);
    return;
  }
  showToast(`${downloadButton.dataset.listingId.replace("sample:", "")} is a sample listing. Download links aren't connected yet.`);
});
document.querySelector("#clear-filters").addEventListener("click", () => {
  activeType = "All";
  activeGenre = "All";
  searchInput.value = "";
  document.querySelectorAll(".filter-chip").forEach((chip, index) => {
    chip.classList.toggle("selected", index === 0);
    chip.setAttribute("aria-pressed", String(index === 0));
  });
  document.querySelectorAll(".category-tile").forEach((tile, index) => tile.classList.toggle("selected", index === 0));
  renderListings();
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
  if (event.key === "Escape" && document.activeElement === searchInput) searchInput.blur();
});

const listingForm = document.querySelector("#listing-form");
const formMessage = document.querySelector("#form-message");
const coverInput = listingForm.elements.cover;
const uploadPreview = document.querySelector("#upload-preview");
const previewImage = document.querySelector("#preview-image");
const previewName = document.querySelector("#preview-name");
let previewUrl;

coverInput.addEventListener("change", () => {
  const file = coverInput.files[0];
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  if (!file) {
    uploadPreview.hidden = true;
    previewImage.removeAttribute("src");
    return;
  }
  previewUrl = URL.createObjectURL(file);
  previewImage.src = previewUrl;
  previewName.textContent = file.name;
  uploadPreview.hidden = false;
});

listingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = listingForm.querySelector(".submit-button");
  submitButton.disabled = true;
  formMessage.textContent = "Saving listing and release...";

  try {
    const formData = new FormData(listingForm);
    const name = formData.get("name").trim();
    const type = formData.get("type");
    const platform = formData.get("platform");
    const genre = formData.get("genre");
    const version = formData.get("version").trim();
    const description = formData.get("description").trim();
    const cover = coverInput.files[0] || null;
    const releaseFile = listingForm.elements.release.files[0];
    const normalizedName = name.toLocaleLowerCase();
    const existing = userListings.find((listing) =>
      listing.type === type &&
      (listing.platform || "Android") === platform &&
      listing.name.trim().toLocaleLowerCase() === normalizedName
    );

    if (existing?.releases.some((release) => release.version === version)) {
      throw new Error(`Version ${version} already exists. Enter a new version number to add a release.`);
    }
    if (!existing && !description) throw new Error("Add a description for this new listing.");
    if (!existing && !cover) throw new Error("Add a cover image for this new listing.");
    if (cover && !cover.type.startsWith("image/")) throw new Error("The cover file must be an image.");
    if (cover && cover.size > 10 * 1024 * 1024) throw new Error("Cover images must be 10 MB or smaller.");
    if (!releaseFile) throw new Error("Choose a release file to upload.");

    const listing = {
      id: existing?.id || crypto.randomUUID(),
      name,
      type,
      platform,
      genre,
      description: description || existing?.description || "",
      photo: cover || existing?.photo,
      releases: [
        ...(existing?.releases || []),
        {
          version,
          file: releaseFile,
          fileName: releaseFile.name,
          uploadedAt: new Date().toISOString(),
        },
      ],
    };

    await saveStoredListing(listing);
    userListings = await getStoredListings();
    renderListings();
    renderOwnerListings();
    listingForm.reset();
    uploadPreview.hidden = true;
    previewImage.removeAttribute("src");
    previewName.textContent = "";
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = undefined;
    formMessage.textContent = existing
      ? `${name} updated with release v${version}. Previous releases are kept in history.`
      : `${name} was added with release v${version}.`;
    showToast(existing ? `New ${name} release saved.` : `${name} added to this browser's store.`);
  } catch (error) {
    formMessage.textContent = error.message;
    showToast(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#owner-list-items").addEventListener("click", async (event) => {
  const downloadButton = event.target.closest(".history-download");
  if (downloadButton) {
    const listing = userListings.find((item) => item.id === downloadButton.dataset.listingId);
    const release = listing?.releases[Number(downloadButton.dataset.releaseIndex)];
    if (release) downloadRelease(release);
    return;
  }

  const deleteButton = event.target.closest(".delete-entry");
  if (!deleteButton) return;
  const listing = userListings.find((item) => item.id === deleteButton.dataset.deleteId);
  if (!listing || !window.confirm(`Delete ${listing.name} and all its stored releases?`)) return;
  try {
    await removeStoredListing(listing.id);
    userListings = await getStoredListings();
    renderListings();
    renderOwnerListings();
    showToast(`${listing.name} and its releases were deleted.`);
  } catch (error) {
    showToast(error.message);
  }
});

renderListings();
window.addEventListener("hashchange", routeFromHash);
getStoredListings().then((savedListings) => {
  userListings = savedListings;
  renderListings();
  renderOwnerListings();
  routeFromHash();
}).catch((error) => {
  formMessage.textContent = `Storage error: ${error.message}`;
  listingForm.querySelector(".submit-button").disabled = true;
  showToast(error.message);
  routeFromHash();
});
