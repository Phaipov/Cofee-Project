const API_BASE = "/api";

const resources = {
  categories: {
    title: "Categories",
    endpoint: "categories",
    idField: "category_id",
    fields: [{ name: "category_name", label: "Category Name", type: "text", required: true }]
  },
  products: {
    title: "Products",
    endpoint: "products",
    idField: "product_id",
    fields: [
      { name: "category_id", label: "Category", type: "select", source: "categories", value: "category_id", text: "category_name", required: true },
      { name: "name", label: "Product Name", type: "text", required: true },
      { name: "price", label: "Price", type: "number", step: "0.01", required: true },
      { name: "description", label: "Description", type: "textarea" }
    ]
  },
  customers: {
    title: "Customers",
    endpoint: "customers",
    idField: "customer_id",
    fields: [
      { name: "name", label: "Customer Name", type: "text", required: true },
      { name: "phone", label: "Phone", type: "text" },
      { name: "email", label: "Email", type: "email" },
      { name: "address", label: "Address", type: "text" }
    ]
  },
  employees: {
    title: "Employees",
    endpoint: "employees",
    idField: "employee_id",
    fields: [
      { name: "name", label: "Employee Name", type: "text", required: true },
      { name: "position", label: "Position", type: "text" },
      { name: "salary", label: "Salary", type: "number", step: "0.01" },
      { name: "phone", label: "Phone", type: "text" }
    ]
  },
  inventory: {
    title: "Inventory",
    endpoint: "inventory",
    idField: "inventory_id",
    fields: [
      { name: "product_id", label: "Product", type: "select", source: "products", value: "product_id", text: "name", required: true },
      { name: "stock_quantity", label: "Stock Quantity", type: "number", required: true },
      { name: "supplier", label: "Supplier", type: "text" }
    ]
  },
  tables: {
    title: "Tables",
    endpoint: "tables",
    idField: "table_id",
    fields: [
      { name: "table_number", label: "Table Number", type: "text", required: true },
      { name: "capacity", label: "Capacity", type: "number", defaultValue: 2 },
      { name: "status", label: "Status", type: "select", options: ["available", "occupied", "reserved"], defaultValue: "available" }
    ]
  },
  orders: {
    title: "Orders",
    endpoint: "orders",
    idField: "order_id",
    fields: [
      { name: "customer_id", label: "Customer", type: "select", source: "customers", value: "customer_id", text: "name" },
      { name: "employee_id", label: "Employee", type: "select", source: "employees", value: "employee_id", text: "name", required: true },
      { name: "table_id", label: "Table", type: "select", source: "tables", value: "table_id", text: "table_number", prefix: "Table " },
      { name: "total_amount", label: "Total Amount", type: "number", step: "0.01", required: true }
    ]
  },
  payments: {
    title: "Payments",
    endpoint: "payments",
    idField: "payment_id",
    fields: [
      { name: "order_id", label: "Order", type: "select", source: "orders", value: "order_id", text: "order_id", prefix: "Order #", required: true },
      { name: "amount", label: "Amount", type: "number", step: "0.01", required: true },
      { name: "payment_type", label: "Payment Type", type: "select", options: ["Cash", "ABA", "Credit Card"], required: true }
    ]
  },
  orderDetails: {
    title: "Order Details",
    endpoint: "order-details",
    idField: "detail_id",
    fields: [
      { name: "order_id", label: "Order", type: "select", source: "orders", value: "order_id", text: "order_id", prefix: "Order #", required: true },
      { name: "product_id", label: "Product", type: "select", source: "products", value: "product_id", text: "name", required: true },
      { name: "quantity", label: "Quantity", type: "number", defaultValue: 1, required: true },
      { name: "price", label: "Unit Price", type: "number", step: "0.01", required: true },
      { name: "subtotal", label: "Subtotal", type: "number", step: "0.01", required: true }
    ]
  }
};

const state = {
  data: {},
  currentResource: null,
  editingId: null,
  itemRowCounter: 0,
  lastReceipt: null,
  currentUser: null
};

const $ = (id) => document.getElementById(id);
const pageTitle = $("pageTitle");
const dashboardPage = $("dashboardPage");
const crudPage = $("crudPage");
const tableHead = $("tableHead");
const tableBody = $("tableBody");
const searchInput = $("searchInput");
const dataModal = $("dataModal");
const dataForm = $("dataForm");
const modalFields = $("modalFields");
const modalTitle = $("modalTitle");
const modalMode = $("modalMode");
const receiptModal = $("receiptModal");

function showLoader(show) {
  $("loader")?.classList.toggle("hidden", !show);
}

function showToast(message, type = "success") {
  const box = $("toastBox");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  box.appendChild(toast);
  setTimeout(() => toast.remove(), 4200);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function money(value) {
  const num = Number(value || 0);
  return `$${num.toFixed(2)}`;
}

function formatLabel(key) {
  return String(key).replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toLocaleString();
  }
  return value;
}

function todayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

async function api(endpoint, options = {}) {
  const url = `${API_BASE}/${endpoint}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = data?.message || data?.error || text || `HTTP ${res.status}`;
    throw new Error(`${endpoint}: ${msg}`);
  }
  return data;
}

async function loadResourceData(key, force = false) {
  if (!force && state.data[key]) return state.data[key];
  const conf = resources[key];
  const data = await api(conf.endpoint);
  state.data[key] = Array.isArray(data) ? data : (data?.data || data?.rows || []);
  return state.data[key];
}

async function loadAllData() {
  const keys = Object.keys(resources);
  const results = await Promise.allSettled(keys.map(key => loadResourceData(key, true)));
  const failed = results.filter(r => r.status === "rejected");
  if (failed.length) {
    console.warn("Some APIs failed:", failed);
    showToast("Some API lists could not load. Check backend routes and CORS.", "error");
  }
}

function setActiveNav(btn) {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
}

async function showDashboard() {
  state.currentResource = null;
  pageTitle.textContent = "Dashboard";
  crudPage.classList.remove("active-page");
  dashboardPage.classList.add("active-page");
  await loadDashboard();
}

async function loadDashboard() {
  showLoader(true);
  try {
    await loadAllData();
    renderStats();
    renderReports();
    await fillQuickOrderLists();
    if (!document.querySelector(".order-item-row")) addItemRow();
    updateAllItemRows();
  } finally {
    showLoader(false);
  }
}

const statMeta = {
  categories: { icon: "🏷️", color: "amber" },
  products: { icon: "🍰", color: "rose" },
  customers: { icon: "👥", color: "blue" },
  employees: { icon: "🧑‍💼", color: "violet" },
  inventory: { icon: "📦", color: "emerald" },
  tables: { icon: "🪑", color: "teal" },
  orders: { icon: "🧾", color: "orange" },
  payments: { icon: "💳", color: "green" },
  orderDetails: { icon: "📋", color: "indigo" }
};

function getScopedOrders() {
  const orders = state.data.orders || [];
  if (!state.currentUser) return orders;
  return orders.filter(o => String(o.employee_id) === String(state.currentUser.employee_id));
}

function getScopedData(key) {
  const rows = state.data[key] || [];
  if (!state.currentUser) return rows;
  if (key === "orders") return getScopedOrders();
  if (key === "employees") return rows.filter(e => String(e.employee_id) === String(state.currentUser.employee_id));
  if (key === "payments" || key === "orderDetails") {
    const myOrderIds = new Set(getScopedOrders().map(o => String(o.order_id)));
    return rows.filter(r => myOrderIds.has(String(r.order_id)));
  }
  return rows;
}

function renderStats() {
  const grid = $("statsGrid");
  grid.innerHTML = "";
  Object.entries(resources).forEach(([key, conf]) => {
    const meta = statMeta[key] || { icon: "☕", color: "amber" };
    const card = document.createElement("div");
    card.className = `stat-card stat-${meta.color}`;
    card.title = `Open ${conf.title}`;
    card.innerHTML = `
      <div class="stat-top">
        <p>${escapeHtml(conf.title)}</p>
        <span class="stat-ico">${meta.icon}</span>
      </div>
      <strong>${getScopedData(key).length}</strong>`;
    card.addEventListener("click", async () => {
      const navBtn = document.querySelector(`.nav-item[data-resource="${key}"]`);
      if (navBtn) setActiveNav(navBtn);
      await openResource(key);
    });
    grid.appendChild(card);
  });
}

function getPaymentByOrderId(orderId) {
  return getScopedData("payments").find(p => String(p.order_id) === String(orderId));
}

function paymentStatusForOrder(orderId) {
  return getPaymentByOrderId(orderId) ? "Paid" : "Pending";
}

function renderReports() {
  const payments = getScopedData("payments");
  const orders = getScopedData("orders");
  const details = getScopedData("orderDetails");
  const products = state.data.products || [];
  const inventory = state.data.inventory || [];
  const today = todayKey();
  const todayPayments = payments.filter(p => todayKey(p.payment_date) === today);
  const todayOrders = orders.filter(o => todayKey(o.order_date) === today);
  const paidIds = new Set(payments.map(p => String(p.order_id)));
  const pendingOrders = orders.filter(o => !paidIds.has(String(o.order_id)));

  $("todaySales").textContent = money(todayPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0));
  $("todayOrders").textContent = todayOrders.length;
  $("pendingOrders").textContent = pendingOrders.length;
  $("pendingAmount").textContent = money(pendingOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0));
  $("totalPaid").textContent = money(payments.reduce((sum, p) => sum + Number(p.amount || 0), 0));

  const qtyByProduct = {};
  details.forEach(d => qtyByProduct[d.product_id] = (qtyByProduct[d.product_id] || 0) + Number(d.quantity || 0));
  const bestId = Object.entries(qtyByProduct).sort((a, b) => b[1] - a[1])[0]?.[0];
  const best = products.find(p => String(p.product_id) === String(bestId));
  $("bestProduct").textContent = best ? best.name : "-";

  renderSalesChart(payments);
  renderLowStock(inventory);
}

function renderSalesChart(payments) {
  const chart = $("salesChart");
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(todayKey(d));
  }
  const totals = days.map(day => payments.filter(p => todayKey(p.payment_date) === day).reduce((sum, p) => sum + Number(p.amount || 0), 0));
  const max = Math.max(...totals, 1);
  chart.innerHTML = days.map((day, i) => {
    const total = totals[i];
    const width = Math.max((total / max) * 100, total > 0 ? 5 : 0);
    return `<div class="bar-line"><span>${new Date(day).toLocaleDateString(undefined, { weekday: "short" })}</span><div class="bar-bg"><div class="bar-fill" style="width:${width}%"></div></div><strong>${money(total)}</strong></div>`;
  }).join("");
}

function renderLowStock(inventory) {
  const list = $("lowStockList");
  const low = inventory.filter(i => Number(i.stock_quantity || 0) <= 10);
  if (!low.length) {
    list.innerHTML = `<div class="low-ok">✅ Stock is good. No low stock products.</div>`;
    return;
  }
  list.innerHTML = low.slice(0, 8).map(item => `<div class="low-item"><span>${escapeHtml(item.product_name || `Product #${item.product_id}`)}</span><strong>${Number(item.stock_quantity || 0)} left</strong></div>`).join("");
}

async function openResource(key) {
  showLoader(true);
  try {
    state.currentResource = key;
    const conf = resources[key];
    pageTitle.textContent = conf.title;
    dashboardPage.classList.remove("active-page");
    crudPage.classList.add("active-page");
    searchInput.value = "";
    await loadAllData();
    renderTable();
  } finally {
    showLoader(false);
  }
}

function getColumns(conf, rows) {
  if (!rows.length) return [conf.idField, ...conf.fields.map(f => f.name)];
  const fixed = [conf.idField, ...conf.fields.map(f => f.name)];
  const extras = Object.keys(rows[0]).filter(k => !fixed.includes(k));
  return [...fixed, ...extras].slice(0, 12);
}

function buildPaymentFlowRows() {
  const orders = getScopedOrders();
  const tables = state.data.tables || [];
  return [...orders].sort((a, b) => Number(b.order_id || 0) - Number(a.order_id || 0)).map(order => {
    const payment = getPaymentByOrderId(order.order_id);
    const table = tables.find(t => String(t.table_id) === String(order.table_id));
    return {
      payment_status: payment ? "Paid" : "Pending",
      order_id: order.order_id,
      table_number: order.table_number || (table ? `Table ${table.table_number}` : "Takeaway"),
      customer_name: order.customer_name || "Walk-in",
      employee_name: order.employee_name || "-",
      amount: payment?.amount ?? order.total_amount,
      payment_type: payment?.payment_type || "-",
      payment_date: payment?.payment_date || "-",
      payment_id: payment?.payment_id || "-"
    };
  });
}

function renderTable() {
  const key = state.currentResource;
  if (!key) return;
  const conf = resources[key];
  const rows = key === "payments" ? buildPaymentFlowRows() : getScopedData(key);
  const search = searchInput.value.trim().toLowerCase();
  const filtered = search ? rows.filter(r => Object.values(r).join(" ").toLowerCase().includes(search)) : rows;
  let columns = key === "payments"
    ? ["payment_status", "order_id", "table_number", "customer_name", "employee_name", "amount", "payment_type", "payment_date", "payment_id"]
    : getColumns(conf, filtered);
  if (key === "orders" && !columns.includes("payment_status")) columns.push("payment_status");

  tableHead.innerHTML = `<tr>${columns.map(c => `<th>${formatLabel(c)}</th>`).join("")}<th>Actions</th></tr>`;
  if (!filtered.length) {
    tableBody.innerHTML = `<tr><td colspan="${columns.length + 1}">No data found.</td></tr>`;
    return;
  }
  tableBody.innerHTML = filtered.map(row => `<tr>${columns.map(col => `<td>${renderCell(key, row, col)}</td>`).join("")}<td>${renderActions(key, row, conf)}</td></tr>`).join("");
}

function renderCell(key, row, col) {
  if (col === "payment_status") {
    const status = key === "orders" ? paymentStatusForOrder(row.order_id) : row.payment_status;
    return `<span class="status-badge ${status === "Paid" ? "paid" : "pending"}">${status}</span>`;
  }
  if (key === "tables" && col === "status") {
    const status = String(row.status || "available");
    return `<span class="status-badge ${status.toLowerCase() === "available" ? "paid" : "pending"}">${escapeHtml(status)}</span>`;
  }
  return escapeHtml(formatValue(row[col]));
}

function renderActions(key, row, conf) {
  if (key === "payments") {
    if (row.payment_status === "Pending") {
      return `<div class="row-actions"><button class="small-btn pay-now" onclick="markOrderPaid('${row.order_id}')">Mark Paid</button><button class="small-btn pending-btn" disabled>Pending</button><button class="small-btn" onclick="showReceiptForOrder('${row.order_id}')">Receipt</button></div>`;
    }
    return `<div class="row-actions"><button class="small-btn paid-btn" disabled>Paid</button><button class="small-btn" onclick="showReceiptForOrder('${row.order_id}')">Receipt</button><button class="small-btn" onclick="openModal('payments','${row.payment_id}')">Edit</button><button class="small-btn delete" onclick="deleteRow('payments','${row.payment_id}')">Delete</button></div>`;
  }
  if (key === "orders") {
    const status = paymentStatusForOrder(row.order_id);
    const payButton = status === "Paid" ? `<button class="small-btn paid-btn" disabled>Paid</button>` : `<button class="small-btn pay-now" onclick="markOrderPaid('${row.order_id}')">Mark Paid</button>`;
    return `<div class="row-actions">${payButton}<button class="small-btn" onclick="showReceiptForOrder('${row.order_id}')">Receipt</button><button class="small-btn" onclick="openModal('${key}','${row[conf.idField]}')">Edit</button><button class="small-btn delete" onclick="deleteRow('${key}','${row[conf.idField]}')">Delete</button></div>`;
  }
  return `<div class="row-actions"><button class="small-btn" onclick="openModal('${key}','${row[conf.idField]}')">Edit</button><button class="small-btn delete" onclick="deleteRow('${key}','${row[conf.idField]}')">Delete</button></div>`;
}

async function openModal(key, id = null) {
  const conf = resources[key];
  state.currentResource = key;
  state.editingId = id;
  modalMode.textContent = id ? "Edit" : "Add";
  modalTitle.textContent = id ? `Edit ${conf.title}` : `Add New ${conf.title}`;
  modalFields.innerHTML = "";
  const row = id ? (state.data[key] || []).find(item => String(item[conf.idField]) === String(id)) : null;
  for (const field of conf.fields) await buildField(field, row?.[field.name]);
  setupAutoCalculations();
  dataModal.classList.add("show");
  dataModal.setAttribute("aria-hidden", "false");
}

async function buildField(field, value) {
  const label = document.createElement("label");
  label.innerHTML = `${escapeHtml(field.label)} ${field.required ? '<span class="required">*</span>' : ''}`;
  let input;
  if (field.type === "textarea") {
    input = document.createElement("textarea");
  } else if (field.type === "select") {
    input = document.createElement("select");
    input.innerHTML = `<option value="">Choose ${escapeHtml(field.label)}</option>`;
    if (field.options) {
      field.options.forEach(opt => {
        const o = document.createElement("option");
        o.value = opt;
        o.textContent = opt;
        input.appendChild(o);
      });
    }
    if (field.source) {
      let list = await loadResourceData(field.source, false);
      if (state.currentUser) {
        if (field.name === "employee_id") {
          list = list.filter(item => String(item.employee_id) === String(state.currentUser.employee_id));
        } else if (field.name === "order_id") {
          const myOrderIds = new Set(getScopedOrders().map(o => String(o.order_id)));
          list = list.filter(item => myOrderIds.has(String(item.order_id)));
        }
      }
      if (state.currentResource === "orders" && field.name === "table_id") {
        const openIds = new Set(getOpenTablesForOrder().map(t => String(t.table_id)));
        list = list.filter(t => openIds.has(String(t.table_id)) || (value && String(t.table_id) === String(value)));
      }
      list.forEach(item => {
        const o = document.createElement("option");
        o.value = item[field.value];
        o.textContent = `${field.prefix || ""}${item[field.text] ?? item[field.value]}`;
        input.appendChild(o);
      });
    }
  } else {
    input = document.createElement("input");
    input.type = field.type || "text";
    if (field.step) input.step = field.step;
  }
  input.name = field.name;
  input.id = `field_${field.name}`;
  if (field.required) input.required = true;
  if (state.currentUser && field.name === "employee_id" && !value) {
    input.value = state.currentUser.employee_id;
  } else {
    input.value = value ?? field.defaultValue ?? "";
  }
  label.appendChild(input);
  modalFields.appendChild(label);
}

function setupAutoCalculations() {
  const productSelect = $("field_product_id");
  const priceInput = $("field_price");
  const quantityInput = $("field_quantity");
  const subtotalInput = $("field_subtotal");
  if (!productSelect || !priceInput || !quantityInput || !subtotalInput) return;
  const update = () => {
    const product = (state.data.products || []).find(p => String(p.product_id) === String(productSelect.value));
    if (product && !state.editingId) priceInput.value = Number(product.price || 0).toFixed(2);
    subtotalInput.value = (Number(priceInput.value || 0) * Number(quantityInput.value || 0)).toFixed(2);
  };
  productSelect.addEventListener("change", update);
  priceInput.addEventListener("input", update);
  quantityInput.addEventListener("input", update);
  update();
}

function closeModal() {
  dataModal.classList.remove("show");
  dataModal.setAttribute("aria-hidden", "true");
  dataForm.reset();
  state.editingId = null;
}

function convertValue(field, value) {
  const isIdSelect = field.type === "select" && field.name.endsWith("_id");
  if (field.type === "number" || isIdSelect) return value === "" ? null : Number(value);
  return value;
}

async function submitForm(event) {
  event.preventDefault();
  const key = state.currentResource;
  const conf = resources[key];
  const formData = new FormData(dataForm);
  const payload = {};
  conf.fields.forEach(field => payload[field.name] = convertValue(field, formData.get(field.name)));
  showLoader(true);
  try {
    if (key === "orders" && payload.table_id) {
      await Promise.all([loadResourceData("tables", true), loadResourceData("orders", true), loadResourceData("payments", true)]);
      if (!isTableFree(payload.table_id, state.editingId)) {
        showToast("This table is already occupied / unpaid. Please choose another table.", "error");
        return;
      }
    }
    if (state.editingId) {
      await api(`${conf.endpoint}/${state.editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      if (key === "payments" && payload.order_id) await setTableStatusByOrder(payload.order_id, "available");
      showToast(`${conf.title} updated`);
    } else {
      await api(conf.endpoint, { method: "POST", body: JSON.stringify(payload) });
      if (key === "payments" && payload.order_id) await setTableStatusByOrder(payload.order_id, "available");
      if (key === "orders" && payload.table_id) await updateTableStatus(payload.table_id, "occupied");
      showToast(`${conf.title} inserted`);
    }
    closeModal();
    await loadAllData();
    renderStats();
    renderReports();
    await fillQuickOrderLists();
    renderTable();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    showLoader(false);
  }
}

async function deleteRow(key, id) {
  if (!confirm(`Delete this ${resources[key].title} record?`)) return;
  const conf = resources[key];
  const deleted = (state.data[key] || []).find(r => String(r[conf.idField]) === String(id));
  showLoader(true);
  try {
    await api(`${conf.endpoint}/${id}`, { method: "DELETE" });
    if (key === "payments" && deleted?.order_id) await setTableStatusByOrder(deleted.order_id, "occupied");
    if (key === "orders" && deleted?.table_id) await updateTableStatus(deleted.table_id, "available");
    await loadAllData();
    renderStats();
    renderReports();
    await fillQuickOrderLists();
    renderTable();
    showToast(`${conf.title} deleted`);
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    showLoader(false);
  }
}

function exportCSV() {
  const key = state.currentResource;
  if (!key) return;
  const rows = key === "payments" ? buildPaymentFlowRows() : getScopedData(key);
  if (!rows.length) return showToast("No data to export", "error");
  const columns = Object.keys(rows[0]);
  const csv = [columns.join(","), ...rows.map(row => columns.map(col => JSON.stringify(row[col] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${resources[key].endpoint}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function fillSelect(id, rows, valueKey, textKey, placeholder, prefix = "") {
  const select = $(id);
  if (!select) return;
  const old = select.value;
  select.innerHTML = `<option value="">${escapeHtml(placeholder)}</option>`;
  rows.forEach(row => {
    const opt = document.createElement("option");
    opt.value = row[valueKey];
    opt.textContent = `${prefix}${row[textKey]}`;
    select.appendChild(opt);
  });
  if ([...select.options].some(o => o.value === old)) select.value = old;
}

function getOpenTablesForOrder() {
  const tables = state.data.tables || [];
  const orders = state.data.orders || [];
  const payments = state.data.payments || [];
  const paidOrderIds = new Set(payments.map(p => String(p.order_id)));
  const busyTableIds = new Set(orders.filter(o => o.table_id && !paidOrderIds.has(String(o.order_id))).map(o => String(o.table_id)));
  return tables.filter(t => {
    const status = String(t.status || "available").toLowerCase();
    return status === "available" && !busyTableIds.has(String(t.table_id));
  });
}

async function fillQuickOrderLists() {
  fillSelect("qoCustomer", state.data.customers || [], "customer_id", "name", "No customer / Walk-in or add new below");
  const empSelect = $("qoEmployee");
  if (state.currentUser && empSelect) {
    empSelect.innerHTML = `<option value="${escapeHtml(state.currentUser.employee_id)}">${escapeHtml(state.currentUser.name)}</option>`;
    empSelect.value = String(state.currentUser.employee_id);
  } else {
    fillSelect("qoEmployee", state.data.employees || [], "employee_id", "name", "Choose employee");
  }
  fillSelect("qoTable", getOpenTablesForOrder(), "table_id", "table_number", "No table / Takeaway", "Table ");
  updateQuickOrderCustomer();
}

function updateQuickOrderCustomer() {
  const id = $("qoCustomer").value;
  const customer = (state.data.customers || []).find(c => String(c.customer_id) === String(id));
  $("qoAddress").value = customer?.address || "";
}

function getProductById(id) {
  return (state.data.products || []).find(p => String(p.product_id) === String(id));
}

function getInventoryForProduct(id) {
  return (state.data.inventory || []).find(i => String(i.product_id) === String(id));
}

function buildProductOptions(selected = "") {
  const products = state.data.products || [];
  return `<option value="">Choose product</option>` + products.map(p => `<option value="${p.product_id}" ${String(p.product_id) === String(selected) ? "selected" : ""}>${escapeHtml(p.name)} - ${money(p.price)}</option>`).join("");
}

function addItemRow(selected = "") {
  const body = $("orderItemsBody");
  const tr = document.createElement("tr");
  tr.className = "order-item-row";
  tr.innerHTML = `
    <td data-label="Product"><select class="item-product" required>${buildProductOptions(selected)}</select></td>
    <td data-label="Stock"><span class="stock-pill item-stock">-</span></td>
    <td data-label="Qty"><input class="item-qty" type="number" min="1" value="1" required></td>
    <td data-label="Unit Price"><input class="item-price" type="number" step="0.01" readonly></td>
    <td data-label="Subtotal"><input class="item-subtotal" type="number" step="0.01" readonly></td>
    <td><button type="button" class="small-btn delete remove-item">Remove</button></td>`;
  body.appendChild(tr);
  tr.querySelector(".item-product").addEventListener("change", () => updateItemRow(tr));
  tr.querySelector(".item-qty").addEventListener("input", () => updateItemRow(tr));
  tr.querySelector(".remove-item").addEventListener("click", () => {
    if (document.querySelectorAll(".order-item-row").length === 1) {
      tr.querySelector(".item-product").value = "";
      tr.querySelector(".item-qty").value = 1;
      updateItemRow(tr);
    } else {
      tr.remove();
      updateGrandTotal();
    }
  });
  updateItemRow(tr);
}

function updateItemRow(tr) {
  const id = tr.querySelector(".item-product").value;
  const product = getProductById(id);
  const inv = getInventoryForProduct(id);
  const qty = Number(tr.querySelector(".item-qty").value || 0);
  const price = Number(product?.price || 0);
  const stock = Number(inv?.stock_quantity ?? 0);
  tr.querySelector(".item-price").value = product ? price.toFixed(2) : "";
  tr.querySelector(".item-subtotal").value = product ? (price * qty).toFixed(2) : "";
  const stockEl = tr.querySelector(".item-stock");
  if (!product) {
    stockEl.textContent = "-";
    stockEl.className = "stock-pill item-stock";
  } else if (!inv) {
    stockEl.textContent = "No stock";
    stockEl.className = "stock-pill item-stock low";
  } else {
    stockEl.textContent = `${stock} left`;
    stockEl.className = `stock-pill item-stock ${(stock <= 10 || qty > stock) ? "low" : ""}`;
  }
  updateGrandTotal();
}

function updateAllItemRows() {
  document.querySelectorAll(".order-item-row").forEach(tr => {
    const select = tr.querySelector(".item-product");
    const selected = select.value;
    select.innerHTML = buildProductOptions(selected);
    updateItemRow(tr);
  });
}

function getOrderItems() {
  return [...document.querySelectorAll(".order-item-row")].map(tr => {
    const product_id = Number(tr.querySelector(".item-product").value || 0);
    const quantity = Number(tr.querySelector(".item-qty").value || 0);
    const price = Number(tr.querySelector(".item-price").value || 0);
    const subtotal = Number(tr.querySelector(".item-subtotal").value || 0);
    const product = getProductById(product_id);
    const inventory = getInventoryForProduct(product_id);
    return { product_id, quantity, price, subtotal, product_name: product?.name || "", inventory };
  }).filter(i => i.product_id && i.quantity > 0 && i.subtotal > 0);
}

function updateGrandTotal() {
  $("grandTotal").textContent = money(getOrderItems().reduce((sum, i) => sum + i.subtotal, 0));
}

function value(id) {
  const el = $(id);
  return el ? el.value.trim() : "";
}

function extractInsertedId(result, fieldName) {
  return result?.[fieldName] || result?.insertId || result?.id || result?.data?.[fieldName] || result?.data?.insertId || result?.result?.[fieldName] || result?.result?.insertId;
}

async function createCustomerIfManual() {
  const newName = value("qoNewCustomerName");
  const selected = value("qoCustomer");
  if (!newName) return selected ? Number(selected) : null;
  const payload = {
    name: newName,
    phone: value("qoNewCustomerPhone"),
    email: value("qoNewCustomerEmail"),
    address: value("qoNewCustomerAddress")
  };
  const beforeMax = maxId(state.data.customers || [], "customer_id");
  const result = await api("customers", { method: "POST", body: JSON.stringify(payload) });
  const id = extractInsertedId(result, "customer_id");
  if (id) return Number(id);
  const customers = await loadResourceData("customers", true);
  const newest = customers.filter(c => Number(c.customer_id) > beforeMax).sort((a, b) => Number(b.customer_id) - Number(a.customer_id))[0];
  if (newest?.customer_id) return Number(newest.customer_id);
  const match = [...customers].reverse().find(c => String(c.name || "").toLowerCase() === newName.toLowerCase());
  return match?.customer_id ? Number(match.customer_id) : null;
}

function maxId(rows, field) {
  return rows.reduce((max, r) => Math.max(max, Number(r[field] || 0)), 0);
}

async function updateInventoryAfterSale(items) {
  for (const item of items) {
    const inv = item.inventory;
    if (!inv?.inventory_id) continue;
    const newStock = Math.max(0, Number(inv.stock_quantity || 0) - Number(item.quantity || 0));
    const payload = { product_id: Number(inv.product_id), stock_quantity: newStock, supplier: inv.supplier || "" };
    try { await api(`inventory/${inv.inventory_id}`, { method: "PUT", body: JSON.stringify(payload) }); } catch (err) { console.warn("Stock update failed:", err.message); }
  }
}

function isTableFree(tableId, excludeOrderId = null) {
  if (!tableId) return true;
  const table = (state.data.tables || []).find(t => String(t.table_id) === String(tableId));
  if (!table) return false;
  const status = String(table.status || "available").toLowerCase();
  const paidOrderIds = new Set((state.data.payments || []).map(p => String(p.order_id)));
  const hasUnpaidOrder = (state.data.orders || []).some(o =>
    String(o.table_id) === String(tableId) &&
    String(o.order_id) !== String(excludeOrderId || "") &&
    !paidOrderIds.has(String(o.order_id))
  );
  return status === "available" && !hasUnpaidOrder;
}

async function updateTableStatus(tableId, status) {
  if (!tableId) return;
  const table = (state.data.tables || []).find(t => String(t.table_id) === String(tableId));
  if (!table?.table_id) return;
  const payload = { table_number: table.table_number, capacity: Number(table.capacity || 2), status };
  try { await api(`tables/${table.table_id}`, { method: "PUT", body: JSON.stringify(payload) }); } catch (err) { console.warn("Table status update failed:", err.message); }
}

async function setTableStatusByOrder(orderId, status) {
  const order = (state.data.orders || []).find(o => String(o.order_id) === String(orderId));
  if (order?.table_id) await updateTableStatus(order.table_id, status);
}

async function markOrderPaid(orderId) {
  const order = getScopedOrders().find(o => String(o.order_id) === String(orderId));
  if (!order) return showToast("Order not found", "error");
  if (getPaymentByOrderId(orderId)) return showToast("This order is already paid", "error");
  const typeInput = prompt("Payment type? Cash, ABA, or Credit Card", "Cash");
  if (typeInput === null) return;
  const lower = typeInput.trim().toLowerCase();
  const payment_type = lower === "aba" ? "ABA" : lower === "credit card" ? "Credit Card" : "Cash";
  const amount = Number(order.total_amount || 0);
  if (amount <= 0) return showToast("Order amount invalid", "error");
  showLoader(true);
  try {
    await api("payments", { method: "POST", body: JSON.stringify({ order_id: Number(orderId), amount, payment_type }) });
    await setTableStatusByOrder(orderId, "available");
    await loadAllData();
    renderStats();
    renderReports();
    await fillQuickOrderLists();
    if (state.currentResource) renderTable();
    showToast("Payment completed. Table can be used again.");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    showLoader(false);
  }
}

async function submitQuickOrder(event) {
  event.preventDefault();
  const employee_id = Number(value("qoEmployee"));
  const table_id = value("qoTable") ? Number(value("qoTable")) : null;
  const payment_status = value("qoPaymentStatus") || "Pending";
  const payment_type = value("qoPaymentType") || "Cash";
  const items = getOrderItems();
  const total_amount = items.reduce((sum, item) => sum + item.subtotal, 0);
  if (!employee_id) return showToast("Please choose employee", "error");
  if (!items.length) return showToast("Please add at least one product", "error");
  if (total_amount <= 0) return showToast("Total amount must be bigger than 0", "error");
  const overStock = items.find(i => i.inventory && i.quantity > Number(i.inventory.stock_quantity || 0));
  if (overStock && !confirm(`${overStock.product_name} quantity is bigger than stock. Continue?`)) return;

  showLoader(true);
  try {
    if (table_id) {
      await Promise.all([loadResourceData("tables", true), loadResourceData("orders", true), loadResourceData("payments", true)]);
      if (!isTableFree(table_id)) {
        await fillQuickOrderLists();
        showToast("This table is already occupied / unpaid. Please choose another table.", "error");
        return;
      }
    }
    const beforeMax = maxId(state.data.orders || [], "order_id");
    const customer_id = await createCustomerIfManual();
    const orderPayload = { customer_id, employee_id, table_id, total_amount };
    const orderResult = await api("orders", { method: "POST", body: JSON.stringify(orderPayload) });
    let order_id = extractInsertedId(orderResult, "order_id");
    if (!order_id) {
      const orders = await loadResourceData("orders", true);
      const newest = orders.filter(o => Number(o.order_id) > beforeMax).sort((a, b) => Number(b.order_id) - Number(a.order_id))[0];
      order_id = newest?.order_id;
    }
    if (!order_id) throw new Error("Order saved but order_id was not found. Make POST /api/orders return order_id.");

    for (const item of items) {
      await api("order-details", {
        method: "POST", body: JSON.stringify({
          order_id: Number(order_id),
          product_id: item.product_id,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal
        })
      });
    }

    if (payment_status === "Paid") {
      await api("payments", { method: "POST", body: JSON.stringify({ order_id: Number(order_id), amount: total_amount, payment_type }) });
      await updateTableStatus(table_id, "available");
    } else {
      await updateTableStatus(table_id, "occupied");
    }

    await updateInventoryAfterSale(items);
    await loadAllData();
    const receipt = buildReceiptData(order_id, customer_id, table_id, employee_id, items, total_amount, payment_type, payment_status);
    showReceipt(receipt);
    resetQuickOrderForm();
    renderStats();
    renderReports();
    await fillQuickOrderLists();
    updateAllItemRows();
    showToast(payment_status === "Paid" ? "Order paid. Table is free." : "Order pending. Table is unavailable until payment.");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    showLoader(false);
  }
}

function buildReceiptData(order_id, customer_id, table_id, employee_id, items, total, payment_type, payment_status) {
  const customer = (state.data.customers || []).find(c => String(c.customer_id) === String(customer_id));
  const table = (state.data.tables || []).find(t => String(t.table_id) === String(table_id));
  const employee = (state.data.employees || []).find(e => String(e.employee_id) === String(employee_id));
  return {
    order_id,
    date: new Date().toLocaleString(),
    customer: value("qoNewCustomerName") || customer?.name || "Walk-in",
    address: value("qoNewCustomerAddress") || customer?.address || "",
    table: table ? `Table ${table.table_number}` : "Takeaway / No table",
    employee: employee?.name || "-",
    payment_type,
    payment_status,
    total,
    items
  };
}

function buildReceiptFromExisting(orderId) {
  const order = (state.data.orders || []).find(o => String(o.order_id) === String(orderId));
  if (!order) return null;
  const payment = getPaymentByOrderId(orderId);
  const details = (state.data.orderDetails || []).filter(d => String(d.order_id) === String(orderId));
  const items = details.map(d => {
    const product = getProductById(d.product_id);
    return {
      product_name: d.product_name || product?.name || `Product #${d.product_id}`,
      quantity: Number(d.quantity || 0),
      price: Number(d.price || 0),
      subtotal: Number(d.subtotal || 0)
    };
  });
  return {
    order_id,
    date: formatValue(order.order_date || payment?.payment_date || new Date()),
    customer: order.customer_name || "Walk-in",
    address: "",
    table: order.table_number ? `Table ${order.table_number}` : "Takeaway / No table",
    employee: order.employee_name || "-",
    payment_type: payment?.payment_type || "-",
    payment_status: payment ? "Paid" : "Pending",
    total: Number(payment?.amount ?? order.total_amount ?? 0),
    items: items.length ? items : [{ product_name: "Order total", quantity: 1, price: Number(order.total_amount || 0), subtotal: Number(order.total_amount || 0) }]
  };
}

async function showReceiptForOrder(orderId) {
  await loadAllData();
  const receipt = buildReceiptFromExisting(orderId);
  if (!receipt) return showToast("Receipt not found", "error");
  showReceipt(receipt);
}

function showReceipt(receipt) {
  state.lastReceipt = receipt;
  const area = $("receiptPrintArea");
  area.innerHTML = `
    <div class="receipt-head">
      <h2>☕ Coffee Shop</h2>
      <div>Receipt #${escapeHtml(receipt.order_id)}</div>
      <div>${escapeHtml(receipt.date)}</div>
    </div>
    <div class="receipt-row"><span>Customer</span><strong>${escapeHtml(receipt.customer)}</strong></div>
    ${receipt.address ? `<div class="receipt-row"><span>Address</span><strong>${escapeHtml(receipt.address)}</strong></div>` : ""}
    <div class="receipt-row"><span>Table</span><strong>${escapeHtml(receipt.table)}</strong></div>
    <div class="receipt-row"><span>Employee</span><strong>${escapeHtml(receipt.employee)}</strong></div>
    <div class="receipt-row"><span>Status</span><strong>${escapeHtml(receipt.payment_status)}</strong></div>
    <div class="receipt-row"><span>Payment</span><strong>${escapeHtml(receipt.payment_type)}</strong></div>
    <table class="receipt-table"><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Sub</th></tr></thead><tbody>
      ${receipt.items.map(item => `<tr><td>${escapeHtml(item.product_name)}</td><td>${item.quantity}</td><td>${money(item.price)}</td><td>${money(item.subtotal)}</td></tr>`).join("")}
    </tbody></table>
    <div class="receipt-row receipt-total"><span>Total</span><strong>${money(receipt.total)}</strong></div>
    <div class="receipt-thanks">Thank you! Please come again.</div>`;
  receiptModal.classList.add("show");
  receiptModal.setAttribute("aria-hidden", "false");
}

function closeReceipt() {
  receiptModal.classList.remove("show");
  receiptModal.setAttribute("aria-hidden", "true");
}

function printReceiptOutside() {
  const area = $("receiptPrintArea");
  if (!area.innerHTML.trim()) return showToast("No receipt to print", "error");
  const win = window.open("", "receipt_print", "width=430,height=720");
  if (!win) {
    window.print();
    return;
  }
  win.document.write(`<!doctype html><html><head><title>Coffee Shop Receipt</title><style>
    @page{size:80mm auto;margin:4mm}*{box-sizing:border-box}body{margin:0;background:#fff;color:#111827;font-family:Arial,sans-serif}.receipt-box{width:72mm;margin:0 auto}.receipt-head{text-align:center;border-bottom:1px dashed #9ca3af;padding-bottom:8px;margin-bottom:8px}.receipt-head h2{font-size:18px;margin:0 0 4px}.receipt-row{display:flex;justify-content:space-between;gap:8px;margin:5px 0;font-size:12px}.receipt-row strong{text-align:right}.receipt-table{width:100%;border-collapse:collapse;margin:8px 0}.receipt-table th,.receipt-table td{border-bottom:1px solid #e5e7eb;padding:5px 2px;font-size:11px;text-align:left}.receipt-table th:nth-child(n+2),.receipt-table td:nth-child(n+2){text-align:right}.receipt-total{border-top:2px solid #111827;padding-top:8px;font-size:15px;font-weight:900}.receipt-thanks{text-align:center;margin-top:10px;color:#4b5563;font-size:12px}</style></head><body><div class="receipt-box">${area.innerHTML}</div><script>window.onload=()=>{window.focus();window.print();};<\/script></body></html>`);
  win.document.close();
}

function resetQuickOrderForm() {
  $("quickOrderForm").reset();
  $("orderItemsBody").innerHTML = "";
  addItemRow();
  updateGrandTotal();
  updateQuickOrderCustomer();
}

function setSidebarOpen(open) {
  $("sidebar")?.classList.toggle("open", open);
  $("sidebarBackdrop")?.classList.toggle("show", open);
}

function updateThemeButton(isLight) {
  const btn = $("themeBtn");
  if (btn) btn.textContent = isLight ? "🌙 Dark" : "☀️ Light";
}

function initTheme() {
  const isLight = localStorage.getItem("coffee_pos_theme") === "light";
  document.body.classList.toggle("light", isLight);
  updateThemeButton(isLight);
}

function updateAuthUI() {
  const user = state.currentUser;
  const overlay = $("loginOverlay");
  if (user) {
    overlay?.classList.add("hidden");
    if ($("loggedInName")) $("loggedInName").textContent = user.name;
    if ($("loggedInRole")) $("loggedInRole").textContent = user.position || `ID #${user.employee_id}`;
    if ($("topbarUserPill")) $("topbarUserPill").textContent = `👤 ${user.name}`;
  } else {
    overlay?.classList.remove("hidden");
    if ($("loggedInName")) $("loggedInName").textContent = "Not signed in";
    if ($("loggedInRole")) $("loggedInRole").textContent = "Employee";
    if ($("topbarUserPill")) $("topbarUserPill").textContent = "";
  }
}

async function populateLoginEmployees() {
  const select = $("loginEmployeeSelect");
  if (!select) return;
  try {
    const employees = await loadResourceData("employees", true);
    if (!employees.length) {
      select.innerHTML = `<option value="">No employees found</option>`;
      return;
    }
    select.innerHTML = `<option value="">Choose your name</option>` + employees.map(e =>
      `<option value="${escapeHtml(e.employee_id)}">${escapeHtml(e.name)}${e.position ? ` (${escapeHtml(e.position)})` : ""}</option>`
    ).join("");
  } catch (err) {
    select.innerHTML = `<option value="">Could not load employees</option>`;
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const errEl = $("loginError");
  errEl.classList.add("hidden");
  const empId = $("loginEmployeeSelect").value;
  const pin = $("loginPin").value.trim();
  const employees = state.data.employees || [];
  const emp = employees.find(e => String(e.employee_id) === String(empId));
  if (!emp) {
    errEl.textContent = "Please select an employee.";
    errEl.classList.remove("hidden");
    return;
  }
  const phone = String(emp.phone || "").trim();
  const valid = phone ? (pin === phone || pin === String(emp.employee_id)) : (pin === String(emp.employee_id));
  if (!valid) {
    errEl.textContent = phone ? "Incorrect phone number or employee ID." : "Incorrect employee ID.";
    errEl.classList.remove("hidden");
    return;
  }
  state.currentUser = emp;
  localStorage.setItem("coffee_pos_employee", String(emp.employee_id));
  $("loginPin").value = "";
  updateAuthUI();
  const dashNav = document.querySelector('.nav-item[data-page="dashboard"]');
  if (dashNav) setActiveNav(dashNav);
  await showDashboard();
  showToast(`Welcome, ${emp.name}!`);
}

function logout() {
  state.currentUser = null;
  localStorage.removeItem("coffee_pos_employee");
  updateAuthUI();
  populateLoginEmployees();
  showToast("Signed out");
}

async function initApp() {
  initTheme();
  bindEvents();
  await populateLoginEmployees();
  const savedId = localStorage.getItem("coffee_pos_employee");
  if (savedId) {
    const emp = (state.data.employees || []).find(e => String(e.employee_id) === String(savedId));
    if (emp) {
      state.currentUser = emp;
      updateAuthUI();
      await showDashboard();
      return;
    }
    localStorage.removeItem("coffee_pos_employee");
  }
  updateAuthUI();
}

function bindEvents() {
  $("loginForm")?.addEventListener("submit", handleLogin);
  $("logoutBtn")?.addEventListener("click", logout);
  document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", async () => {
    setActiveNav(btn);
    setSidebarOpen(false);
    if (btn.dataset.page === "dashboard") await showDashboard();
    if (btn.dataset.resource) await openResource(btn.dataset.resource);
  }));
  $("mobileMenuBtn")?.addEventListener("click", () => setSidebarOpen(true));
  $("closeSidebarBtn")?.addEventListener("click", () => setSidebarOpen(false));
  $("sidebarBackdrop")?.addEventListener("click", () => setSidebarOpen(false));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      setSidebarOpen(false);
      if (dataModal.classList.contains("show")) closeModal();
      if (receiptModal.classList.contains("show")) closeReceipt();
    }
  });
  $("addBtn").addEventListener("click", () => openModal(state.currentResource));
  $("refreshBtn").addEventListener("click", async () => { showLoader(true); try { await loadAllData(); renderTable(); showToast("Refreshed"); } finally { showLoader(false); } });
  $("exportBtn").addEventListener("click", exportCSV);
  $("closeModalBtn").addEventListener("click", closeModal);
  $("cancelBtn").addEventListener("click", closeModal);
  dataModal.addEventListener("click", e => { if (e.target === dataModal) closeModal(); });
  dataForm.addEventListener("submit", submitForm);
  searchInput.addEventListener("input", renderTable);
  $("reloadDashboardBtn").addEventListener("click", loadDashboard);
  $("quickOrderForm").addEventListener("submit", submitQuickOrder);
  $("qoCustomer").addEventListener("change", updateQuickOrderCustomer);
  $("addItemBtn").addEventListener("click", () => addItemRow());
  $("clearOrderBtn").addEventListener("click", resetQuickOrderForm);
  $("themeBtn").addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light");
    localStorage.setItem("coffee_pos_theme", isLight ? "light" : "dark");
    updateThemeButton(isLight);
  });
  $("closeReceiptBtn").addEventListener("click", closeReceipt);
  $("closeReceiptFooterBtn").addEventListener("click", closeReceipt);
  $("printReceiptBtn").addEventListener("click", printReceiptOutside);
  receiptModal.addEventListener("click", e => { if (e.target === receiptModal) closeReceipt(); });
}

window.openModal = openModal;
window.deleteRow = deleteRow;
window.markOrderPaid = markOrderPaid;
window.showReceiptForOrder = showReceiptForOrder;

initApp();
