const DB_NAME = "CinematicaDB";
const STORE = "videos";

let db;

// INIT
async function initDB() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);

        req.onupgradeneeded = e => {
            db = e.target.result;
            db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        };

        req.onsuccess = e => {
            db = e.target.result;
            resolve();
        };

        req.onerror = reject;
    });
}

// ADD VIDEO
async function addVideo(file) {
    const reader = new FileReader();

    reader.onload = async () => {
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);

        store.add({
            name: file.name,
            data: reader.result,
            date: Date.now()
        });

        tx.oncomplete = renderVideos;
    };

    reader.readAsDataURL(file);
}

// GET ALL
function getVideos() {
    return new Promise(resolve => {
        const tx = db.transaction(STORE, "readonly");
        const store = tx.objectStore(STORE);

        const req = store.getAll();

        req.onsuccess = () => resolve(req.result);
    });
}

// DELETE
function deleteVideo(id) {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = renderVideos;
}

// RENDER
async function renderVideos() {
    const grid = document.getElementById("videosGrid");
    const badge = document.getElementById("videoCountBadge");

    const videos = await getVideos();

    if (!videos.length) {
        grid.innerHTML = `<div class="col-span-full text-center opacity-50">Нет видео</div>`;
        badge.innerText = "0 видео";
        return;
    }

    badge.innerText = videos.length + " видео";

    grid.innerHTML = videos.map(v => `
        <div class="video-card bg-base-100 p-3 rounded-xl shadow flex flex-col">
            
            <video src="${v.data}" class="h-40 object-cover rounded cursor-pointer"
                onclick="playVideo('${v.data}','${v.name}')"></video>

            <h3 class="mt-2 text-sm font-bold line-clamp-1">${v.name}</h3>

            <div class="flex gap-2 mt-2">
                <button class="btn btn-xs btn-primary flex-1"
                    onclick="playVideo('${v.data}','${v.name}')">▶</button>

                <button class="btn btn-xs btn-error"
                    onclick="deleteVideo(${v.id})">🗑</button>
            </div>

        </div>
    `).join("");
}

// PLAY
function playVideo(src, name) {
    const modal = document.getElementById("videoModal");
    const player = document.getElementById("modalVideoPlayer");

    player.src = src;
    document.getElementById("modalVideoTitle").innerText = name;

    modal.showModal();
}

// CLOSE
function closeModal() {
    document.getElementById("videoModal").close();
}

// THEME
function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute("data-theme");

    const newTheme = current === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);

    document.getElementById("themeIcon").className =
        newTheme === "dark" ? "fas fa-sun" : "fas fa-moon";
}

// LOAD THEME
(function () {
    const saved = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", saved);

    window.addEventListener("DOMContentLoaded", () => {
        document.getElementById("themeIcon").className =
            saved === "dark" ? "fas fa-sun" : "fas fa-moon";
    });
})();

// EVENTS
document.getElementById("videoUploadInput").addEventListener("change", e => {
    [...e.target.files].forEach(addVideo);
});

// START
initDB().then(renderVideos);