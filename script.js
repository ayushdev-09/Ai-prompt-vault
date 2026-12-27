const STORAGE_KEY = "ai_prompt_vault_v1";

const starterPrompts = [
  {
    id: "p1",
    title: "Code Explainer (Beginner Friendly)",
    category: "Coding",
    tag: "javascript",
    content:
      "Explain this code snippet step by step like I'm a beginner. Point out any bugs, suggest one clean improvement, and show the updated code.",
    favorite: true,
  },
  {
    id: "p2",
    title: "Exam Revision Notes Summarizer",
    category: "Study",
    tag: "revision",
    content:
      "Summarize the following chapter notes into concise bullet points, 5 key definitions, and 3 quick practice questions with answers.",
    favorite: false,
  },
  {
    id: "p3",
    title: "Short-Form Video Hook Generator",
    category: "Content",
    tag: "reels",
    content:
      "Give me 5 scroll-stopping 3-second opening hooks for a 60-second educational video about [topic]. Keep them punchy, curious, and jargon-free.",
    favorite: false,
  },
];

let prompts = JSON.parse(localStorage.getItem(STORAGE_KEY)) || starterPrompts;
let activeCategory = "All";

// Elements
const promptGrid = document.getElementById("promptGrid");
const emptyState = document.getElementById("emptyState");
const promptCount = document.getElementById("promptCount");
const searchInput = document.getElementById("searchInput");
const filterPills = document.querySelectorAll(".pill");

const modalOverlay = document.getElementById("modalOverlay");
const modalTitle = document.getElementById("modalTitle");
const promptForm = document.getElementById("promptForm");
const editIdInput = document.getElementById("editId");
const titleInput = document.getElementById("titleInput");
const categoryInput = document.getElementById("categoryInput");
const tagInput = document.getElementById("tagInput");
const contentInput = document.getElementById("contentInput");

const addPromptBtn = document.getElementById("addPromptBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelBtn = document.getElementById("cancelBtn");
const exportBtn = document.getElementById("exportBtn");
const importInput = document.getElementById("importInput");
const toast = document.getElementById("toast");

function savePrompts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prompts));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return map[char];
  });
}

function renderPrompts() {
  const query = searchInput.value.trim().toLowerCase();

  const filtered = prompts
    .filter((p) => {
      const matchesCategory = activeCategory === "All" || p.category === activeCategory;
      const matchesQuery =
        p.title.toLowerCase().includes(query) ||
        p.content.toLowerCase().includes(query) ||
        (p.tag && p.tag.toLowerCase().includes(query));
      return matchesCategory && matchesQuery;
    })
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));

  promptCount.textContent = `${filtered.length} ${filtered.length === 1 ? "prompt" : "prompts"}`;

  if (filtered.length === 0) {
    promptGrid.innerHTML = "";
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  promptGrid.innerHTML = filtered
    .map(
      (p) => `
      <article class="prompt-card">
        <div class="card-top">
          <div class="badges">
            <span class="category-badge">${escapeHTML(p.category)}</span>
            ${p.tag ? `<span class="tag-badge">#${escapeHTML(p.tag)}</span>` : ""}
          </div>
          <button class="fav-btn ${p.favorite ? "active" : ""}" data-action="fav" data-id="${p.id}" title="Toggle Favorite">
            ${p.favorite ? "★" : "☆"}
          </button>
        </div>
        <h3>${escapeHTML(p.title)}</h3>
        <div class="prompt-preview">${escapeHTML(p.content)}</div>
        <div class="card-actions">
          <button class="copy-btn" data-action="copy" data-id="${p.id}">Copy Prompt</button>
          <div class="icon-actions">
            <button class="small-btn" data-action="edit" data-id="${p.id}">Edit</button>
            <button class="small-btn delete" data-action="delete" data-id="${p.id}">Delete</button>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

// Modal helpers
function openModal(prompt = null) {
  if (prompt) {
    modalTitle.textContent = "Edit Prompt";
    editIdInput.value = prompt.id;
    titleInput.value = prompt.title;
    categoryInput.value = prompt.category;
    tagInput.value = prompt.tag || "";
    contentInput.value = prompt.content;
  } else {
    modalTitle.textContent = "New Prompt";
    promptForm.reset();
    editIdInput.value = "";
  }
  modalOverlay.hidden = false;
  titleInput.focus();
}

function closeModal() {
  modalOverlay.hidden = true;
}

// Event Listeners
addPromptBtn.addEventListener("click", () => openModal());
closeModalBtn.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});

promptForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = editIdInput.value;
  const newData = {
    title: titleInput.value.trim(),
    category: categoryInput.value,
    tag: tagInput.value.trim().toLowerCase(),
    content: contentInput.value.trim(),
  };

  if (id) {
    prompts = prompts.map((p) => (p.id === id ? { ...p, ...newData } : p));
    showToast("Prompt updated!");
  } else {
    prompts.unshift({
      id: Date.now().toString(),
      ...newData,
      favorite: false,
    });
    showToast("Prompt saved!");
  }

  savePrompts();
  renderPrompts();
  closeModal();
});

promptGrid.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const { action, id } = btn.dataset;
  const target = prompts.find((p) => p.id === id);
  if (!target) return;

  if (action === "copy") {
    navigator.clipboard.writeText(target.content).then(() => showToast("Prompt copied!"));
  } else if (action === "fav") {
    prompts = prompts.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p));
    savePrompts();
    renderPrompts();
  } else if (action === "edit") {
    openModal(target);
  } else if (action === "delete") {
    prompts = prompts.filter((p) => p.id !== id);
    savePrompts();
    renderPrompts();
    showToast("Prompt deleted");
  }
});

searchInput.addEventListener("input", renderPrompts);

filterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    filterPills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeCategory = pill.dataset.category;
    renderPrompts();
  });
});

// Export JSON
exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(prompts, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ai-prompt-vault-backup.json";
  a.click();
  URL.revokeObjectURL(url);
  showToast("Vault exported!");
});

// Import JSON
importInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      if (Array.isArray(imported)) {
        prompts = imported;
        savePrompts();
        renderPrompts();
        showToast("Vault imported!");
      }
    } catch {
      showToast("Invalid JSON file");
    }
  };
  reader.readAsText(file);
  importInput.value = "";
});

// Initial render
savePrompts();
renderPrompts();