import { initializeApp } from "https://www.gstatic.com/firebasejs/11.9.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.9.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/11.9.1/firebase-firestore.js";

/* ═══════════════════════════════════════
   FIREBASE CONFIG
═══════════════════════════════════════ */
const firebaseConfig = {
  apiKey: "AIzaSyDZIE6_dIycVzc92AGcEBR7gVXAuvcbIRo",
  authDomain: "notesapp-247d0.firebaseapp.com",
  projectId: "notesapp-247d0",
  storageBucket: "notesapp-247d0.firebasestorage.app",
  messagingSenderId: "138762559749",
  appId: "1:138762559749:web:4ab9eb2767390a5416976c"
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

/* ═══════════════════════════════════════
   DOM REFS
═══════════════════════════════════════ */
const $ = id => document.getElementById(id);

const authSection   = $("authSection");
const appSection    = $("appSection");
const emailInput    = $("email");
const passwordInput = $("password");
const signupBtn     = $("signupBtn");
const loginBtn      = $("loginBtn");
const logoutBtn     = $("logoutBtn");
const userEmailEl   = $("userEmail");
const userAvatarEl  = $("userAvatar");
const noteCountEl   = $("noteCount");
const noteCountSidebarEl = $("noteCountSidebar");
const searchInput   = $("searchInput");
const notesList     = $("notesList");
const emptyState    = $("emptyState");
const themeToggle   = $("themeToggle");
const themeIcon     = $("themeIcon");
const viewTitle     = $("viewTitle");
const viewSubtitle  = $("viewSubtitle");
const storageBar    = $("storageBar");

// Sidebar nav counts
const countAll      = $("countAll");
const countPinned   = $("countPinned");
const countWork     = $("countWork");
const countStudy    = $("countStudy");
const countPersonal = $("countPersonal");
const countIdeas    = $("countIdeas");

// Drawer
const noteDrawer    = $("noteDrawer");
const drawerHeading = $("drawerHeading");
const noteTitle     = $("noteTitle");
const noteContent   = $("noteContent");
const noteTag       = $("noteTag");
const notePriority  = $("notePriority");
const noteColor     = $("noteColor");
const drawerSave    = $("drawerSave");
const drawerCancel  = $("drawerCancel");
const drawerClose   = $("drawerClose");
const wordCount     = $("wordCount");
const charCount     = $("charCount");

// View modal
const viewModal     = $("viewModal");
const modalTitle    = $("modalTitle");
const modalDate     = $("modalDate");
const modalContent  = $("modalContent");
const modalTag      = $("modalTag");
const modalPriority = $("modalPriority");
const modalClose    = $("modalClose");
const modalCopyBtn  = $("modalCopyBtn");

// Buttons
const newNoteBtn    = $("newNoteBtn");
const emptyCreateBtn= $("emptyCreateBtn");
const gridViewBtn   = $("gridViewBtn");
const listViewBtn   = $("listViewBtn");

/* ═══════════════════════════════════════
   STATE
═══════════════════════════════════════ */
let allNotes      = [];
let currentUser   = null;
let unsubNotes    = null;
let currentEditId = null;
let activeCategory= "All";
let isGridView    = true;
let drawerMode    = "create"; // "create" | "edit"

/* ═══════════════════════════════════════
   TOAST
═══════════════════════════════════════ */
let toastTimer;
function showToast(message, type = "info") {
  const toast = $("toast");
  const icons  = { success: "fa-circle-check", error: "fa-circle-xmark", info: "fa-circle-info" };
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i> ${message}`;
  toast.className = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = ""; }, 2800);
}

/* ═══════════════════════════════════════
   RELATIVE TIME
═══════════════════════════════════════ */
function relativeTime(ts) {
  if (!ts) return "";
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  const diff  = Date.now() - date.getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7)  return `${days}d ago`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function fullDate(ts) {
  if (!ts) return "";
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  return date.toLocaleString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

/* ═══════════════════════════════════════
   WORD / CHAR COUNT
═══════════════════════════════════════ */
noteContent.addEventListener("input", () => {
  const text  = noteContent.value;
  const words = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
  wordCount.textContent = `${words} word${words !== 1 ? "s" : ""}`;
  charCount.textContent = `${text.length} / 2000`;
  if (text.length > 2000) charCount.style.color = "var(--danger)";
  else charCount.style.color = "";
});

/* ═══════════════════════════════════════
   THEME
═══════════════════════════════════════ */
function applyTheme(mode) {
  if (mode === "light") {
    document.body.classList.add("light");
    themeIcon.className = "fa-regular fa-sun";
  } else {
    document.body.classList.remove("light");
    themeIcon.className = "fa-regular fa-moon";
  }
}

const savedTheme = localStorage.getItem("noto-theme") || "dark";
applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const isLight = document.body.classList.contains("light");
  const next = isLight ? "dark" : "light";
  localStorage.setItem("noto-theme", next);
  applyTheme(next);
});

/* ═══════════════════════════════════════
   AUTH
═══════════════════════════════════════ */
signupBtn.addEventListener("click", async () => {
  const e = emailInput.value.trim();
  const p = passwordInput.value;
  if (!e || !p) return showToast("Fill in email and password", "error");
  try {
    signupBtn.textContent = "Creating…";
    await createUserWithEmailAndPassword(auth, e, p);
    showToast("Account created — welcome!", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    signupBtn.textContent = "Create a new account";
  }
});

loginBtn.addEventListener("click", async () => {
  const e = emailInput.value.trim();
  const p = passwordInput.value;
  if (!e || !p) return showToast("Fill in email and password", "error");
  try {
    loginBtn.querySelector("span").textContent = "Signing in…";
    await signInWithEmailAndPassword(auth, e, p);
    showToast("Welcome back!", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    loginBtn.querySelector("span").textContent = "Sign In";
  }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  showToast("Signed out", "info");
});

// Enter key on auth inputs
[emailInput, passwordInput].forEach(el => {
  el.addEventListener("keydown", e => { if (e.key === "Enter") loginBtn.click(); });
});

/* ═══════════════════════════════════════
   AUTH STATE
═══════════════════════════════════════ */
onAuthStateChanged(auth, user => {
  if (user) {
    currentUser = user;
    authSection.style.display = "none";
    appSection.style.display  = "block";

    // Avatar
    const initials = user.email.slice(0, 2).toUpperCase();
    userAvatarEl.textContent  = initials;
    userEmailEl.textContent   = user.email;

    startNotesListener();
  } else {
    currentUser = null;
    authSection.style.display = "flex";
    appSection.style.display  = "none";
    allNotes = [];
    if (unsubNotes) { unsubNotes(); unsubNotes = null; }
  }
});

/* ═══════════════════════════════════════
   FIRESTORE HELPERS
═══════════════════════════════════════ */
function notesCol() {
  return collection(db, "users", currentUser.uid, "notes");
}

function noteRef(id) {
  return doc(db, "users", currentUser.uid, "notes", id);
}

/* ═══════════════════════════════════════
   REAL-TIME LISTENER
═══════════════════════════════════════ */
function startNotesListener() {
  if (unsubNotes) unsubNotes();
  const q = query(notesCol(), orderBy("createdAt", "desc"));
  unsubNotes = onSnapshot(q, snapshot => {
    allNotes = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    updateCounts();
    renderFiltered();
  }, err => {
    // fallback if index not ready
    unsubNotes = onSnapshot(notesCol(), snapshot => {
      allNotes = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      updateCounts();
      renderFiltered();
    });
  });
}

/* ═══════════════════════════════════════
   SIDEBAR COUNTS
═══════════════════════════════════════ */
function updateCounts() {
  const total = allNotes.length;
  countAll.textContent      = total;
  countPinned.textContent   = allNotes.filter(n => n.pinned).length;
  countWork.textContent     = allNotes.filter(n => n.tag === "Work").length;
  countStudy.textContent    = allNotes.filter(n => n.tag === "Study").length;
  countPersonal.textContent = allNotes.filter(n => n.tag === "Personal").length;
  countIdeas.textContent    = allNotes.filter(n => n.tag === "Ideas").length;
  noteCountEl.textContent   = total;
  noteCountSidebarEl.textContent = total;
  storageBar.style.width    = Math.min((total / 100) * 100, 100) + "%";
}

/* ═══════════════════════════════════════
   FILTER + SEARCH
═══════════════════════════════════════ */
function renderFiltered() {
  const keyword = searchInput.value.toLowerCase().trim();

  let notes = [...allNotes];

  // Category filter
  if (activeCategory === "Pinned") {
    notes = notes.filter(n => n.pinned);
  } else if (activeCategory !== "All") {
    notes = notes.filter(n => n.tag === activeCategory);
  }

  // Keyword filter
  if (keyword) {
    notes = notes.filter(n =>
      (n.title   || "").toLowerCase().includes(keyword) ||
      (n.content || "").toLowerCase().includes(keyword) ||
      (n.tag     || "").toLowerCase().includes(keyword)
    );
  }

  // Pinned first
  notes.sort((a, b) => Number(b.pinned) - Number(a.pinned));

  renderNotes(notes);
}

searchInput.addEventListener("input", renderFiltered);

// Keyboard shortcut ⌘K / Ctrl+K
document.addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && e.key === "k") {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
  if (e.key === "Escape") {
    closeDrawer();
    closeViewModal();
  }
});

/* ═══════════════════════════════════════
   SIDEBAR NAVIGATION
═══════════════════════════════════════ */
document.querySelectorAll(".nav-item").forEach(item => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(i => i.classList.remove("active"));
    item.classList.add("active");
    activeCategory = item.dataset.category;
    viewTitle.textContent = item.querySelector("span:not(.nav-count)").textContent.trim();
    const subtitles = {
      "All":      "Your complete workspace",
      "Pinned":   "Notes you've pinned",
      "Work":     "Work-related notes",
      "Study":    "Study & research notes",
      "Personal": "Personal notes",
      "Ideas":    "Ideas & inspiration"
    };
    viewSubtitle.textContent = subtitles[activeCategory] || "";
    renderFiltered();
  });
});

/* ═══════════════════════════════════════
   RENDER NOTES
═══════════════════════════════════════ */
function renderNotes(notes) {
  notesList.innerHTML = "";
  notesList.className = isGridView ? "notes-grid" : "notes-list";

  if (notes.length === 0) {
    emptyState.style.display = "block";
    notesList.style.display  = "none";
    return;
  }

  emptyState.style.display = "none";
  notesList.style.display  = isGridView ? "grid" : "flex";

  notes.forEach(note => {
    const card = document.createElement("div");
    card.className = `note-card${note.pinned ? " pinned" : ""}`;
    card.style.setProperty("--note-accent", note.color || "var(--accent)");

    const priorityHTML = note.priority && note.priority !== "none"
      ? `<span class="priority-pill ${note.priority}">${note.priority}</span>`
      : "";

    card.innerHTML = `
      <div class="card-top">
        <div class="card-title">${escapeHtml(note.title || "Untitled")}</div>
        <button class="card-pin${note.pinned ? " is-pinned" : ""}" data-id="${note.id}" title="${note.pinned ? "Unpin" : "Pin"}">
          <i class="fa-solid fa-thumbtack"></i>
        </button>
      </div>
      <div class="card-tags">
        <span class="tag-pill">${escapeHtml(note.tag || "")}</span>
        ${priorityHTML}
      </div>
      <div class="card-snippet">${escapeHtml(note.content || "")}</div>
      <div class="card-footer">
        <span class="card-date">${relativeTime(note.createdAt)}</span>
        <div class="card-actions">
          <button class="card-action-btn copy" data-id="${note.id}" title="Copy">
            <i class="fa-regular fa-copy"></i>
          </button>
          <button class="card-action-btn edit" data-id="${note.id}" title="Edit">
            <i class="fa-regular fa-pen-to-square"></i>
          </button>
          <button class="card-action-btn delete" data-id="${note.id}" title="Delete">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      </div>
    `;

    // Click card body → view modal (not buttons)
    card.addEventListener("click", e => {
      if (e.target.closest("button")) return;
      openViewModal(note);
    });

    notesList.appendChild(card);
  });

  attachCardEvents();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ═══════════════════════════════════════
   CARD EVENTS
═══════════════════════════════════════ */
function attachCardEvents() {
  // Pin
  document.querySelectorAll(".card-pin").forEach(btn => {
    btn.addEventListener("click", async e => {
      e.stopPropagation();
      const note = allNotes.find(n => n.id === btn.dataset.id);
      if (!note) return;
      await updateDoc(noteRef(note.id), { pinned: !note.pinned });
      showToast(note.pinned ? "Note unpinned" : "Note pinned", "success");
    });
  });

  // Edit
  document.querySelectorAll(".card-action-btn.edit").forEach(btn => {
    btn.addEventListener("click", e => {
      e.stopPropagation();
      const note = allNotes.find(n => n.id === btn.dataset.id);
      if (note) openDrawer("edit", note);
    });
  });

  // Delete
  document.querySelectorAll(".card-action-btn.delete").forEach(btn => {
    btn.addEventListener("click", async e => {
      e.stopPropagation();
      if (!confirm("Delete this note? This cannot be undone.")) return;
      await deleteDoc(noteRef(btn.dataset.id));
      showToast("Note deleted", "info");
    });
  });

  // Copy
  document.querySelectorAll(".card-action-btn.copy").forEach(btn => {
    btn.addEventListener("click", async e => {
      e.stopPropagation();
      const note = allNotes.find(n => n.id === btn.dataset.id);
      if (!note) return;
      await navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
      showToast("Copied to clipboard", "success");
    });
  });
}

/* ═══════════════════════════════════════
   DRAWER (create / edit)
═══════════════════════════════════════ */
function openDrawer(mode = "create", note = null) {
  drawerMode    = mode;
  currentEditId = note ? note.id : null;

  drawerHeading.textContent = mode === "edit" ? "Edit Note" : "New Note";
  drawerSave.innerHTML      = mode === "edit"
    ? `<i class="fa-solid fa-floppy-disk"></i> Save changes`
    : `<i class="fa-solid fa-floppy-disk"></i> Save note`;

  if (mode === "edit" && note) {
    noteTitle.value    = note.title    || "";
    noteContent.value  = note.content  || "";
    noteTag.value      = note.tag      || "Work";
    notePriority.value = note.priority || "none";
    noteColor.value    = note.color    || "#F59E0B";
  } else {
    noteTitle.value    = "";
    noteContent.value  = "";
    noteTag.value      = "Work";
    notePriority.value = "none";
    noteColor.value    = "#F59E0B";
  }

  // Trigger word/char count update
  noteContent.dispatchEvent(new Event("input"));

  noteDrawer.style.display = "flex";
  setTimeout(() => noteTitle.focus(), 100);
}

function closeDrawer() {
  noteDrawer.style.display = "none";
  currentEditId = null;
}

newNoteBtn.addEventListener("click",    () => openDrawer("create"));
emptyCreateBtn.addEventListener("click",() => openDrawer("create"));
drawerClose.addEventListener("click",   closeDrawer);
drawerCancel.addEventListener("click",  closeDrawer);

noteDrawer.addEventListener("click", e => {
  if (e.target === noteDrawer) closeDrawer();
});

drawerSave.addEventListener("click", async () => {
  const title   = noteTitle.value.trim();
  const content = noteContent.value.trim();

  if (!title)   return showToast("Give your note a title", "error");
  if (!content) return showToast("Note content cannot be empty", "error");
  if (noteContent.value.length > 2000)
    return showToast("Content exceeds 2000 characters", "error");

  drawerSave.disabled     = true;
  drawerSave.innerHTML    = `<i class="fa-solid fa-spinner fa-spin"></i> Saving…`;

  try {
    const payload = {
      title,
      content,
      tag:      noteTag.value,
      priority: notePriority.value,
      color:    noteColor.value
    };

    if (drawerMode === "edit" && currentEditId) {
      await updateDoc(noteRef(currentEditId), payload);
      showToast("Note updated", "success");
    } else {
      await addDoc(notesCol(), {
        ...payload,
        pinned:    false,
        createdAt: serverTimestamp()
      });
      showToast("Note saved", "success");
    }

    closeDrawer();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    drawerSave.disabled  = false;
    drawerSave.innerHTML = drawerMode === "edit"
      ? `<i class="fa-solid fa-floppy-disk"></i> Save changes`
      : `<i class="fa-solid fa-floppy-disk"></i> Save note`;
  }
});

/* ═══════════════════════════════════════
   VIEW MODAL
═══════════════════════════════════════ */
function openViewModal(note) {
  modalTitle.textContent   = note.title    || "Untitled";
  modalContent.textContent = note.content  || "";
  modalDate.textContent    = fullDate(note.createdAt);
  modalTag.textContent     = note.tag      || "";

  if (note.priority && note.priority !== "none") {
    modalPriority.textContent = note.priority;
    modalPriority.className   = `priority-pill ${note.priority}`;
    modalPriority.style.display = "";
  } else {
    modalPriority.style.display = "none";
  }

  // Store for copy
  modalCopyBtn.dataset.content = `${note.title}\n\n${note.content}`;

  viewModal.style.display = "flex";
}

function closeViewModal() {
  viewModal.style.display = "none";
}

modalClose.addEventListener("click", closeViewModal);
viewModal.addEventListener("click", e => { if (e.target === viewModal) closeViewModal(); });

modalCopyBtn.addEventListener("click", async () => {
  const text = modalCopyBtn.dataset.content || "";
  await navigator.clipboard.writeText(text);
  showToast("Copied to clipboard", "success");
});

/* ═══════════════════════════════════════
   VIEW TOGGLE
═══════════════════════════════════════ */
gridViewBtn.addEventListener("click", () => {
  isGridView = true;
  gridViewBtn.classList.add("active");
  listViewBtn.classList.remove("active");
  renderFiltered();
});

listViewBtn.addEventListener("click", () => {
  isGridView = false;
  listViewBtn.classList.add("active");
  gridViewBtn.classList.remove("active");
  renderFiltered();
});