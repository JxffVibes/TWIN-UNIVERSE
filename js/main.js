"use strict";

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // 1. ELEMENTS AND STORAGE
    // =====================================

    const $ = selector => document.querySelector(selector);

    const welcomeScreen = $("#welcome-screen");
    const universeScreen = $("#universe-screen");

    const enterButton = $("#enter-universe");
    const backButton = $("#back-button");
    const starsContainer = $("#stars");

    const minecraftContent = $("#minecraft-content");
    const notebookContent = $("#notebook-content");
    const memoryContent = $("#memory-content");
    const robloxContent = $("#roblox-content");

    const rooms = {
        minecraft: $("#room-minecraft"),
        notebook: $("#room-notebook"),
        memory: $("#room-memory"),
        roblox: $("#room-roblox")
    };

    const STORAGE_KEYS = {
        worlds: "twinn_universe_worlds",
        notes: "twinn_universe_notes",
        memories: "twinn_universe_memories",
        roblox: "twinn_universe_roblox"
    };

    function loadData(key) {
        try {
            const parsed = JSON.parse(localStorage.getItem(key) || "[]");
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            console.error("Storage loading error:", error);
            return [];
        }
    }

    function saveData(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error("Storage saving error:", error);
            alert(
                "Unable to save your information. Your browser storage may be full. " +
                "Try using a smaller image or removing an old memory."
            );
            return false;
        }
    }

    let worlds = loadData(STORAGE_KEYS.worlds);
    let notes = loadData(STORAGE_KEYS.notes);
    let memories = loadData(STORAGE_KEYS.memories);
    let robloxEntries = loadData(STORAGE_KEYS.roblox);
    let currentRobloxId = null;
    let pendingRobloxRecording = null;
    let robloxRecorder = null;
    let robloxRecordChunks = [];

    let currentScreen = "welcome";
    let currentWorldId = null;
    let currentNoteId = null;
    let currentMemoryId = null;

    let activeNoteFilter = "all";
    let activeMemoryFilter = "all";

    // =====================================
    // 2. GENERAL UTILITIES
    // =====================================

    function createId() {
        if (window.crypto && crypto.randomUUID) {
            return crypto.randomUUID();
        }

        return Date.now().toString(36) +
            Math.random().toString(36).slice(2);
    }

    function today() {
        const date = new Date();

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    function formatDate(value) {
        if (!value) return "Not specified";

        const parts = String(value).split("-");

        if (parts.length !== 3) return value;

        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    function getWorld(id) {
        return worlds.find(item => item.id === id);
    }

    function getNote(id) {
        return notes.find(item => item.id === id);
    }

    function getMemory(id) {
        return memories.find(item => item.id === id);
    }

    function detailRow(label, value) {
        return `
            <div class="detail-row">
                <span>${escapeHTML(label)}</span>
                <p>${escapeHTML(value || "Not specified")}</p>
            </div>
        `;
    }

    function scrollTop() {
        window.scrollTo({ top: 0, behavior: "auto" });
    }

    // =====================================
    // 3. BACKGROUND STARS
    // =====================================

    function createStars() {
        if (!starsContainer) return;

        const characters = ["✦", "✧", "·", "⋆"];

        for (let i = 0; i < 45; i++) {
            const star = document.createElement("span");

            star.className = "star-particle";
            star.textContent = characters[
                Math.floor(Math.random() * characters.length)
            ];

            star.style.left = Math.random() * 100 + "%";
            star.style.top = Math.random() * 100 + "%";
            star.style.fontSize = (Math.random() * 12 + 7) + "px";
            star.style.animationDelay = Math.random() * 4 + "s";

            starsContainer.appendChild(star);
        }
    }

    // =====================================
    // 4. SCREEN NAVIGATION
    // =====================================

    function showScreen(screenName, direction = "forward") {
        const allScreens = [
            welcomeScreen,
            universeScreen,
            ...Object.values(rooms)
        ];

        let targetScreen;

        if (screenName === "welcome") {
            targetScreen = welcomeScreen;
        } else if (screenName === "universe") {
            targetScreen = universeScreen;
        } else {
            targetScreen = rooms[screenName];
        }

        if (!targetScreen) return;

        allScreens.forEach(screen => {
            screen.classList.add("hidden");
            screen.classList.remove(
                "screen-enter",
                "screen-exit",
                "screen-enter-back"
            );
        });

        targetScreen.classList.remove("hidden");

        targetScreen.classList.add(
            direction === "back"
                ? "screen-enter-back"
                : "screen-enter"
        );

        currentScreen = screenName;

        if (screenName === "minecraft") renderMinecraft();
        if (screenName === "notebook") renderNotebook();
        if (screenName === "memory") renderMemoryIsland();
        if (screenName === "roblox") renderRobloxIsland();

        scrollTop();
    }

    function enterUniverse() {
        if (currentScreen !== "welcome") return;

        history.pushState(
            { screen: "universe" },
            "",
            "#universe"
        );

        showScreen("universe");
    }

    function openIsland(islandName) {
        if (!rooms[islandName]) return;

        history.pushState(
            { screen: islandName },
            "",
            "#" + islandName
        );

        showScreen(islandName);
    }

    function returnToUniverse() {
        if (currentScreen === "universe" || currentScreen === "welcome") {
            return;
        }

        if (history.state?.screen === currentScreen) {
            history.back();
        } else {
            history.pushState(
                { screen: "universe" },
                "",
                "#universe"
            );

            showScreen("universe", "back");
        }
    }

    function returnToWelcome() {
        if (currentScreen === "welcome") return;

        history.pushState(
            { screen: "welcome" },
            "",
            "#welcome"
        );

        showScreen("welcome", "back");
    }

    window.addEventListener("popstate", event => {
        const screen = event.state?.screen || "welcome";

        if (
            screen === "minecraft" ||
            screen === "notebook" ||
            screen === "memory" ||
            screen === "roblox"
        ) {
            showScreen(screen, "back");
        } else if (screen === "universe") {
            showScreen("universe", "back");
        } else {
            showScreen("welcome", "back");
        }
    });

    // =====================================
    // 5. MINECRAFT WORLD
    // =====================================

    function renderMinecraft() {
        const sortedWorlds = [...worlds].sort((a, b) =>
            (b.updatedAt || "").localeCompare(a.updatedAt || "")
        );

        minecraftContent.innerHTML = `
            <div class="section-heading">
                <div>
                    <h3>World Library</h3>
                    <p>${worlds.length} registered worlds</p>
                </div>

                <button class="primary-button" data-action="add-world">
                    + ADD NEW WORLD
                </button>
            </div>

            <div class="search-wrapper">
                <input
                    type="search"
                    id="world-search"
                    class="search-input"
                    placeholder="Search worlds..."
                    aria-label="Search worlds"
                >
            </div>

            <div id="world-list" class="record-list">
                ${renderWorldCards(sortedWorlds)}
            </div>
        `;
    }

    function renderWorldCards(list) {
        if (!list.length) {
            return `
                <div class="empty-state">
                    <div>🌌</div>
                    <h3>No worlds yet</h3>
                    <p>Your adventures will appear here.</p>
                    <p>Create your first Minecraft world!</p>
                </div>
            `;
        }

        return list.map(world => `
            <article class="record-card">
                <div class="record-card-header">
                    <div>
                        <h3>${escapeHTML(world.name)}</h3>
                        <p class="record-date">
                            Created: ${formatDate(world.creationDate)}
                        </p>
                    </div>
                    <span class="record-icon">⛏️</span>
                </div>

                <div class="record-meta">
                    <span>${escapeHTML(world.gameMode || "Game mode not specified")}</span>
                    <span>${escapeHTML(world.difficulty || "Difficulty not specified")}</span>
                </div>

                <button class="secondary-button"
                    data-action="view-world"
                    data-id="${escapeHTML(world.id)}">
                    VIEW WORLD →
                </button>
            </article>
        `).join("");
    }

    function renderWorldForm(id = null) {
        const world = id ? getWorld(id) : null;

        if (id && !world) return renderMinecraft();

        currentWorldId = id;

        minecraftContent.innerHTML = `
            <div class="form-panel">
                <div class="form-heading">
                    <h3>${world ? "Edit World" : "Add New World"}</h3>
                    <p>Keep track of your Minecraft adventures.</p>
                </div>

                <form id="world-form">

                    <h4 class="form-section-title">WORLD INFORMATION</h4>

                    <div class="form-group">
                        <label for="world-name">World Name *</label>
                        <input type="text" id="world-name" name="name"
                            maxlength="100" required
                            value="${escapeHTML(world?.name || "")}"
                            placeholder="Enter world name">
                    </div>

                    <div class="form-group">
                        <label for="world-seed">World Seed</label>
                        <input type="text" id="world-seed" name="seed"
                            value="${escapeHTML(world?.seed || "")}"
                            placeholder="Enter world seed">
                    </div>

                    <div class="form-grid">
                        <div class="form-group">
                            <label for="world-creation">World Creation Date</label>
                            <input type="date" id="world-creation" name="creationDate"
                                value="${escapeHTML(world?.creationDate || "")}">
                        </div>

                        <div class="form-group">
                            <label for="world-last-played">Last Played</label>
                            <input type="date" id="world-last-played" name="lastPlayed"
                                value="${escapeHTML(world?.lastPlayed || "")}">
                        </div>
                    </div>

                    <div class="form-grid">
                        <div class="form-group">
                            <label for="world-difficulty">Difficulty</label>
                            <select id="world-difficulty" name="difficulty">
                                <option value="">Select difficulty</option>
                                ${["Peaceful", "Easy", "Normal", "Hard"].map(value => `
                                    <option value="${value}"
                                        ${world?.difficulty === value ? "selected" : ""}>
                                        ${value}
                                    </option>
                                `).join("")}
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="world-mode">Game Mode</label>
                            <select id="world-mode" name="gameMode">
                                <option value="">Select game mode</option>
                                ${["Survival", "Creative", "Adventure", "Spectator", "Hardcore"].map(value => `
                                    <option value="${value}"
                                        ${world?.gameMode === value ? "selected" : ""}>
                                        ${value}
                                    </option>
                                `).join("")}
                            </select>
                        </div>
                    </div>

                    <div class="form-group">
                        <label>Coordinates of Spawn Point (X, Y, Z)</label>
                        <div class="form-grid coordinates-grid">
                            <input type="number" name="spawnX" placeholder="X"
                                value="${escapeHTML(world?.spawnX ?? "")}">
                            <input type="number" name="spawnY" placeholder="Y"
                                value="${escapeHTML(world?.spawnY ?? "")}">
                            <input type="number" name="spawnZ" placeholder="Z"
                                value="${escapeHTML(world?.spawnZ ?? "")}">
                        </div>
                    </div>

                    <div class="form-divider"></div>
                    <h4 class="form-section-title">ADDITIONAL INFORMATION</h4>

                    <div class="form-group">
                        <label for="world-description">World Description</label>
                        <textarea id="world-description" name="description"
                            rows="4" placeholder="Describe this world...">${escapeHTML(world?.description || "")}</textarea>
                    </div>

                    <div class="form-group">
                        <label for="world-goals">Goals & Plans</label>
                        <textarea id="world-goals" name="goals"
                            rows="4" placeholder="What do you want to accomplish?">${escapeHTML(world?.goals || "")}</textarea>
                    </div>

                    <div class="form-group">
                        <label for="world-notes">Important Notes</label>
                        <textarea id="world-notes" name="importantNotes"
                            rows="4" placeholder="Anything important to remember...">${escapeHTML(world?.importantNotes || "")}</textarea>
                    </div>

                    <div class="form-actions">
                        <button type="submit" class="primary-button">
                            ${world ? "UPDATE WORLD" : "SAVE WORLD"}
                        </button>
                        <button type="button" class="cancel-button"
                            data-action="cancel-world">CANCEL</button>
                    </div>
                </form>
            </div>
        `;
    }

    function saveWorld(form) {
        const data = new FormData(form);
        const previous = currentWorldId ? getWorld(currentWorldId) : null;
        const value = name => String(data.get(name) || "").trim();

        const world = {
            id: previous?.id || createId(),
            name: value("name"),
            seed: value("seed"),
            creationDate: value("creationDate"),
            difficulty: value("difficulty"),
            gameMode: value("gameMode"),
            spawnX: value("spawnX"),
            spawnY: value("spawnY"),
            spawnZ: value("spawnZ"),
            description: value("description"),
            goals: value("goals"),
            importantNotes: value("importantNotes"),
            lastPlayed: value("lastPlayed"),
            createdAt: previous?.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        const updated = previous
            ? worlds.map(item => item.id === previous.id ? world : item)
            : [...worlds, world];

        if (!saveData(STORAGE_KEYS.worlds, updated)) return;

        worlds = updated;
        currentWorldId = world.id;
        renderWorldDetails(world.id);
    }

    function renderWorldDetails(id) {
        const world = getWorld(id);

        if (!world) return renderMinecraft();

        currentWorldId = id;

        const coordinate = (x, y, z) => {
            if (x === "" && y === "" && z === "") return "Not specified";

            return `X: ${escapeHTML(x || "—")} | Y: ${escapeHTML(y || "—")} | Z: ${escapeHTML(z || "—")}`;
        };

        minecraftContent.innerHTML = `
            <div class="detail-panel">
                <div class="detail-header">
                    <span class="detail-icon">⛏️</span>
                    <h3>${escapeHTML(world.name)}</h3>
                    <p>WORLD DETAILS</p>
                </div>

                <div class="detail-section">
                    <h4>WORLD INFORMATION</h4>
                    ${detailRow("World Name", world.name)}
                    ${detailRow("World Seed", world.seed)}
                    ${detailRow("World Creation Date", formatDate(world.creationDate))}
                    ${detailRow("Difficulty", world.difficulty)}
                    ${detailRow("Game Mode", world.gameMode)}
                    ${detailRow("Spawn Coordinates", coordinate(world.spawnX, world.spawnY, world.spawnZ))}
                </div>

                <div class="detail-section">
                    <h4>ADDITIONAL INFORMATION</h4>
                    ${detailRow("World Description", world.description)}
                    ${detailRow("Goals & Plans", world.goals)}
                    ${detailRow("Important Notes", world.importantNotes)}
                    ${detailRow("Last Played", formatDate(world.lastPlayed))}
                </div>

                <div class="form-actions">
                    <button class="primary-button" data-action="edit-world"
                        data-id="${escapeHTML(id)}">EDIT WORLD</button>
                    <button class="delete-button" data-action="delete-world"
                        data-id="${escapeHTML(id)}">DELETE WORLD</button>
                    <button class="cancel-button" data-action="back-world-list">
                        BACK TO WORLDS
                    </button>
                </div>
            </div>
        `;
    }

    function deleteWorld(id) {
        const world = getWorld(id);
        if (!world) return;

        if (!confirm(`Are you sure you want to delete "${world.name}"?\n\nThis action cannot be undone.`)) {
            return;
        }

        const updated = worlds.filter(item => item.id !== id);
        if (!saveData(STORAGE_KEYS.worlds, updated)) return;

        worlds = updated;
        currentWorldId = null;
        renderMinecraft();
    }

    // =====================================
    // 6. TWINN NOTEBOOK
    // =====================================

    function renderNotebook() {
        const sorted = [...notes].sort((a, b) => {
            if (a.pinned !== b.pinned) {
                return Number(b.pinned) - Number(a.pinned);
            }

            return (b.date || "").localeCompare(a.date || "");
        });

        notebookContent.innerHTML = `
            <div class="section-heading">
                <div>
                    <h3>Our Notebook</h3>
                    <p>${notes.length} registered notes</p>
                </div>
                <button class="primary-button" data-action="add-note">
                    + CREATE NEW NOTE
                </button>
            </div>

            <div class="search-wrapper">
                <input type="search" id="note-search"
                    class="search-input" placeholder="Search notes..."
                    aria-label="Search notes">
            </div>

            <div class="note-filters">
                <button class="filter-button active" data-filter="all">ALL NOTES</button>
                <button class="filter-button" data-filter="favorites">⭐ FAVORITES</button>
                <button class="filter-button" data-filter="pinned">📌 PINNED</button>
            </div>

            <div id="note-list" class="record-list">
                ${renderNoteCards(sorted)}
            </div>
        `;
    }

    function renderNoteCards(list) {
        if (!list.length) {
            return `
                <div class="empty-state">
                    <div>📖</div>
                    <h3>No notes yet</h3>
                    <p>Your stories and memories will appear here.</p>
                    <p>Start writing your first note!</p>
                </div>
            `;
        }

        return list.map(note => `
            <article class="record-card">
                <div class="record-card-header">
                    <div>
                        <h3>${note.pinned ? "📌 " : ""}${escapeHTML(note.title)}</h3>
                        <p class="record-date">${formatDate(note.date)}</p>
                    </div>
                    <span class="record-icon">${note.favorite ? "⭐" : "📖"}</span>
                </div>

                <p class="note-preview">
                    ${escapeHTML(note.content).slice(0, 140)}${note.content.length > 140 ? "..." : ""}
                </p>

                <div class="record-meta">
                    <span>${escapeHTML(note.author || "Unknown author")}</span>
                    ${note.tags?.length ? `<span>${escapeHTML(note.tags.join(", "))}</span>` : ""}
                </div>

                <button class="secondary-button" data-action="view-note"
                    data-id="${escapeHTML(note.id)}">READ NOTE →</button>
            </article>
        `).join("");
    }

    function renderNoteForm(id = null) {
        const note = id ? getNote(id) : null;
        if (id && !note) return renderNotebook();

        currentNoteId = id;

        notebookContent.innerHTML = `
            <div class="form-panel">
                <div class="form-heading">
                    <h3>${note ? "Edit Note" : "Create New Note"}</h3>
                    <p>Write down anything you want to remember.</p>
                </div>

                <form id="note-form">
                    <div class="form-group">
                        <label for="note-title">Note Title *</label>
                        <input type="text" id="note-title" name="title"
                            maxlength="150" required
                            value="${escapeHTML(note?.title || "")}"
                            placeholder="Give your note a title">
                    </div>

                    <div class="form-grid">
                        <div class="form-group">
                            <label for="note-date">Date</label>
                            <input type="date" id="note-date" name="date"
                                value="${escapeHTML(note?.date || today())}">
                        </div>

                        <div class="form-group">
                            <label for="note-author">Author</label>
                            <input type="text" id="note-author" name="author"
                                maxlength="100"
                                value="${escapeHTML(note?.author || "")}"
                                placeholder="Who wrote this?">
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="note-content">Description / Content *</label>
                        <textarea id="note-content" name="content" rows="7"
                            required placeholder="Write your experience, gossip, memories, facts or anything...">${escapeHTML(note?.content || "")}</textarea>
                    </div>

                    <div class="form-group">
                        <label for="note-details">Additional Details</label>
                        <textarea id="note-details" name="details" rows="4"
                            placeholder="Anything else you want to add...">${escapeHTML(note?.details || "")}</textarea>
                    </div>

                    <div class="form-group">
                        <label for="note-tags">Tags (optional)</label>
                        <input type="text" id="note-tags" name="tags"
                            value="${escapeHTML(note?.tags?.join(", ") || "")}"
                            placeholder="Example: Minecraft, funny, plans">
                        <small class="field-hint">Separate tags using commas.</small>
                    </div>

                    <div class="note-options">
                        <label class="check-option">
                            <input type="checkbox" name="favorite" ${note?.favorite ? "checked" : ""}>
                            <span>⭐ Add to Favorites</span>
                        </label>

                        <label class="check-option">
                            <input type="checkbox" name="pinned" ${note?.pinned ? "checked" : ""}>
                            <span>📌 Pin Note</span>
                        </label>
                    </div>

                    <div class="form-actions">
                        <button type="submit" class="primary-button">
                            ${note ? "UPDATE NOTE" : "SAVE NOTE"}
                        </button>
                        <button type="button" class="cancel-button"
                            data-action="cancel-note">CANCEL</button>
                    </div>
                </form>
            </div>
        `;
    }

    function saveNote(form) {
        const data = new FormData(form);
        const previous = currentNoteId ? getNote(currentNoteId) : null;
        const value = name => String(data.get(name) || "").trim();

        const note = {
            id: previous?.id || createId(),
            title: value("title"),
            date: value("date"),
            author: value("author"),
            content: value("content"),
            details: value("details"),
            tags: value("tags").split(",").map(tag => tag.trim()).filter(Boolean),
            favorite: data.get("favorite") === "on",
            pinned: data.get("pinned") === "on",
            createdAt: previous?.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        const updated = previous
            ? notes.map(item => item.id === previous.id ? note : item)
            : [...notes, note];

        if (!saveData(STORAGE_KEYS.notes, updated)) return;

        notes = updated;
        currentNoteId = note.id;
        renderNoteDetails(note.id);
    }

    function renderNoteDetails(id) {
        const note = getNote(id);
        if (!note) return renderNotebook();

        currentNoteId = id;

        notebookContent.innerHTML = `
            <div class="detail-panel">
                <div class="detail-header">
                    <span class="detail-icon">${note.pinned ? "📌" : "📖"}</span>
                    <h3>${escapeHTML(note.title)}</h3>
                    <p>NOTE DETAILS</p>

                    <div class="note-status">
                        ${note.favorite ? "<span>⭐ FAVORITE</span>" : ""}
                        ${note.pinned ? "<span>📌 PINNED</span>" : ""}
                    </div>
                </div>

                <div class="detail-section">
                    <h4>NOTE INFORMATION</h4>
                    ${detailRow("Date", formatDate(note.date))}
                    ${detailRow("Author", note.author)}
                </div>

                <div class="detail-section">
                    <h4>DESCRIPTION / CONTENT</h4>
                    <div class="long-text">${escapeHTML(note.content || "No content")}</div>
                </div>

                <div class="detail-section">
                    <h4>ADDITIONAL DETAILS</h4>
                    <div class="long-text">${escapeHTML(note.details || "No additional details")}</div>
                </div>

                <div class="detail-section">
                    <h4>TAGS</h4>
                    <div class="tag-list">
                        ${note.tags?.length
                            ? note.tags.map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join("")
                            : "<span>No tags</span>"}
                    </div>
                </div>

                <div class="form-actions">
                    <button class="primary-button" data-action="edit-note"
                        data-id="${escapeHTML(id)}">EDIT NOTE</button>

                    <button class="secondary-button" data-action="toggle-favorite"
                        data-id="${escapeHTML(id)}">
                        ${note.favorite ? "REMOVE FAVORITE" : "ADD TO FAVORITES"}
                    </button>

                    <button class="secondary-button" data-action="toggle-pin"
                        data-id="${escapeHTML(id)}">
                        ${note.pinned ? "UNPIN NOTE" : "PIN NOTE"}
                    </button>

                    <button class="delete-button" data-action="delete-note"
                        data-id="${escapeHTML(id)}">DELETE NOTE</button>

                    <button class="cancel-button" data-action="back-note-list">
                        BACK TO NOTES
                    </button>
                </div>
            </div>
        `;
    }

    function deleteNote(id) {
        const note = getNote(id);
        if (!note) return;

        if (!confirm(`Are you sure you want to delete "${note.title}"?\n\nThis action cannot be undone.`)) {
            return;
        }

        const updated = notes.filter(item => item.id !== id);
        if (!saveData(STORAGE_KEYS.notes, updated)) return;

        notes = updated;
        currentNoteId = null;
        renderNotebook();
    }

    function toggleNoteProperty(id, property) {
        const note = getNote(id);
        if (!note) return;

        const updated = notes.map(item => {
            if (item.id !== id) return item;

            return {
                ...item,
                [property]: !item[property],
                updatedAt: new Date().toISOString()
            };
        });

        if (!saveData(STORAGE_KEYS.notes, updated)) return;

        notes = updated;
        renderNoteDetails(id);
    }

    // =====================================
    // 7. MEMORY ISLAND
    // =====================================

    function renderMemoryIsland() {
        const sorted = [...memories].sort((a, b) => {
            if (a.favorite !== b.favorite) {
                return Number(b.favorite) - Number(a.favorite);
            }

            return (b.date || "").localeCompare(a.date || "");
        });

        memoryContent.innerHTML = `
            <div class="section-heading">
                <div>
                    <h3>Our Memories</h3>
                    <p>${memories.length} saved memories</p>
                </div>

                <button class="primary-button" data-action="add-memory">
                    + ADD MEMORY
                </button>
            </div>

            <div class="search-wrapper">
                <input type="search" id="memory-search"
                    class="search-input"
                    placeholder="Search memories..."
                    aria-label="Search memories">
            </div>

            <div class="memory-filters">
                <button class="filter-button active" data-memory-filter="all">
                    ALL MEMORIES
                </button>
                <button class="filter-button" data-memory-filter="favorites">
                    ⭐ FAVORITES
                </button>
            </div>

            <div id="memory-list" class="memory-grid">
                ${renderMemoryCards(sorted)}
            </div>
        `;
    }

    function renderMemoryCards(list) {
        if (!list.length) {
            return `
                <div class="empty-state" style="grid-column:1/-1">
                    <div>📸</div>
                    <h3>No memories yet</h3>
                    <p>Your favorite moments will live here.</p>
                    <p>Create your first memory and give it a place in this island!</p>
                </div>
            `;
        }

        return list.map(memory => `
            <article class="memory-card">
                <img
                    class="memory-card-image"
                    src="${escapeHTML(memory.image)}"
                    alt="${escapeHTML(memory.title)}"
                    loading="lazy"
                >

                <div class="memory-card-body">
                    <h3>${memory.favorite ? "⭐ " : ""}${escapeHTML(memory.title)}</h3>
                    <p class="memory-card-date">${formatDate(memory.date)}</p>

                    <p class="memory-card-description">
                        ${escapeHTML(memory.description || "A moment worth remembering.").slice(0, 90)}
                        ${memory.description?.length > 90 ? "..." : ""}
                    </p>

                    <div class="memory-card-actions">
                        <button data-action="view-memory"
                            data-id="${escapeHTML(memory.id)}">
                            VIEW
                        </button>

                        <button class="memory-favorite"
                            data-action="toggle-memory-favorite"
                            data-id="${escapeHTML(memory.id)}"
                            aria-label="Toggle favorite">
                            ${memory.favorite ? "★" : "☆"}
                        </button>
                    </div>
                </div>
            </article>
        `).join("");
    }

    function renderMemoryForm(id = null) {
        const memory = id ? getMemory(id) : null;

        if (id && !memory) return renderMemoryIsland();

        currentMemoryId = id;

        memoryContent.innerHTML = `
            <div class="form-panel">
                <div class="form-heading">
                    <h3>${memory ? "Edit Memory" : "Create a Memory"}</h3>
                    <p>Save a moment that you don't want to forget.</p>
                </div>

                <form id="memory-form">

                    <div class="form-group">
                        <label for="memory-title">Memory Title *</label>
                        <input
                            type="text"
                            id="memory-title"
                            name="title"
                            maxlength="120"
                            required
                            value="${escapeHTML(memory?.title || "")}"
                            placeholder="Give this memory a name">
                    </div>

                    <div class="form-group">
                        <label for="memory-date">Memory Date *</label>
                        <input
                            type="date"
                            id="memory-date"
                            name="date"
                            required
                            value="${escapeHTML(memory?.date || today())}">
                    </div>

                    <div class="form-group">
                        <label for="memory-description">Description</label>
                        <textarea
                            id="memory-description"
                            name="description"
                            rows="5"
                            maxlength="2000"
                            placeholder="Tell the story behind this photo...">${escapeHTML(memory?.description || "")}</textarea>
                    </div>

                    <div class="form-group">
                        <label>Memory Photo ${memory ? "(optional)" : "*"}</label>

                        <div class="memory-upload">
                            <span>📷 Choose from your phone: Gallery, Downloads, screenshots or SD card</span>
                            <input
                                type="file"
                                id="memory-image"
                                name="image"
                                accept="image/*"
                                ${memory ? "" : "required"}>
                            <p class="memory-image-hint">
                                Your phone's file picker lets you browse available photo folders.
                                Images are resized to help save browser storage.
                            </p>
                        </div>
                    </div>

                    ${memory ? `
                        <div class="form-group">
                            <label>Current Photo</label>
                            <img class="memory-preview"
                                src="${escapeHTML(memory.image)}"
                                alt="Current memory photo">
                        </div>
                    ` : ""}

                    <div class="note-options">
                        <label class="check-option">
                            <input type="checkbox" name="favorite"
                                ${memory?.favorite ? "checked" : ""}>
                            <span>⭐ Add to Favorites</span>
                        </label>
                    </div>

                    <div class="form-actions">
                        <button type="submit" class="primary-button">
                            ${memory ? "UPDATE MEMORY" : "SAVE MEMORY"}
                        </button>

                        <button type="button" class="cancel-button"
                            data-action="cancel-memory">
                            CANCEL
                        </button>
                    </div>
                </form>
            </div>
        `;
    }

    // Resize and compress uploaded photos before saving them.
    function compressImage(file) {
        return new Promise((resolve, reject) => {
            if (!file || !file.type.startsWith("image/")) {
                reject(new Error("Please select a valid image."));
                return;
            }

            if (file.size > 12 * 1024 * 1024) {
                reject(new Error("This photo is too large. Please choose an image under 12 MB."));
                return;
            }

            const reader = new FileReader();

            reader.onerror = () => reject(
                new Error("Unable to read this image.")
            );

            reader.onload = () => {
                const image = new Image();

                image.onerror = () => reject(
                    new Error("Unable to open this image.")
                );

                image.onload = () => {
                    const maxDimension = 1000;

                    let width = image.width;
                    let height = image.height;

                    if (width > maxDimension || height > maxDimension) {
                        const ratio = Math.min(
                            maxDimension / width,
                            maxDimension / height
                        );

                        width = Math.round(width * ratio);
                        height = Math.round(height * ratio);
                    }

                    const canvas = document.createElement("canvas");
                    canvas.width = width;
                    canvas.height = height;

                    const context = canvas.getContext("2d");

                    if (!context) {
                        reject(new Error("Unable to process this image."));
                        return;
                    }

                    context.fillStyle = "#ffffff";
                    context.fillRect(0, 0, width, height);
                    context.drawImage(image, 0, 0, width, height);

                    try {
                        resolve(canvas.toDataURL("image/jpeg", 0.72));
                    } catch (error) {
                        reject(new Error("Unable to compress this image."));
                    }
                };

                image.src = reader.result;
            };

            reader.readAsDataURL(file);
        });
    }

    async function saveMemory(form) {
        const data = new FormData(form);
        const previous = currentMemoryId ? getMemory(currentMemoryId) : null;

        const title = String(data.get("title") || "").trim();
        const date = String(data.get("date") || "").trim();
        const description = String(data.get("description") || "").trim();
        const file = form.querySelector("#memory-image")?.files?.[0];

        if (!title || !date) {
            alert("Please enter a title and date for this memory.");
            return;
        }

        let image = previous?.image || "";

        if (file) {
            try {
                image = await compressImage(file);
            } catch (error) {
                alert(error.message);
                return;
            }
        }

        if (!image) {
            alert("Please choose a photo for this memory.");
            return;
        }

        const memory = {
            id: previous?.id || createId(),
            title,
            date,
            description,
            image,
            favorite: data.get("favorite") === "on",
            createdAt: previous?.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        const updated = previous
            ? memories.map(item => item.id === previous.id ? memory : item)
            : [...memories, memory];

        if (!saveData(STORAGE_KEYS.memories, updated)) return;

        memories = updated;
        currentMemoryId = memory.id;

        renderMemoryDetails(memory.id);
    }

    function renderMemoryDetails(id) {
        const memory = getMemory(id);

        if (!memory) return renderMemoryIsland();

        currentMemoryId = id;

        memoryContent.innerHTML = `
            <div class="detail-panel">
                <div class="detail-header">
                    <span class="detail-icon">📸</span>
                    <h3>${escapeHTML(memory.title)}</h3>
                    <p>MEMORY DETAILS</p>

                    <div class="note-status">
                        ${memory.favorite ? "<span>⭐ FAVORITE</span>" : ""}
                    </div>
                </div>

                <img
                    class="memory-detail-image"
                    src="${escapeHTML(memory.image)}"
                    alt="${escapeHTML(memory.title)}">

                <div class="detail-section">
                    <h4>MEMORY INFORMATION</h4>
                    ${detailRow("Title", memory.title)}
                    ${detailRow("Date", formatDate(memory.date))}
                </div>

                <div class="detail-section">
                    <h4>THE STORY</h4>
                    <div class="long-text">
                        ${escapeHTML(memory.description || "No description added yet.")}
                    </div>
                </div>

                <div class="form-actions">
                    <button class="primary-button"
                        data-action="edit-memory"
                        data-id="${escapeHTML(id)}">
                        EDIT MEMORY
                    </button>

                    <button class="secondary-button"
                        data-action="toggle-memory-favorite"
                        data-id="${escapeHTML(id)}">
                        ${memory.favorite ? "REMOVE FAVORITE" : "ADD TO FAVORITES"}
                    </button>

                    <button class="delete-button"
                        data-action="delete-memory"
                        data-id="${escapeHTML(id)}">
                        DELETE MEMORY
                    </button>

                    <button class="cancel-button"
                        data-action="back-memory-list">
                        BACK TO MEMORIES
                    </button>
                </div>
            </div>
        `;
    }

    function toggleMemoryFavorite(id) {
        const memory = getMemory(id);
        if (!memory) return;

        const updated = memories.map(item => {
            if (item.id !== id) return item;

            return {
                ...item,
                favorite: !item.favorite,
                updatedAt: new Date().toISOString()
            };
        });

        if (!saveData(STORAGE_KEYS.memories, updated)) return;

        memories = updated;

        if (
            currentMemoryId === id &&
            memoryContent.querySelector(".detail-panel")
        ) {
            renderMemoryDetails(id);
        } else {
            filterMemories();
        }
    }

    function deleteMemory(id) {
        const memory = getMemory(id);
        if (!memory) return;

        if (!confirm(`Delete "${memory.title}"?\n\nThis will permanently remove this memory and its photo from this browser.`)) {
            return;
        }

        const updated = memories.filter(item => item.id !== id);

        if (!saveData(STORAGE_KEYS.memories, updated)) return;

        memories = updated;
        currentMemoryId = null;
        renderMemoryIsland();
    }


    // =====================================
    // ROBLOX WORLD — IndexedDB MEDIA STORAGE
    // =====================================

    const ROBLOX_DB_NAME = "twinn_universe_media";
    const ROBLOX_STORE = "media";

    function openRobloxDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(ROBLOX_DB_NAME, 1);
            request.onupgradeneeded = () => {
                if (!request.result.objectStoreNames.contains(ROBLOX_STORE)) {
                    request.result.createObjectStore(ROBLOX_STORE, { keyPath: "id" });
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async function putRobloxMedia(id, blob, name, type) {
        const db = await openRobloxDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(ROBLOX_STORE, "readwrite");
            tx.objectStore(ROBLOX_STORE).put({ id, blob, name, type });
            tx.oncomplete = () => { db.close(); resolve(id); };
            tx.onerror = () => { db.close(); reject(tx.error); };
        });
    }

    async function getRobloxMedia(id) {
        const db = await openRobloxDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(ROBLOX_STORE, "readonly");
            const request = tx.objectStore(ROBLOX_STORE).get(id);
            request.onsuccess = () => { db.close(); resolve(request.result || null); };
            request.onerror = () => { db.close(); reject(request.error); };
        });
    }

    async function deleteRobloxMedia(id) {
        const db = await openRobloxDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(ROBLOX_STORE, "readwrite");
            tx.objectStore(ROBLOX_STORE).delete(id);
            tx.oncomplete = () => { db.close(); resolve(); };
            tx.onerror = () => { db.close(); reject(tx.error); };
        });
    }

    function renderRobloxIsland() {
        const sorted = [...robloxEntries].sort((a, b) =>
            (b.date || "").localeCompare(a.date || "") ||
            (b.updatedAt || "").localeCompare(a.updatedAt || "")
        );
        robloxContent.innerHTML = `
            <div class="section-heading">
                <div><h3>Our Roblox Diary</h3><p>${robloxEntries.length} gaming memories</p></div>
                <button class="primary-button" data-action="add-roblox">+ ADD A DAY</button>
            </div>
            <div class="roblox-intro">
                <span>🎮 Games we played</span><span>💬 The tea & funny moments</span>
                <span>💗 Our favorite parts</span><span>📸 Photos, videos & voice notes</span>
            </div>
            <div class="search-wrapper">
                <input type="search" id="roblox-search" class="search-input"
                    placeholder="Search games or memories..." aria-label="Search Roblox memories">
            </div>
            <div id="roblox-list" class="record-list">
                ${renderRobloxCards(sorted)}
            </div>`;
    }

    function renderRobloxCards(list) {
        if (!list.length) return `<div class="empty-state">
            <div>🎮</div><h3>No Roblox memories yet</h3>
            <p>Add the games you played, the funniest moments and all the memories you want to keep here.</p>
        </div>`;
        return list.map(entry => `
            <article class="record-card roblox-record">
                <div class="record-card-header"><div>
                    <h3>${escapeHTML(entry.title || "Our Roblox day")}</h3>
                    <p class="record-date">${formatDate(entry.date)}</p>
                </div><span class="record-icon">🎮</span></div>
                <div class="record-meta"><span>${(entry.media || []).length} attachments</span>
                    <span>${entry.gamesPlayed ? escapeHTML(entry.gamesPlayed.slice(0, 52)) : "Gaming day"}</span></div>
                <p class="memory-card-description">${escapeHTML(entry.bestMoment || entry.gossip || "A day together in Roblox.")}</p>
                <button class="secondary-button" data-action="view-roblox" data-id="${escapeHTML(entry.id)}">OPEN MEMORY →</button>
            </article>`).join("");
    }

    function renderRobloxForm(id = null) {
        const entry = id ? robloxEntries.find(item => item.id === id) : null;
        if (id && !entry) return renderRobloxIsland();
        currentRobloxId = id;
        pendingRobloxRecording = null;
        robloxContent.innerHTML = `
            <div class="form-panel">
                <div class="form-heading"><h3>${entry ? "Edit Roblox Day" : "Save a Roblox Day"}</h3>
                    <p>Keep every little detail of the day you played together.</p></div>
                <form id="roblox-form">
                    <div class="form-group"><label for="roblox-title">Title (optional)</label>
                        <input id="roblox-title" name="title" maxlength="120" value="${escapeHTML(entry?.title || "")}" placeholder="e.g. The funniest Roblox night"></div>
                    <div class="form-group"><label for="roblox-date">Date *</label>
                        <input type="date" id="roblox-date" name="date" required value="${escapeHTML(entry?.date || today())}"></div>
                    <div class="form-group"><label for="roblox-played">Games we played</label>
                        <textarea id="roblox-played" name="gamesPlayed" rows="2" placeholder="Which Roblox games did we play?">${escapeHTML(entry?.gamesPlayed || "")}</textarea></div>
                    <div class="form-group"><label for="roblox-wishlist">Games we still want to play</label>
                        <textarea id="roblox-wishlist" name="gamesWanted" rows="2" placeholder="Games to try next time...">${escapeHTML(entry?.gamesWanted || "")}</textarea></div>
                    <div class="form-group"><label for="roblox-gossip">Good moments, funny things & the tea ☕</label>
                        <textarea id="roblox-gossip" name="gossip" rows="4" placeholder="Tell the story, the jokes and the gossip of the day...">${escapeHTML(entry?.gossip || "")}</textarea></div>
                    <div class="form-group"><label for="roblox-favorite">What we liked most 💗</label>
                        <textarea id="roblox-favorite" name="bestMoment" rows="3" placeholder="Our favorite part of the day...">${escapeHTML(entry?.bestMoment || "")}</textarea></div>
                    <div class="form-group"><label for="roblox-description">Extra description</label>
                        <textarea id="roblox-description" name="description" rows="3" placeholder="Anything else we want to remember...">${escapeHTML(entry?.description || "")}</textarea></div>
                    <div class="form-group"><label for="roblox-files">Photos and videos from your device</label>
                        <div class="memory-upload"><span>📁 Browse Gallery, Downloads, screenshots, files or SD card</span>
                            <input type="file" id="roblox-files" name="files" accept="image/*,video/*" multiple>
                            <p class="memory-image-hint">You can select multiple photos and videos. Files are stored in this browser on this device.</p></div>
                    </div>
                    <div class="form-group"><label>Voice note 🎙️</label>
                        <div class="voice-recorder">
                            <button type="button" class="secondary-button" data-action="start-roblox-recording">● RECORD VOICE</button>
                            <button type="button" class="cancel-button" data-action="stop-roblox-recording" disabled>STOP</button>
                            <p id="roblox-recording-status">${entry?.voice ? "A voice note is saved with this memory." : "Record a short description of your day."}</p>
                        </div>
                    </div>
                    ${entry?.media?.length ? `<p class="memory-image-hint">This memory already has ${entry.media.length} saved attachment(s). New files will be added when you update it.</p>` : ""}
                    <div class="form-actions">
                        <button type="submit" class="primary-button">${entry ? "UPDATE MEMORY" : "SAVE MEMORY"}</button>
                        <button type="button" class="cancel-button" data-action="cancel-roblox">CANCEL</button>
                    </div>
                </form>
            </div>`;
    }

    async function saveRobloxEntry(form) {
        const data = new FormData(form);
        const previous = currentRobloxId ? robloxEntries.find(item => item.id === currentRobloxId) : null;
        const date = String(data.get("date") || "").trim();
        if (!date) { alert("Please choose the date."); return; }

        const id = previous?.id || createId();
        const media = [...(previous?.media || [])];
        const files = Array.from(form.querySelector("#roblox-files")?.files || []);
        try {
            for (const file of files) {
                if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) continue;
                const mediaId = createId();
                await putRobloxMedia(mediaId, file, file.name, file.type);
                media.push({ id: mediaId, name: file.name, type: file.type });
            }
            let voice = previous?.voice || null;
            if (pendingRobloxRecording) {
                const voiceId = createId();
                await putRobloxMedia(voiceId, pendingRobloxRecording, "Roblox voice note", pendingRobloxRecording.type || "audio/webm");
                if (voice?.id) await deleteRobloxMedia(voice.id);
                voice = { id: voiceId, name: "Voice note", type: pendingRobloxRecording.type || "audio/webm" };
            }
            const entry = {
                id, title: String(data.get("title") || "").trim() || "Our Roblox day",
                date, gamesPlayed: String(data.get("gamesPlayed") || "").trim(),
                gamesWanted: String(data.get("gamesWanted") || "").trim(),
                gossip: String(data.get("gossip") || "").trim(),
                bestMoment: String(data.get("bestMoment") || "").trim(),
                description: String(data.get("description") || "").trim(),
                media, voice, createdAt: previous?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            const updated = previous ? robloxEntries.map(x => x.id === id ? entry : x) : [...robloxEntries, entry];
            if (!saveData(STORAGE_KEYS.roblox, updated)) return;
            robloxEntries = updated;
            pendingRobloxRecording = null;
            renderRobloxDetails(id);
        } catch (error) {
            console.error(error);
            alert("Could not save the media. Check the available storage space in your browser and try again.");
        }
    }

    async function renderRobloxDetails(id) {
        const entry = robloxEntries.find(item => item.id === id);
        if (!entry) return renderRobloxIsland();
        currentRobloxId = id;
        robloxContent.innerHTML = `<div class="detail-panel"><p>Loading your Roblox memories...</p></div>`;
        const mediaHTML = [];
        for (const item of (entry.media || [])) {
            try {
                const saved = await getRobloxMedia(item.id);
                if (!saved) continue;
                const url = URL.createObjectURL(saved.blob);
                mediaHTML.push(item.type.startsWith("video/")
                    ? `<video class="roblox-media" src="${url}" controls playsinline preload="metadata"></video>`
                    : `<img class="roblox-media" src="${url}" alt="${escapeHTML(item.name)}" loading="lazy">`);
            } catch (error) { console.warn("Media unavailable", error); }
        }
        let voiceHTML = "";
        if (entry.voice?.id) {
            try {
                const savedVoice = await getRobloxMedia(entry.voice.id);
                if (savedVoice) voiceHTML = `<audio class="roblox-audio" controls src="${URL.createObjectURL(savedVoice.blob)}"></audio>`;
            } catch (error) { console.warn(error); }
        }
        robloxContent.innerHTML = `
            <div class="detail-panel">
                <div class="detail-header"><span class="detail-icon">🎮</span><h3>${escapeHTML(entry.title)}</h3>
                    <p>ROBLOX DAY · ${formatDate(entry.date)}</p></div>
                <div class="detail-section"><h4>GAMES WE PLAYED</h4><div class="long-text">${escapeHTML(entry.gamesPlayed || "Not added yet.")}</div></div>
                <div class="detail-section"><h4>GAMES FOR NEXT TIME</h4><div class="long-text">${escapeHTML(entry.gamesWanted || "Not added yet.")}</div></div>
                <div class="detail-section"><h4>THE MOMENTS & THE TEA ☕</h4><div class="long-text">${escapeHTML(entry.gossip || "Not added yet.")}</div></div>
                <div class="detail-section"><h4>OUR FAVORITE PART 💗</h4><div class="long-text">${escapeHTML(entry.bestMoment || "Not added yet.")}</div></div>
                <div class="detail-section"><h4>EXTRA DESCRIPTION</h4><div class="long-text">${escapeHTML(entry.description || "Not added yet.")}</div></div>
                <div class="detail-section"><h4>OUR ROBLOX GALLERY · ${(entry.media || []).length} FILES</h4>
                    <div class="roblox-gallery">${mediaHTML.join("") || "<p>No photos or videos added yet.</p>"}</div></div>
                ${voiceHTML ? `<div class="detail-section"><h4>VOICE NOTE 🎙️</h4>${voiceHTML}</div>` : ""}
                <div class="form-actions">
                    <button class="primary-button" data-action="edit-roblox" data-id="${escapeHTML(id)}">EDIT MEMORY</button>
                    <button class="delete-button" data-action="delete-roblox" data-id="${escapeHTML(id)}">DELETE MEMORY</button>
                    <button class="cancel-button" data-action="cancel-roblox">BACK TO OUR GALLERY</button>
                </div>
            </div>`;
    }

    async function deleteRobloxEntry(id) {
        const entry = robloxEntries.find(item => item.id === id);
        if (!entry || !confirm(`Delete "${entry.title}" and all its saved files?`)) return;
        for (const item of (entry.media || [])) await deleteRobloxMedia(item.id).catch(() => {});
        if (entry.voice?.id) await deleteRobloxMedia(entry.voice.id).catch(() => {});
        const updated = robloxEntries.filter(item => item.id !== id);
        if (!saveData(STORAGE_KEYS.roblox, updated)) return;
        robloxEntries = updated;
        currentRobloxId = null;
        renderRobloxIsland();
    }

    async function startRobloxRecording() {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
            alert("Voice recording is not supported here. Open the website in a modern browser with microphone permission (HTTPS is required).");
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            robloxRecordChunks = [];
            robloxRecorder = new MediaRecorder(stream);
            robloxRecorder.ondataavailable = event => { if (event.data.size) robloxRecordChunks.push(event.data); };
            robloxRecorder.onstop = () => {
                pendingRobloxRecording = new Blob(robloxRecordChunks, { type: robloxRecorder.mimeType || "audio/webm" });
                stream.getTracks().forEach(track => track.stop());
                const status = $("#roblox-recording-status");
                if (status) status.textContent = "Voice note ready. Save the memory to keep it.";
            };
            robloxRecorder.start();
            const status = $("#roblox-recording-status");
            if (status) status.textContent = "Recording... tap STOP when you're done.";
            const stop = robloxContent.querySelector('[data-action="stop-roblox-recording"]');
            if (stop) stop.disabled = false;
            const start = robloxContent.querySelector('[data-action="start-roblox-recording"]');
            if (start) start.disabled = true;
        } catch (error) {
            alert("Microphone permission was denied or unavailable.");
        }
    }

    function stopRobloxRecording() {
        if (robloxRecorder && robloxRecorder.state !== "inactive") robloxRecorder.stop();
        const stop = robloxContent.querySelector('[data-action="stop-roblox-recording"]');
        if (stop) stop.disabled = true;
        const start = robloxContent.querySelector('[data-action="start-roblox-recording"]');
        if (start) start.disabled = false;
    }

    // =====================================
    // 8. SEARCH AND FILTERS
    // =====================================

    function filterWorlds(query) {
        const search = query.toLowerCase();

        const filtered = worlds.filter(world => {
            const searchable = [
                world.name,
                world.seed,
                world.description,
                world.goals,
                world.importantNotes,
                world.gameMode,
                world.difficulty
            ].join(" ").toLowerCase();

            return searchable.includes(search);
        });

        const list = $("#world-list");
        if (list) list.innerHTML = renderWorldCards(filtered);
    }

    function filterNotes() {
        const query = $("#note-search")?.value || "";
        let filtered = [...notes];

        if (activeNoteFilter === "favorites") {
            filtered = filtered.filter(note => note.favorite);
        }

        if (activeNoteFilter === "pinned") {
            filtered = filtered.filter(note => note.pinned);
        }

        if (query.trim()) {
            const search = query.toLowerCase();

            filtered = filtered.filter(note => {
                const searchable = [
                    note.title,
                    note.author,
                    note.content,
                    note.details,
                    ...(note.tags || [])
                ].join(" ").toLowerCase();

                return searchable.includes(search);
            });
        }

        filtered.sort((a, b) => {
            if (a.pinned !== b.pinned) {
                return Number(b.pinned) - Number(a.pinned);
            }

            return (b.date || "").localeCompare(a.date || "");
        });

        const list = $("#note-list");
        if (list) list.innerHTML = renderNoteCards(filtered);
    }

    function filterMemories() {
        const query = $("#memory-search")?.value || "";
        let filtered = [...memories];

        if (activeMemoryFilter === "favorites") {
            filtered = filtered.filter(memory => memory.favorite);
        }

        if (query.trim()) {
            const search = query.toLowerCase();

            filtered = filtered.filter(memory => {
                const searchable = [
                    memory.title,
                    memory.description,
                    memory.date
                ].join(" ").toLowerCase();

                return searchable.includes(search);
            });
        }

        filtered.sort((a, b) => {
            if (a.favorite !== b.favorite) {
                return Number(b.favorite) - Number(a.favorite);
            }

            return (b.date || "").localeCompare(a.date || "");
        });

        const list = $("#memory-list");
        if (list) list.innerHTML = renderMemoryCards(filtered);
    }

    // =====================================
    // 9. MINECRAFT EVENTS
    // =====================================

    minecraftContent.addEventListener("click", event => {
        const button = event.target.closest("[data-action]");
        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        switch (action) {
            case "add-world":
                renderWorldForm();
                break;

            case "edit-world":
                renderWorldForm(id);
                break;

            case "view-world":
                renderWorldDetails(id);
                break;

            case "delete-world":
                deleteWorld(id);
                break;

            case "cancel-world":
            case "back-world-list":
                currentWorldId = null;
                renderMinecraft();
                break;
        }
    });

    minecraftContent.addEventListener("submit", event => {
        if (event.target.id !== "world-form") return;

        event.preventDefault();
        saveWorld(event.target);
    });

    minecraftContent.addEventListener("input", event => {
        if (event.target.id === "world-search") {
            filterWorlds(event.target.value);
        }
    });

    // =====================================
    // 10. NOTEBOOK EVENTS
    // =====================================

    notebookContent.addEventListener("click", event => {
        const filterButton = event.target.closest("[data-filter]");

        if (filterButton) {
            activeNoteFilter = filterButton.dataset.filter;

            notebookContent.querySelectorAll("[data-filter]").forEach(button => {
                button.classList.toggle("active", button === filterButton);
            });

            filterNotes();
            return;
        }

        const button = event.target.closest("[data-action]");
        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        switch (action) {
            case "add-note":
                renderNoteForm();
                break;

            case "edit-note":
                renderNoteForm(id);
                break;

            case "view-note":
                renderNoteDetails(id);
                break;

            case "delete-note":
                deleteNote(id);
                break;

            case "cancel-note":
            case "back-note-list":
                currentNoteId = null;
                activeNoteFilter = "all";
                renderNotebook();
                break;

            case "toggle-favorite":
                toggleNoteProperty(id, "favorite");
                break;

            case "toggle-pin":
                toggleNoteProperty(id, "pinned");
                break;
        }
    });

    notebookContent.addEventListener("submit", event => {
        if (event.target.id !== "note-form") return;

        event.preventDefault();
        saveNote(event.target);
    });

    notebookContent.addEventListener("input", event => {
        if (event.target.id === "note-search") {
            filterNotes();
        }
    });

    // =====================================
    // 11. MEMORY ISLAND EVENTS
    // =====================================

    memoryContent.addEventListener("click", event => {
        const filterButton = event.target.closest("[data-memory-filter]");

        if (filterButton) {
            activeMemoryFilter = filterButton.dataset.memoryFilter;

            memoryContent.querySelectorAll("[data-memory-filter]").forEach(button => {
                button.classList.toggle("active", button === filterButton);
            });

            filterMemories();
            return;
        }

        const button = event.target.closest("[data-action]");
        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        switch (action) {
            case "add-memory":
                renderMemoryForm();
                break;

            case "view-memory":
                renderMemoryDetails(id);
                break;

            case "edit-memory":
                renderMemoryForm(id);
                break;

            case "toggle-memory-favorite":
                toggleMemoryFavorite(id);
                break;

            case "delete-memory":
                deleteMemory(id);
                break;

            case "cancel-memory":
            case "back-memory-list":
                currentMemoryId = null;
                activeMemoryFilter = "all";
                renderMemoryIsland();
                break;
        }
    });

    memoryContent.addEventListener("submit", async event => {
        if (event.target.id !== "memory-form") return;

        event.preventDefault();

        const submitButton = event.target.querySelector('button[type="submit"]');

        if (submitButton.disabled) return;

        submitButton.disabled = true;
        submitButton.textContent = "SAVING...";

        try {
            await saveMemory(event.target);
        } finally {
            if (submitButton.isConnected) {
                submitButton.disabled = false;
                submitButton.textContent = currentMemoryId
                    ? "UPDATE MEMORY"
                    : "SAVE MEMORY";
            }
        }
    });

    memoryContent.addEventListener("input", event => {
        if (event.target.id === "memory-search") {
            filterMemories();
        }
    });


    // =====================================
    // ROBLOX WORLD EVENTS
    // =====================================
    robloxContent.addEventListener("click", event => {
        const button = event.target.closest("[data-action]");
        if (!button) return;
        const { action, id } = button.dataset;
        if (action === "add-roblox") renderRobloxForm();
        if (action === "view-roblox") renderRobloxDetails(id);
        if (action === "edit-roblox") renderRobloxForm(id);
        if (action === "delete-roblox") deleteRobloxEntry(id);
        if (action === "cancel-roblox") { currentRobloxId = null; renderRobloxIsland(); }
        if (action === "start-roblox-recording") startRobloxRecording();
        if (action === "stop-roblox-recording") stopRobloxRecording();
    });

    robloxContent.addEventListener("submit", async event => {
        if (event.target.id !== "roblox-form") return;
        event.preventDefault();
        const button = event.target.querySelector('button[type="submit"]');
        if (button.disabled) return;
        button.disabled = true;
        button.textContent = "SAVING...";
        try { await saveRobloxEntry(event.target); }
        finally { if (button.isConnected) { button.disabled = false; button.textContent = currentRobloxId ? "UPDATE MEMORY" : "SAVE MEMORY"; } }
    });

    robloxContent.addEventListener("input", event => {
        if (event.target.id !== "roblox-search") return;
        const q = event.target.value.toLowerCase().trim();
        const filtered = robloxEntries.filter(entry =>
            [entry.title, entry.date, entry.gamesPlayed, entry.gamesWanted, entry.gossip, entry.bestMoment, entry.description]
                .join(" ").toLowerCase().includes(q)
        ).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        const list = $("#roblox-list");
        if (list) list.innerHTML = renderRobloxCards(filtered);
    });

    // =====================================
    // 12. MAIN EVENT LISTENERS
    // =====================================

    enterButton.addEventListener("click", enterUniverse);
    backButton.addEventListener("click", returnToWelcome);

    document.querySelectorAll("[data-island]").forEach(island => {
        island.addEventListener("click", () => {
            openIsland(island.dataset.island);
        });
    });

    document.querySelectorAll(".room-back-button").forEach(button => {
        button.addEventListener("click", returnToUniverse);
    });

    // =====================================
    // 13. INITIALIZE
    // =====================================

    createStars();

    history.replaceState(
        { screen: "welcome" },
        "",
        location.pathname + location.search
    );

    showScreen("welcome");

});
