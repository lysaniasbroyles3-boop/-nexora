
"use strict";

/* ==========================================
   NEXORA 3.0 — CORE SYSTEM
========================================== */

const STORAGE_KEY = "nexora_business_data";

const defaultData = {
  products: [],
  sales: []
};

let data = loadData();

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(defaultData);

    const parsed = JSON.parse(saved);

    return {
      products: Array.isArray(parsed.products)
        ? parsed.products : [],
      sales: Array.isArray(parsed.sales)
        ? parsed.sales : []
    };
  } catch (error) {
    console.error("NEXORA: Could not load saved data.", error);
    return structuredClone(defaultData);
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("NEXORA: Could not save data.", error);
    showToast("Unable to save data. Check browser storage.");
  }
}

/* ==========================================
   ELEMENTS
========================================== */

const cinematic = document.getElementById("cinematic");
const loginScreen = document.getElementById("loginScreen");
const application = document.getElementById("application");

const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const rememberMe = document.getElementById("rememberMe");

const productForm = document.getElementById("productForm");
const saleForm = document.getElementById("saleForm");

let toastTimer;

/* ==========================================
   CINEMATIC INTRO
========================================== */

let introFinished = false;

function finishIntro() {
  if (introFinished) return;
  introFinished = true;

  cinematic.classList.add("leaving");

  setTimeout(() => {
    cinematic.classList.add("hidden");
    openLogin();
  }, 1000);
}

document.getElementById("skipIntro")
  .addEventListener("click", finishIntro);

window.addEventListener("load", () => {
  setTimeout(finishIntro, 6500);
});

/* ==========================================
   LOGIN
========================================== */

function openLogin() {
  loginScreen.classList.remove("hidden");

  const remembered = localStorage.getItem("nexora_remembered_email");

  if (remembered) {
    loginEmail.value = remembered;
    rememberMe.checked = true;
  }
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const email = loginEmail.value.trim();
  const password = loginPassword.value;

  if (!email || !password) return;

  if (rememberMe.checked) {
    localStorage.setItem("nexora_remembered_email", email);
  } else {
    localStorage.removeItem("nexora_remembered_email");
  }

  loginPassword.value = "";
  document.getElementById("loginError").textContent = "";

  loginScreen.classList.add("hidden");
  application.classList.remove("hidden");

  renderAll();
  showToast("Welcome to NEXORA 3.0!");
});

/*
  DEMO LOGIN ONLY:
  This accepts any nonempty email and password.
  It does not authenticate an account or protect
  private business data.
*/

/* ==========================================
   LOG OUT
========================================== */

document.getElementById("logoutButton")
  .addEventListener("click", () => {
    application.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    loginPassword.value = "";
  });

/* ==========================================
   NAVIGATION
========================================== */

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === pageId);
  });

  document.querySelectorAll(".nav-button").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  if (pageId === "dashboard") renderDashboard();
  if (pageId === "inventory") renderInventory();
  if (pageId === "sales") renderSaleOptions();
  if (pageId === "history") renderHistory();
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

/* ==========================================
   UTILITIES
========================================== */

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(value) || 0);
}

function createId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function formatDate(date) {
  return new Date(date).toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function getProduct(id) {
  return data.products.find(product => product.id === id);
}

/* ==========================================
   PRODUCT MANAGEMENT
========================================== */

productForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("productName")
    .value.trim();

  const price = Number(
    document.getElementById("productPrice").value
  );

  const stock = Number(
    document.getElementById("productStock").value
  );

  const editingId = document.getElementById("editingProductId").value;

  if (!name || !Number.isFinite(price) || price <= 0 ||
      !Number.isInteger(stock) || stock < 0) {
    showToast("Please enter valid product information.");
    return;
  }

  if (editingId) {
    const product = getProduct(editingId);

    if (!product) {
      showToast("Product could not be found.");
      resetProductForm();
      return;
    }

    product.name = name;
    product.price = price;
    product.stock = stock;

    showToast("Product updated successfully!");
  } else {
    data.products.push({
      id: createId(),
      name,
      price,
      stock,
      createdAt: new Date().toISOString()
    });

    showToast("Product added successfully!");
  }

  saveData();
  resetProductForm();
  renderAll();
});

function editProduct(id) {
  const product = getProduct(id);
  if (!product) return;

  document.getElementById("editingProductId").value = id;
  document.getElementById("productName").value = product.name;
  document.getElementById("productPrice").value = product.price;
  document.getElementById("productStock").value = product.stock;

  document.getElementById("productFormTitle").textContent = "Edit Product";
  document.getElementById("saveProductButton").textContent = "SAVE CHANGES";
  document.getElementById("cancelEdit").classList.remove("hidden");

  document.getElementById("productForm").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

function resetProductForm() {
  productForm.reset();

  document.getElementById("editingProductId").value = "";
  document.getElementById("productFormTitle").textContent = "Add New Product";
  document.getElementById("saveProductButton").textContent = "ADD PRODUCT +";
  document.getElementById("cancelEdit").classList.add("hidden");
}

document.getElementById("cancelEdit")
  .addEventListener("click", resetProductForm);

function deleteProduct(id) {
  const product = getProduct(id);
  if (!product) return;

  if (!confirm(`Delete "${product.name}" from inventory?`)) return;

  data.products = data.products.filter(item => item.id !== id);

  saveData();
  renderAll();
  showToast("Product deleted.");
}

function renderInventory() {
  const table = document.getElementById("productTable");

  document.getElementById("inventoryCount").textContent =
    `${data.products.length} PRODUCTS`;

  if (!data.products.length) {
    table.innerHTML = `
      <tr><td colspan="5" class="empty-state">
        No products yet. Add your first product above.
      </td></tr>`;
    return;
  }

  table.innerHTML = data.products.map(product => {
    let status = "In Stock";
    let statusClass = "";

    if (product.stock === 0) {
      status = "Out of Stock";
      statusClass = "out";
    } else if (product.stock <= 5) {
      status = "Low Stock";
      statusClass = "low";
    }

    return `
      <tr>
        <td><strong>${escapeHTML(product.name)}</strong></td>
        <td>${money(product.price)}</td>
        <td>${product.stock}</td>
        <td><span class="status ${statusClass}">${status}</span></td>
        <td>
          <button class="table-action"
            data-edit="${escapeHTML(product.id)}">EDIT</button>
          <button class="table-action delete"
            data-delete="${escapeHTML(product.id)}">DELETE</button>
        </td>
      </tr>`;
  }).join("");
}

/* ==========================================
   SALES MANAGEMENT
========================================== */

function renderSaleOptions() {
  const select = document.getElementById("saleProduct");

  select.innerHTML = '<option value="">Choose a product...</option>';

  data.products.forEach(product => {
    if (product.stock <= 0) return;

    const option = document.createElement("option");
    option.value = product.id;
    option.textContent =
      `${product.name} — ${money(product.price)} (${product.stock} available)`;

    select.appendChild(option);
  });

  updateSaleTotal();
}

function updateSaleTotal() {
  const id = document.getElementById("saleProduct").value;
  const quantity = Number(document.getElementById("saleQuantity").value);

  const product = getProduct(id);

  const total = product && Number.isFinite(quantity) && quantity > 0
    ? product.price * quantity
    : 0;

  document.getElementById("saleTotal").textContent = money(total);
}

document.getElementById("saleProduct")
  .addEventListener("change", updateSaleTotal);

document.getElementById("saleQuantity")
  .addEventListener("input", updateSaleTotal);

saleForm.addEventListener("submit", event => {
  event.preventDefault();

  const productId = document.getElementById("saleProduct").value;
  const quantity = Number(document.getElementById("saleQuantity").value);

  const product = getProduct(productId);
  const message = document.getElementById("saleMessage");

  if (!product) {
    message.textContent = "Please select a valid product.";
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    message.textContent = "Enter a valid quantity.";
    return;
  }

  if (quantity > product.stock) {
    message.textContent =
      `Only ${product.stock} units are available.`;
    return;
  }

  const total = product.price * quantity;

  product.stock -= quantity;

  data.sales.unshift({
    id: createId(),
    productId: product.id,
    productName: product.name,
    quantity,
    price: product.price,
    total,
    date: new Date().toISOString()
  });

  saveData();

  saleForm.reset();
  document.getElementById("saleQuantity").value = 1;
  message.textContent = "Transaction completed successfully!";

  renderAll();
  showToast(`Sale recorded: ${money(total)}`);
});

/* ==========================================
   SALES HISTORY
========================================== */

function renderHistory() {
  const table = document.getElementById("historyTable");

  document.getElementById("historyCount").textContent =
    `${data.sales.length} TRANSACTIONS`;

  if (!data.sales.length) {
    table.innerHTML = `
      <tr><td colspan="4" class="empty-state">
        No sales have been recorded yet.
      </td></tr>`;
    return;
  }

  table.innerHTML = data.sales.map(sale => `
    <tr>
      <td><strong>${escapeHTML(sale.productName || "Product")}</strong></td>
      <td>${Number(sale.quantity) || 0}</td>
      <td><strong>${money(sale.total)}</strong></td>
      <td>${escapeHTML(formatDate(sale.date))}</td>
    </tr>
  `).join("");
}

/* ==========================================
   DASHBOARD
========================================== */

function renderDashboard() {
  const revenue = data.sales.reduce(
    (sum, sale) => sum + (Number(sale.total) || 0), 0
  );

  document.getElementById("totalRevenue").textContent = money(revenue);

  document.getElementById("totalOrders").textContent =
    data.sales.length;

  document.getElementById("totalProducts").textContent =
    data.products.length;

  document.getElementById("lowStockCount").textContent =
    data.products.filter(product => product.stock <= 5).length;

  document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });

  renderChart();
  renderInventorySummary();
  renderRecentActivity();
}

function renderChart() {
  const chart = document.getElementById("revenueChart");

  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);

    const key = date.toDateString();

    const total = data.sales
      .filter(sale => new Date(sale.date).toDateString() === key)
      .reduce((sum, sale) => sum + (Number(sale.total) || 0), 0);

    days.push({
      label: date.toLocaleDateString([], { weekday: "short" }),
      total
    });
  }

  const max = Math.max(...days.map(day => day.total), 1);

  chart.innerHTML = days.map(day => {
    const height = day.total === 0
      ? 3
      : Math.max(5, (day.total / max) * 100);

    return `
      <div class="chart-column" title="${money(day.total)}">
        <div class="chart-bar" style="height:${height}%"></div>
        <span>${day.label}</span>
      </div>`;
  }).join("");
}

function renderInventorySummary() {
  const summary = document.getElementById("inventorySummary");

  const totalUnits = data.products.reduce(
    (sum, product) => sum + product.stock, 0
  );

  const low = data.products.filter(product =>
    product.stock > 0 && product.stock <= 5
  ).length;

  const out = data.products.filter(product => product.stock === 0).length;

  summary.innerHTML = `
    <div class="summary-row">
      <span>Total inventory units</span>
      <strong>${totalUnits}</strong>
    </div>
    <div class="summary-row">
      <span>Products in stock</span>
      <strong>${data.products.filter(p => p.stock > 0).length}</strong>
    </div>
    <div class="summary-row">
      <span>Low stock alerts</span>
      <strong>${low}</strong>
    </div>
    <div class="summary-row">
      <span>Out of stock</span>
      <strong>${out}</strong>
    </div>
  `;
}

function renderRecentActivity() {
  const container = document.getElementById("recentActivity");

  if (!data.sales.length) {
    container.innerHTML =
      '<div class="empty-state">Your latest sales will appear here.</div>';
    return;
  }

  container.innerHTML = data.sales.slice(0, 5).map(sale => `
    <div class="activity-row">
      <div>
        <strong>${escapeHTML(sale.productName || "Product")}</strong>
        <small>${sale.quantity} unit(s) · ${escapeHTML(formatDate(sale.date))}</small>
      </div>
      <strong>${money(sale.total)}</strong>
    </div>
  `).join("");
}

/* ==========================================
   GLOBAL TABLE ACTIONS
========================================== */

document.addEventListener("click", event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) {
    editProduct(editButton.dataset.edit);
  }

  if (deleteButton) {
    deleteProduct(deleteButton.dataset.delete);
  }
});

/* ==========================================
   RENDER EVERYTHING
========================================== */

function renderAll() {
  renderDashboard();
  renderInventory();
  renderSaleOptions();
  renderHistory();
}

/* ==========================================
   STARTUP
========================================== */

console.log("NEXORA 3.0 INITIALIZED");
console.log("BUSINESS SYSTEM READY");
