const initialInvestors = [
  {
    investor_id: "INV-101",
    occupation: "Managing Partner, Horizon Ventures",
    expertise: ["FinTech", "AI & ML", "Payments"],
    investment: "Seed · $150K",
    capacity: "$3,500,000",
    phone_number: "+1 (415) 890-2311",
  },
  {
    investor_id: "INV-102",
    occupation: "Angel Investor & Former CTO",
    expertise: ["SaaS", "Cloud Infra", "AI & ML"],
    investment: "Pre-Seed · $75K",
    capacity: "$1,800,000",
    phone_number: "+1 (212) 443-9082",
  },
  {
    investor_id: "INV-103",
    occupation: "Clean Energy Fund Director",
    expertise: ["CleanTech", "Climate", "Hardware"],
    investment: "Series A · $400K",
    capacity: "$4,000,000",
    phone_number: "+1 (617) 309-5540",
  },
  {
    investor_id: "INV-104",
    occupation: "Principal, BlueWave Capital",
    expertise: ["FinTech", "SaaS", "B2B Marketplaces"],
    investment: "Seed · $120K",
    capacity: "$900,000",
    phone_number: "+1 (312) 774-1198",
  },
];

let investors = [...initialInvestors];
let activeFilter = "all";
let searchQuery = "";

const form = document.getElementById("investor-form");
const formError = document.getElementById("form-error");
const cardsContainer = document.getElementById("investor-cards");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("search-input");
const filterPills = document.getElementById("filter-pills");
const generateIdBtn = document.getElementById("generate-id-btn");
const statTotal = document.getElementById("stat-total");
const statCapacity = document.getElementById("stat-capacity");
const navCount = document.getElementById("nav-count");
const toast = document.getElementById("toast");

let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2600);
}

function parseCapacityMillions(value) {
  const cleaned = String(value).replace(/[^0-9.]/g, "");
  const numeric = parseFloat(cleaned);
  if (Number.isNaN(numeric)) return 0;
  if (/m/i.test(value)) return numeric;
  if (/k/i.test(value)) return numeric / 1000;
  return numeric >= 1000 ? numeric / 1_000_000 : numeric;
}

function getInitials(occupation) {
  const words = occupation.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "IN";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function updateStats() {
  statTotal.textContent = String(investors.length);
  navCount.textContent = `${investors.length} Active`;

  const totalMillions = investors.reduce(
    (sum, item) => sum + parseCapacityMillions(item.capacity),
    0
  );
  statCapacity.textContent = `$${totalMillions.toFixed(1)}M`;
}

function matchesFilters(investor) {
  const expertiseText = investor.expertise.join(" ").toLowerCase();
  const filterOk =
    activeFilter === "all" || expertiseText.includes(activeFilter.toLowerCase());

  if (!filterOk) return false;
  if (!searchQuery) return true;

  const q = searchQuery.toLowerCase();
  return (
    investor.investor_id.toLowerCase().includes(q) ||
    investor.occupation.toLowerCase().includes(q) ||
    expertiseText.includes(q) ||
    investor.investment.toLowerCase().includes(q) ||
    investor.capacity.toLowerCase().includes(q) ||
    investor.phone_number.toLowerCase().includes(q)
  );
}

function renderCards() {
  const filtered = investors.filter(matchesFilters);
  cardsContainer.innerHTML = "";
  emptyState.hidden = filtered.length > 0;

  filtered.forEach((inv) => {
    const card = document.createElement("article");
    card.className = "investor-card";

    const expertiseTags = inv.expertise
      .map((tag) => `<span class="expertise-tag">${escapeHtml(tag)}</span>`)
      .join("");

    card.innerHTML = `
      <div class="card-top">
        <div class="card-identity">
          <div class="avatar" aria-hidden="true">${escapeHtml(getInitials(inv.occupation))}</div>
          <div>
            <span class="investor-id-badge">${escapeHtml(inv.investor_id)}</span>
            <h3 class="occupation-title">${escapeHtml(inv.occupation)}</h3>
          </div>
        </div>
        <button
          type="button"
          class="remove-btn"
          data-remove-id="${escapeHtml(inv.investor_id)}"
          aria-label="Remove ${escapeHtml(inv.investor_id)}"
          title="Remove profile"
        >&times;</button>
      </div>

      <div class="expertise-wrap">
        <span class="meta-label">Expertise</span>
        <div class="expertise-list">${expertiseTags}</div>
      </div>

      <div class="metrics-box">
        <div class="metric-item">
          <span class="meta-label">Investment</span>
          <strong>${escapeHtml(inv.investment)}</strong>
        </div>
        <div class="metric-item">
          <span class="meta-label">Capacity</span>
          <strong>${escapeHtml(inv.capacity)}</strong>
        </div>
      </div>

      <div class="card-footer">
        <a class="phone-link" href="tel:${escapeHtml(inv.phone_number.replace(/[^+\d]/g, ""))}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          ${escapeHtml(inv.phone_number)}
        </a>
        <button type="button" class="copy-id-btn" data-copy-id="${escapeHtml(inv.investor_id)}">
          Copy ID
        </button>
      </div>
    `;

    cardsContainer.appendChild(card);
  });

  updateStats();
}

generateIdBtn.addEventListener("click", () => {
  const existingNumbers = investors
    .map((item) => {
      const match = item.investor_id.match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : 100;
    });
  let nextNumber = Math.max(100, ...existingNumbers) + 1;
  while (investors.some((item) => item.investor_id.toUpperCase() === `INV-${nextNumber}`)) {
    nextNumber += 1;
  }
  document.getElementById("investor_id").value = `INV-${nextNumber}`;
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formError.hidden = true;

  const investor_id = form.investor_id.value.trim();
  const occupation = form.occupation.value.trim();
  const expertiseRaw = form.expertise.value.trim();
  const investment = form.investment.value.trim();
  const capacity = form.capacity.value.trim();
  const phone_number = form.phone_number.value.trim();

  if (!investor_id || !occupation || !expertiseRaw || !investment || !capacity || !phone_number) {
    formError.textContent = "Please fill in all fields before submitting.";
    formError.hidden = false;
    return;
  }

  if (investors.some((item) => item.investor_id.toLowerCase() === investor_id.toLowerCase())) {
    formError.textContent = `Investor ID "${investor_id}" already exists.`;
    formError.hidden = false;
    return;
  }

  const expertise = expertiseRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  investors.unshift({
    investor_id,
    occupation,
    expertise,
    investment,
    capacity,
    phone_number,
  });

  form.reset();
  renderCards();
  showToast(`Added investor ${investor_id}`);
});

searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value.trim();
  renderCards();
});

filterPills.addEventListener("click", (event) => {
  const btn = event.target.closest(".pill");
  if (!btn) return;

  filterPills.querySelectorAll(".pill").forEach((pill) => pill.classList.remove("active"));
  btn.classList.add("active");
  activeFilter = btn.dataset.filter;
  renderCards();
});

cardsContainer.addEventListener("click", async (event) => {
  const copyBtn = event.target.closest("[data-copy-id]");
  if (copyBtn) {
    const id = copyBtn.dataset.copyId;
    try {
      await navigator.clipboard.writeText(id);
      showToast(`Copied ${id} to clipboard`);
    } catch {
      showToast(`Investor ID: ${id}`);
    }
    return;
  }

  const removeBtn = event.target.closest("[data-remove-id]");
  if (removeBtn) {
    const id = removeBtn.dataset.removeId;
    investors = investors.filter((item) => item.investor_id !== id);
    renderCards();
    showToast(`Removed ${id}`);
  }
});

renderCards();
