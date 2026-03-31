// Chola Chettinade billing app

const STORAGE_KEYS = {
  MENU: "cc_menu",
  SALES: "cc_sales",
  LAST_BILL: "cc_last_bill_id",
};

const TAX_RATE = 0; // set >0 if you want tax (e.g. 0.05 for 5%)

let menuItems = [];
let cartItems = [];

// ---------- Utilities ----------

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to parse storage", key, e);
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Failed to save storage", key, e);
  }
}

function formatCurrency(amount) {
  return "₹" + amount.toFixed(2);
}

function getNextBillId() {
  const last = loadFromStorage(STORAGE_KEYS.LAST_BILL, 0);
  const next = last + 1;
  saveToStorage(STORAGE_KEYS.LAST_BILL, next);
  return next;
}

function currentDateTime() {
  const now = new Date();
  return {
    display: now.toLocaleString(),
    iso: now.toISOString(),
  };
}

// ---------- Initial menu seed ----------

function defaultMenuSeed() {
  // imagePath assumes you will place images in an `images` folder
  return [
    { id: "poratta", name: "Poratta", price: 10, imagePath: "image/imagesporatta.png" },
    { id: "idly", name: "Idly", price: 7, imagePath: "image/imagesidly.png" },
    { id: "poori", name: "Poori", price: 30, imagePath: "image/imagespoori.png" },
    { id: "khushka", name: "Khushka", price: 30, imagePath: "image/imageskhushka.png" },
    { id: "dosai", name: "Dosai", price: 30, imagePath: "image/imagesdosai.png" },
    { id: "onionroast", name: "Onion Roast", price: 40, imagePath: "image/imagesonion-roast.png" },
    { id: "gheeroast", name: "Ghee Roast", price: 40, imagePath: "image/imagesghee-roast.png" },
    { id: "eggroast", name: "Egg Roast", price: 40, imagePath: "image/imagesegg-roast.png" },
    { id: "uttapam", name: "Uttapam", price: 25, imagePath: "image/imagesuttapam.png" },
    { id: "onionuttapam", name: "Onion Uttapam", price: 40, imagePath: "image/imagesonion-uttapam.png" },
    { id: "egguttapam", name: "Egg Uttapam", price: 45, imagePath: "image/imagesegg-uttapam.png" },
    { id: "omelette", name: "Omelette", price: 20, imagePath: "image/imagesomelette.png" },
    { id: "halfboil", name: "Half Boil", price: 15, imagePath: "image/imageshalfboil.png" },
    { id: "kalaki", name: "Kalaki", price: 20, imagePath: "image/imageskalaki.png" },
    { id: "chickenfry", name: "Chicken Fry", price: 110, imagePath: "image/imageschicken-fry.png" },
    { id: "kothuporatta", name: "Kothu Poratta", price: 70, imagePath: "image/imageskothu-poratta.png" },
    { id: "vichuporatta", name: "Vichu Poratta", price: 15, imagePath: "image/imagesvichu-poratta.png" },
    { id: "lappaporatta", name: "Lappa Poratta", price: 40, imagePath: "image/imageslappa-poratta.png" },
  ].map((item) => ({
    ...item,
    category: "Breakfast",
    isAvailable: true,
  }));
}

function loadMenu() {
  const stored = loadFromStorage(STORAGE_KEYS.MENU, null);
  if (stored && Array.isArray(stored) && stored.length) {
    menuItems = stored;
  } else {
    menuItems = defaultMenuSeed();
    saveToStorage(STORAGE_KEYS.MENU, menuItems);
  }
}

// ---------- DOM helpers ----------

const dom = {};

function cacheDom() {
  dom.menuGrid = document.getElementById("menu-grid");
  dom.cartBody = document.getElementById("cart-body");
  dom.subtotal = document.getElementById("subtotal-amount");
  dom.tax = document.getElementById("tax-amount");
  dom.grandTotal = document.getElementById("grand-total-amount");
  dom.clearCartBtn = document.getElementById("clear-cart-btn");
  dom.printBillBtn = document.getElementById("print-bill-btn");
  dom.payNowBtn = document.getElementById("pay-now-btn");
  dom.billNumber = document.getElementById("bill-number");
  dom.billDate = document.getElementById("bill-date");

  dom.printBill = {
    container: document.getElementById("printable-bill"),
    number: document.getElementById("print-bill-number"),
    date: document.getElementById("print-bill-date"),
    body: document.getElementById("print-bill-body"),
    subtotal: document.getElementById("print-subtotal"),
    tax: document.getElementById("print-tax"),
    grand: document.getElementById("print-grand-total"),
  };

  dom.navButtons = Array.from(document.querySelectorAll(".nav-btn"));
  dom.views = Array.from(document.querySelectorAll(".view-section"));

  // Pay modal
  dom.payModal = document.getElementById("pay-modal");
  dom.payModalAmount = document.getElementById("pay-modal-amount");
  dom.payModalClose = document.getElementById("pay-modal-close");
  dom.payModalConfirm = document.getElementById("pay-modal-confirm");

  // Report
  dom.reportMonth = document.getElementById("report-month");
  dom.reportYear = document.getElementById("report-year");
  dom.loadReportBtn = document.getElementById("load-report-btn");
  dom.reportBody = document.getElementById("report-body");
  dom.reportMonthTotal = document.getElementById("report-month-total");

  // Manage menu
  dom.manageMenuBody = document.getElementById("manage-menu-body");
  dom.menuFormTitle = document.getElementById("menu-form-title");
  dom.menuForm = document.getElementById("menu-form");
  dom.menuId = document.getElementById("menu-id");
  dom.menuName = document.getElementById("menu-name");
  dom.menuPrice = document.getElementById("menu-price");
  dom.menuImage = document.getElementById("menu-image");
  dom.menuAvailable = document.getElementById("menu-available");
  dom.menuFormReset = document.getElementById("menu-form-reset");
}

// ---------- Menu rendering ----------

function renderMenu() {
  if (!dom.menuGrid) return;
  dom.menuGrid.innerHTML = "";
  menuItems.forEach((item) => {
    const card = document.createElement("article");
    card.className = "menu-card";

    const img = document.createElement("img");
    img.src = item.imagePath || "image copy.png";
    img.alt = item.name;

    const body = document.createElement("div");
    body.className = "menu-card-body";

    const title = document.createElement("div");
    title.className = "menu-card-title";
    title.textContent = item.name;

    const price = document.createElement("div");
    price.className = "menu-card-price";
    price.textContent = formatCurrency(item.price);

    const footer = document.createElement("div");
    footer.className = "menu-card-footer";

    const avail = document.createElement("span");
    avail.className = "badge " + (item.isAvailable ? "success" : "muted");
    avail.textContent = item.isAvailable ? "Available" : "Unavailable";

    const addBtn = document.createElement("button");
    addBtn.className = "btn primary";
    addBtn.textContent = "Add";
    addBtn.disabled = !item.isAvailable;
    addBtn.addEventListener("click", () => addToCart(item.id));

    footer.appendChild(avail);
    footer.appendChild(addBtn);

    body.appendChild(title);
    body.appendChild(price);
    body.appendChild(footer);

    card.appendChild(img);
    card.appendChild(body);

    dom.menuGrid.appendChild(card);
  });
}

// ---------- Cart & billing ----------

function findCartItem(menuId) {
  return cartItems.find((c) => c.menuId === menuId);
}

function addToCart(menuId) {
  const menuItem = menuItems.find((m) => m.id === menuId);
  if (!menuItem || !menuItem.isAvailable) return;

  const existing = findCartItem(menuId);
  if (existing) {
    existing.quantity += 1;
    existing.lineTotal = existing.quantity * existing.price;
  } else {
    cartItems.push({
      menuId,
      name: menuItem.name,
      price: menuItem.price,
      quantity: 1,
      lineTotal: menuItem.price,
    });
  }
  updateBillMetaIfNeeded();
  renderCart();
}

function updateCartQty(menuId, delta) {
  const item = findCartItem(menuId);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    cartItems = cartItems.filter((c) => c.menuId !== menuId);
  } else {
    item.lineTotal = item.quantity * item.price;
  }
  renderCart();
}

function removeCartItem(menuId) {
  cartItems = cartItems.filter((c) => c.menuId !== menuId);
  renderCart();
}

function calculateTotals() {
  const subTotal = cartItems.reduce((sum, c) => sum + c.lineTotal, 0);
  const tax = subTotal * TAX_RATE;
  const grandTotal = subTotal + tax;
  return { subTotal, tax, grandTotal };
}

function renderCart() {
  if (!dom.cartBody) return;
  dom.cartBody.innerHTML = "";
  cartItems.forEach((item) => {
    const tr = document.createElement("tr");

    const tdName = document.createElement("td");
    tdName.textContent = item.name;

    const tdQty = document.createElement("td");
    const qtyWrap = document.createElement("div");
    qtyWrap.className = "qty-controls";
    const minus = document.createElement("button");
    minus.className = "qty-btn";
    minus.textContent = "-";
    minus.addEventListener("click", () => updateCartQty(item.menuId, -1));
    const qtyVal = document.createElement("span");
    qtyVal.className = "qty-value";
    qtyVal.textContent = item.quantity;
    const plus = document.createElement("button");
    plus.className = "qty-btn";
    plus.textContent = "+";
    plus.addEventListener("click", () => updateCartQty(item.menuId, 1));
    qtyWrap.appendChild(minus);
    qtyWrap.appendChild(qtyVal);
    qtyWrap.appendChild(plus);
    tdQty.appendChild(qtyWrap);

    const tdPrice = document.createElement("td");
    tdPrice.textContent = formatCurrency(item.price);

    const tdTotal = document.createElement("td");
    tdTotal.textContent = formatCurrency(item.lineTotal);

    const tdAction = document.createElement("td");
    const delBtn = document.createElement("button");
    delBtn.className = "btn danger action-btn";
    delBtn.textContent = "X";
    delBtn.addEventListener("click", () => removeCartItem(item.menuId));
    tdAction.appendChild(delBtn);

    tr.appendChild(tdName);
    tr.appendChild(tdQty);
    tr.appendChild(tdPrice);
    tr.appendChild(tdTotal);
    tr.appendChild(tdAction);

    dom.cartBody.appendChild(tr);
  });

  const totals = calculateTotals();
  dom.subtotal.textContent = formatCurrency(totals.subTotal);
  dom.tax.textContent = formatCurrency(totals.tax);
  dom.grandTotal.textContent = formatCurrency(totals.grandTotal);

  const disabled = cartItems.length === 0;
  dom.clearCartBtn.disabled = disabled;
  dom.printBillBtn.disabled = disabled;
  dom.payNowBtn.disabled = disabled;
}

function clearCart() {
  cartItems = [];
  dom.billNumber.textContent = "-";
  dom.billDate.textContent = "-";
  renderCart();
}

function updateBillMetaIfNeeded() {
  if (cartItems.length === 1) {
    const id = getNextBillId();
    const dt = currentDateTime();
    dom.billNumber.textContent = String(id);
    dom.billDate.textContent = dt.display;
  }
}

// ---------- Print bill ----------

function fillPrintableBill() {
  const totals = calculateTotals();
  dom.printBill.number.textContent = dom.billNumber.textContent || "-";
  dom.printBill.date.textContent = dom.billDate.textContent || currentDateTime().display;
  dom.printBill.body.innerHTML = "";

  cartItems.forEach((item) => {
    const tr = document.createElement("tr");
    const tdName = document.createElement("td");
    tdName.textContent = item.name;
    const tdQty = document.createElement("td");
    tdQty.textContent = item.quantity;
    const tdRate = document.createElement("td");
    tdRate.textContent = formatCurrency(item.price);
    const tdTotal = document.createElement("td");
    tdTotal.textContent = formatCurrency(item.lineTotal);
    tr.appendChild(tdName);
    tr.appendChild(tdQty);
    tr.appendChild(tdRate);
    tr.appendChild(tdTotal);
    dom.printBill.body.appendChild(tr);
  });

  dom.printBill.subtotal.textContent = formatCurrency(totals.subTotal);
  dom.printBill.tax.textContent = formatCurrency(totals.tax);
  dom.printBill.grand.textContent = formatCurrency(totals.grandTotal);
}

function handlePrintBill() {
  if (!cartItems.length) return;
  fillPrintableBill();
  window.print();
}

// ---------- Sales & Pay Now ----------

function getSales() {
  return loadFromStorage(STORAGE_KEYS.SALES, []);
}

function saveSales(sales) {
  saveToStorage(STORAGE_KEYS.SALES, sales);
}

function recordSale(paymentMode) {
  if (!cartItems.length) return;
  const totals = calculateTotals();
  const dt = currentDateTime();
  const billId = Number(dom.billNumber.textContent) || getNextBillId();

  const sale = {
    id: billId,
    dateTime: dt.iso,
    items: cartItems.map((c) => ({
      menuId: c.menuId,
      name: c.name,
      price: c.price,
      quantity: c.quantity,
      lineTotal: c.lineTotal,
    })),
    subTotal: totals.subTotal,
    tax: totals.tax,
    discount: 0,
    grandTotal: totals.grandTotal,
    paymentMode,
  };

  const sales = getSales();
  sales.push(sale);
  saveSales(sales);
}

function openPayModal() {
  if (!cartItems.length) return;
  const totals = calculateTotals();
  dom.payModalAmount.textContent = formatCurrency(totals.grandTotal);
  dom.payModal.classList.remove("hidden");
}

function closePayModal() {
  dom.payModal.classList.add("hidden");
}

function confirmPayment() {
  if (!cartItems.length) {
    closePayModal();
    return;
  }
  recordSale("UPI");
  closePayModal();
  clearCart();
  alert("Payment recorded and bill saved.");
}

// ---------- Monthly report ----------

function setupReportFilters() {
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  dom.reportMonth.innerHTML = "";
  monthNames.forEach((name, index) => {
    const opt = document.createElement("option");
    opt.value = String(index); // 0-based
    opt.textContent = name;
    dom.reportMonth.appendChild(opt);
  });

  const now = new Date();
  dom.reportMonth.value = String(now.getMonth());

  dom.reportYear.innerHTML = "";
  const currentYear = now.getFullYear();
  for (let y = currentYear - 3; y <= currentYear + 1; y++) {
    const opt = document.createElement("option");
    opt.value = String(y);
    opt.textContent = String(y);
    dom.reportYear.appendChild(opt);
  }
  dom.reportYear.value = String(currentYear);
}

function loadMonthlyReport() {
  const month = Number(dom.reportMonth.value);
  const year = Number(dom.reportYear.value);
  const sales = getSales();

  dom.reportBody.innerHTML = "";
  let total = 0;

  sales.forEach((sale) => {
    const dt = new Date(sale.dateTime);
    if (dt.getMonth() === month && dt.getFullYear() === year) {
      const tr = document.createElement("tr");
      const tdBill = document.createElement("td");
      tdBill.textContent = sale.id;
      const tdDate = document.createElement("td");
      tdDate.textContent = dt.toLocaleString();
      const tdTotal = document.createElement("td");
      tdTotal.textContent = formatCurrency(sale.grandTotal);
      tr.appendChild(tdBill);
      tr.appendChild(tdDate);
      tr.appendChild(tdTotal);
      dom.reportBody.appendChild(tr);
      total += sale.grandTotal;
    }
  });

  dom.reportMonthTotal.textContent = formatCurrency(total);
}

// ---------- Manage menu (CRUD) ----------

function renderManageMenu() {
  dom.manageMenuBody.innerHTML = "";
  menuItems.forEach((item) => {
    const tr = document.createElement("tr");

    const tdName = document.createElement("td");
    tdName.textContent = item.name;

    const tdPrice = document.createElement("td");
    tdPrice.textContent = formatCurrency(item.price);

    const tdImg = document.createElement("td");
    tdImg.textContent = item.imagePath || "";

    const tdAvail = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = "status-pill " + (item.isAvailable ? "on" : "off");
    pill.textContent = item.isAvailable ? "On" : "Off";
    tdAvail.appendChild(pill);

    const tdActions = document.createElement("td");
    const editBtn = document.createElement("button");
    editBtn.className = "btn action-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => loadItemIntoForm(item.id));

    const delBtn = document.createElement("button");
    delBtn.className = "btn danger action-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteMenuItem(item.id));

    tdActions.appendChild(editBtn);
    tdActions.appendChild(delBtn);

    tr.appendChild(tdName);
    tr.appendChild(tdPrice);
    tr.appendChild(tdImg);
    tr.appendChild(tdAvail);
    tr.appendChild(tdActions);

    dom.manageMenuBody.appendChild(tr);
  });
}

function resetMenuForm() {
  dom.menuFormTitle.textContent = "Add Menu Item";
  dom.menuId.value = "";
  dom.menuName.value = "";
  dom.menuPrice.value = "";
  dom.menuImage.value = "";
  dom.menuAvailable.checked = true;
}

function loadItemIntoForm(id) {
  const item = menuItems.find((m) => m.id === id);
  if (!item) return;
  dom.menuFormTitle.textContent = "Edit Menu Item";
  dom.menuId.value = item.id;
  dom.menuName.value = item.name;
  dom.menuPrice.value = item.price;
  dom.menuImage.value = item.imagePath || "";
  dom.menuAvailable.checked = !!item.isAvailable;
}

function deleteMenuItem(id) {
  if (!confirm("Delete this menu item?")) return;
  menuItems = menuItems.filter((m) => m.id !== id);
  saveToStorage(STORAGE_KEYS.MENU, menuItems);
  renderMenu();
  renderManageMenu();
}

function handleMenuFormSubmit(event) {
  event.preventDefault();
  const name = dom.menuName.value.trim();
  const price = Number(dom.menuPrice.value);
  const imagePath = dom.menuImage.value.trim();
  const isAvailable = dom.menuAvailable.checked;

  if (!name || !(price > 0)) {
    alert("Please enter a name and positive price.");
    return;
  }

  const existingId = dom.menuId.value;
  if (existingId) {
    const idx = menuItems.findIndex((m) => m.id === existingId);
    if (idx >= 0) {
      menuItems[idx] = {
        ...menuItems[idx],
        name,
        price,
        imagePath,
        isAvailable,
      };
    }
  } else {
    const newId = name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now();
    menuItems.push({
      id: newId,
      name,
      price,
      imagePath,
      category: "Custom",
      isAvailable,
    });
  }

  saveToStorage(STORAGE_KEYS.MENU, menuItems);
  renderMenu();
  renderManageMenu();
  resetMenuForm();
}

// ---------- Navigation ----------

function setupNav() {
  dom.navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const viewId = btn.dataset.view;
      dom.navButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      dom.views.forEach((v) => {
        if (v.id === viewId) {
          v.classList.add("active");
        } else {
          v.classList.remove("active");
        }
      });

      if (viewId === "report-view") {
        loadMonthlyReport();
      } else if (viewId === "manage-menu-view") {
        renderManageMenu();
      }
    });
  });
}

// ---------- Event wiring ----------

function wireEvents() {
  dom.clearCartBtn.addEventListener("click", clearCart);
  dom.printBillBtn.addEventListener("click", handlePrintBill);
  dom.payNowBtn.addEventListener("click", openPayModal);

  dom.payModalClose.addEventListener("click", closePayModal);
  dom.payModalConfirm.addEventListener("click", confirmPayment);
  dom.payModal.addEventListener("click", (e) => {
    if (e.target === dom.payModal) {
      closePayModal();
    }
  });

  dom.loadReportBtn.addEventListener("click", loadMonthlyReport);

  dom.menuForm.addEventListener("submit", handleMenuFormSubmit);
  dom.menuFormReset.addEventListener("click", resetMenuForm);
}

// ---------- Init ----------

function init() {
  cacheDom();
  loadMenu();
  renderMenu();
  renderCart();
  setupNav();
  setupReportFilters();
  renderManageMenu();
  wireEvents();
}

document.addEventListener("DOMContentLoaded", init);


