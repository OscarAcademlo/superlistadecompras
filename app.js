// ====== SÚPER LISTA — ESTADO Y LOCALSTORAGE ======

// Estado en memoria
let shoppingLists = [];     // Listas activas (incluye pendientes)
let activeListId = null;    // ID de la lista que se está viendo en el modal
let purchaseHistory = [];   // Historial de compras finalizadas

const STORAGE_KEY = "superlista_data_v1";
const HISTORY_KEY = "superlista_history_v1";

// ====== UTILIDADES ======
function showMessage(message, type = "success") {
  const box = document.getElementById("message-box");
  if (!box) return;

  box.textContent = message;
  box.className =
    "fixed bottom-4 right-4 p-4 rounded-xl shadow-2xl text-white transition-opacity duration-300 opacity-100";

  if (type === "success") box.classList.add("bg-green-500");
  else box.classList.add("bg-red-500");

  setTimeout(() => {
    box.classList.remove("opacity-100");
    box.classList.add("opacity-0");
  }, 2500);
}

function formatCurrency(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  }).format(num);
}

function formatDate(dateStr) {
  if (!dateStr) return "Sin fecha";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Sin fecha";

  return new Intl.DateTimeFormat("es-ES", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

// ====== LOCAL STORAGE LISTAS ======
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) shoppingLists = [];
    else shoppingLists = JSON.parse(raw) || [];
  } catch (e) {
    shoppingLists = [];
  }
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(shoppingLists));
  } catch (e) {
    showMessage("Error guardando listas", "error");
  }
}

// ====== LOCAL STORAGE HISTORIAL ======
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    purchaseHistory = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(purchaseHistory)) purchaseHistory = [];
  } catch (e) {
    purchaseHistory = [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(purchaseHistory));
  } catch (e) {
    showMessage("Error guardando historial", "error");
  }
}

// Agregar una lista finalizada al historial
function agregarCompraAlHistorial(list) {
  if (!list) return;

  // Total: solo ítems MARCADOS como "Comprado" (no los sin stock)
  const purchasedItems = list.items.filter(
    (i) => i.isPurchased && !i.noStock
  );
  const totalSpent = purchasedItems.reduce(
    (sum, i) => sum + (Number(i.price) || 0),
    0
  );

  const record = {
    id: crypto.randomUUID(),
    name: list.name,
    date: list.date || new Date().toISOString().substring(0, 10),
    total: totalSpent,
    itemsCount: list.items.length,
    purchasedCount: list.items.filter((i) => i.isPurchased).length,
    createdAt: new Date().toISOString(),
    items: list.items.map((i) => ({ ...i })), // copia de los ítems
  };

  purchaseHistory.unshift(record);
  saveHistory();
}

// ====== MODAL LISTAS ======
function openListModal(id = "", name = "", date = "") {
  document.getElementById("list-id").value = id;
  document.getElementById("list-name").value = name;
  document.getElementById("list-date").value = date;

  document.getElementById("list-modal-title").textContent = id
    ? "Editar Lista"
    : "Crear Nueva Lista";

  document.getElementById("list-modal").classList.remove("hidden");
}

function closeListModal(e) {
  if (e && e.target && e.target.id !== "list-modal") return;
  document.getElementById("list-modal").classList.add("hidden");
  document.getElementById("list-form").reset();
}

// ====== MODAL ÍTEMS ======
function openItemsModal(list) {
  activeListId = list.id;
  document.getElementById("items-modal-title").textContent = list.name;
  document.getElementById("items-modal").classList.remove("hidden");
  renderItems(list);
}

function openItemsModalById(id) {
  const list = shoppingLists.find((l) => l.id === id);
  if (list) openItemsModal(list);
}

function closeItemsModal(e) {
  if (e && e.target && e.target.id !== "items-modal") return;
  document.getElementById("items-modal").classList.add("hidden");
  activeListId = null;
  document.getElementById("item-form").reset();
}

// Exponer funciones para usar en HTML si hace falta
window.openListModal = openListModal;
window.closeListModal = closeListModal;
window.openItemsModal = openItemsModal;
window.closeItemsModal = closeItemsModal;
window.openItemsModalById = openItemsModalById;

// ====== RENDER LISTAS ======
function renderLists() {
  const container = document.getElementById("lists-container");
  container.innerHTML = "";

  if (!shoppingLists.length) {
    container.innerHTML =
      '<p class="text-center text-gray-500 pt-10">¡Aún no tienes listas!</p>';
    return;
  }

  shoppingLists.forEach((list) => {
    const items = list.items || [];
    const totalPending = items.reduce(
      (sum, item) => sum + (!item.isPurchased && !item.noStock ? (item.price || 0) : 0),
      0
    );

    const completedCount = items.filter((i) => i.isPurchased).length;
    const totalItems = items.length;
    const progress = totalItems ? (completedCount / totalItems) * 100 : 0;

    const card = document.createElement("div");
    card.className =
      "list-item bg-gray-800 p-5 rounded-xl shadow-lg border-t-4 border-green-500 hover:shadow-2xl transition cursor-pointer";

    card.innerHTML = `
  <div class="flex justify-between items-start mb-3">
    <h3 class="text-xl font-bold text-white truncate">${list.name}</h3>
    <div class="flex space-x-2">
      <button data-action="edit" data-id="${list.id}" 
              class="text-gray-400 hover:text-sky-400">✎</button>
      <button data-action="delete" data-id="${list.id}" 
              class="text-gray-400 hover:text-red-400">🗑</button>
    </div>
  </div>

  <p class="text-sm text-gray-400 mb-4">Fecha: ${formatDate(list.date)}</p>

  <div class="text-sm text-gray-300 space-y-1">
    <p>Ítems: <b>${totalItems}</b></p>
    <p>Comprados: <b class="text-green-400">${completedCount}</b></p>
    <p>Pendiente: <b class="text-sky-400">${formatCurrency(totalPending)}</b></p>
  </div>

  <div class="mt-3">
    <div class="h-2 bg-gray-700 rounded">
      <div style="width:${progress}%;" class="h-2 bg-green-500 rounded"></div>
    </div>
    <p class="text-xs text-gray-500 mt-1">${Math.round(progress)}% completado</p>
  </div>

  <!-- ⭐ RESUMEN PENDIENTES SOLO PARA LISTAS "Pendientes —" -->
  ${list.name.startsWith("Pendientes —") && list.items.length > 0 ? `
    <div class="mt-3 text-sm text-yellow-400">
        <p class="font-semibold mb-1">Pendientes:</p>
        <ul class="list-disc ml-5">
            ${list.items.map(i => `<li>${i.product}</li>`).join("")}
        </ul>
    </div>
  ` : ""}

  <!-- BOTÓN DINÁMICO -->
<button data-action="comenzar" data-id="${list.id}"
        class="mt-4 w-full py-2 bg-sky-500 hover:bg-sky-600 text-white 
               font-semibold rounded-lg shadow transition">
    ${list.items.length === 0 ? "Comenzar" : "Ver lista"}
</button>

`;


    // Click en toda la card → abrir ítems
    card.addEventListener("click", () => openItemsModal(list));

    // Botón editar
    const btnEdit = card.querySelector('[data-action="edit"]');
    btnEdit.onclick = (e) => {
      e.stopPropagation();
      openListModal(
        list.id,
        list.name,
        list.date ? list.date.substring(0, 10) : ""
      );
    };

    // Botón borrar
    const btnDelete = card.querySelector('[data-action="delete"]');
    btnDelete.onclick = (e) => {
      e.stopPropagation();
      deleteList(list.id);
    };

    // Botón comenzar
    const btnComenzar = card.querySelector('[data-action="comenzar"]');
    btnComenzar.onclick = (e) => {
      e.stopPropagation();
      openItemsModal(list);
    };

    container.appendChild(card);
  });
}

function saveListFromForm(e) {
  e.preventDefault();

  const id = document.getElementById("list-id").value;
  const name = document.getElementById("list-name").value.trim();
  const date = document.getElementById("list-date").value || null;

  if (!name) return showMessage("La lista necesita un nombre", "error");

  if (id) {
    const idx = shoppingLists.findIndex((l) => l.id === id);
    if (idx !== -1) {
      shoppingLists[idx].name = name;
      shoppingLists[idx].date = date;
    }
    showMessage("Lista actualizada");
  } else {
    shoppingLists.unshift({
      id: crypto.randomUUID(),
      name,
      date,
      items: [],
      createdAt: new Date().toISOString(),
    });
    showMessage("Lista creada");
  }

  saveToStorage();
  renderLists();
  closeListModal();
}

function deleteList(id) {
  if (!confirm("¿Eliminar esta lista?")) return;
  shoppingLists = shoppingLists.filter((l) => l.id !== id);
  saveToStorage();
  renderLists();
}

// ====== ÍTEMS ======
function renderItems(list) {
  const container = document.getElementById("items-container");
  container.innerHTML = "";

  let totalPending = 0;

  list.items.forEach((item) => {
    if (!item.isPurchased && !item.noStock) totalPending += item.price || 0;

    const row = document.createElement("div");
    row.className =
      "flex items-center justify-between p-3 rounded-lg mb-2 bg-gray-700";

    if (item.isPurchased) row.classList.add("item-completed");
    if (item.noStock)
      row.classList.add("bg-red-800", "bg-opacity-40", "border", "border-red-500");

    row.innerHTML = `
      <div class="flex flex-col w-4/5">
        <div class="text-white font-medium">
          ${item.product}
          <span class="text-gray-300 text-sm">— ${item.quantity}</span>
        </div>

        <div class="flex items-center space-x-4 text-sm mt-1">
          <label class="flex items-center gap-1 cursor-pointer">
            <input type="checkbox" class="checkbox-comprado" ${
              item.isPurchased ? "checked" : ""
            }>
            <span class="text-green-400">Comprado</span>
          </label>

          <label class="flex items-center gap-1 cursor-pointer">
            <input type="checkbox" class="checkbox-sinstock" ${
              item.noStock ? "checked" : ""
            }>
            <span class="text-red-400">Sin stock</span>
          </label>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <span class="text-green-400 font-semibold">
          ${formatCurrency(item.price)}
        </span>
        <button class="text-gray-300 hover:text-red-400">✕</button>
      </div>
    `;

    // Eventos
    row.querySelector(".checkbox-comprado").onchange = () => {
      setItemState(list.id, item.id, "comprado");
    };

    row.querySelector(".checkbox-sinstock").onchange = () => {
      setItemState(list.id, item.id, "sinstock");
    };

    row.querySelector("button").onclick = () =>
      deleteItem(list.id, item.id);

    container.appendChild(row);
  });

  document.getElementById("list-total").textContent =
    formatCurrency(totalPending);
}

function addItemFromForm(e) {
  e.preventDefault();

  if (!activeListId) return;

  const product = document.getElementById("item-product").value.trim();
  const qtyNum = document.getElementById("item-qty-number").value;
  const qtyUnit = document.getElementById("item-qty-unit").value;
  const qtyCustom = document.getElementById("item-qty-custom").value;

  let finalQuantity =
    qtyUnit === "otro" ? qtyCustom : `${qtyNum || 1} ${qtyUnit}`;

  let price = Number(document.getElementById("item-price").value || 0);

  if (!product) return showMessage("Escribí un producto", "error");

  const list = shoppingLists.find((l) => l.id === activeListId);
  if (!list) return;

  list.items.push({
    id: crypto.randomUUID(),
    product,
    quantity: finalQuantity,
    qty_number: qtyNum,
    qty_unit: qtyUnit,
    qty_custom: qtyCustom,
    price,
    isPurchased: false,
    noStock: false,
  });

  saveToStorage();
  renderItems(list);

  document.getElementById("item-form").reset();
  document.getElementById("item-qty-custom").classList.add("hidden");
}

function deleteItem(listId, itemId) {
  const list = shoppingLists.find((l) => l.id === listId);
  if (!list) return;

  list.items = list.items.filter((i) => i.id !== itemId);

  saveToStorage();
  renderItems(list);
}

function setItemState(listId, itemId, action) {
  const list = shoppingLists.find((l) => l.id === listId);
  if (!list) return;

  const item = list.items.find((i) => i.id === itemId);
  if (!item) return;

  if (action === "comprado") {
    item.isPurchased = true;
    item.noStock = false;
  }
  if (action === "sinstock") {
    item.noStock = true;
    item.isPurchased = false;
  }

  saveToStorage();
  renderItems(list);
}

// ====== FINALIZAR COMPRA ======
function finalizarCompra() {
  if (!activeListId) return;

  const listIndex = shoppingLists.findIndex((l) => l.id === activeListId);
  if (listIndex === -1) return;

  const list = shoppingLists[listIndex];
  const pendientes = list.items.filter((i) => i.noStock);

  // Si NO hay pendientes → directo a historial
  if (pendientes.length === 0) {
    agregarCompraAlHistorial(list);

    // Eliminar lista de activas
    shoppingLists.splice(listIndex, 1);
    saveToStorage();
    renderLists();
    closeItemsModal();
    showMessage("Compra finalizada y enviada al historial ✔");
    return;
  }

  // Si hay pendientes → mostrar modal de pendientes
  document.getElementById("modal-pendientes").classList.remove("hidden");
}

// Crear lista de pendientes Y mover original al historial
function crearListaPendientes() {
  if (!activeListId) return;

  const listIndex = shoppingLists.findIndex((l) => l.id === activeListId);
  if (listIndex === -1) return;
  const list = shoppingLists[listIndex];

  const obs = document.getElementById("pendientes-observaciones").value.trim();

  const pendientes = list.items.filter((i) => i.noStock);

  if (!pendientes.length) {
    showMessage("No había pendientes", "error");
    return;
  }

  // 1) Guardar la lista COMPLETA en el historial
  agregarCompraAlHistorial(list);

  // 2) Crear nueva lista solo con pendientes
  const nuevaPendientes = {
    id: crypto.randomUUID(),
    name: "Pendientes — " + list.name,
    date: new Date().toISOString().substring(0, 10),
    items: pendientes.map((i) => ({ ...i, isPurchased: false, noStock: false })),
    observaciones: obs,
    createdAt: new Date().toISOString(),
  };

  // 3) Agregar nueva lista de pendientes
  shoppingLists.unshift(nuevaPendientes);

  // 4) Eliminar la lista original de las activas
  shoppingLists = shoppingLists.filter((l) => l.id !== list.id);

  saveToStorage();
  renderLists();

  closeModalPendientes();
  closeItemsModal();
  showMessage("Pendientes guardados en nueva lista y compra en historial ✔");
}

// Descartar pendientes pero igual mover al historial
function descartarPendientes() {
  if (!activeListId) return;

  const listIndex = shoppingLists.findIndex((l) => l.id === activeListId);
  if (listIndex === -1) return;
  const list = shoppingLists[listIndex];

  // Guardar la lista en el historial (incluye los sin stock marcados)
  agregarCompraAlHistorial(list);

  // Eliminar de activas
  shoppingLists.splice(listIndex, 1);
  saveToStorage();
  renderLists();

  closeModalPendientes();
  closeItemsModal();

  showMessage("Compra finalizada y guardada en el historial ✔");
}

// ====== MODAL PENDIENTES ======
function closeModalPendientes(e) {
  if (e && e.target && e.target.id !== "modal-pendientes") return;
  document.getElementById("modal-pendientes").classList.add("hidden");
}

// ====== HISTORIAL ======
function renderHistory() {
  const container = document.getElementById("historial-contenedor");
  if (!container) return;

  container.innerHTML = "";

  if (!purchaseHistory.length) {
    container.innerHTML =
      '<p class="text-gray-400 text-center">Todavía no tienes compras en el historial.</p>';
    return;
  }

  purchaseHistory.forEach((record) => {
    const progress = record.itemsCount
      ? (record.purchasedCount / record.itemsCount) * 100
      : 0;

    const card = document.createElement("div");
    card.className = "bg-gray-700 rounded-xl p-4 shadow flex flex-col gap-2";

    card.innerHTML = `
      <div class="flex justify-between items-start gap-3">
        <div>
          <h3 class="text-lg font-semibold text-white">${record.name}</h3>
          <p class="text-xs text-gray-400">Fecha: ${formatDate(record.date)}</p>
        </div>
        <button data-id="${record.id}" class="text-gray-400 hover:text-red-400 text-sm">
          Eliminar
        </button>
      </div>

      <div class="text-sm text-gray-300 flex justify-between">
        <span>Ítems: <b>${record.itemsCount}</b></span>
        <span>Comprados: <b class="text-green-400">${record.purchasedCount}</b></span>
        <span>Total: <b class="text-sky-400">${formatCurrency(record.total)}</b></span>
      </div>

      <div>
        <div class="h-2 bg-gray-600 rounded">
          <div class="h-2 bg-green-500 rounded" style="width:${progress}%;"></div>
        </div>
        <p class="text-xs text-gray-400 mt-1">${Math.round(progress)}% de la lista completada</p>
      </div>

      <button class="mt-2 text-xs text-sky-300 hover:text-sky-200 text-left underline" data-action="detalle">
        Ver detalle
      </button>
    `;

    // Eliminar una compra del historial
    const btnDelete = card.querySelector("button[data-id]");
    btnDelete.onclick = () => deleteHistoryItem(record.id);

    // Ver detalle
    const btnDetalle = card.querySelector('button[data-action="detalle"]');
    btnDetalle.onclick = () => {
      const detalle = record.items
        .map((i) => {
          const estado = i.isPurchased
            ? "✔ Comprado"
            : i.noStock
            ? "✖ Sin stock"
            : "Pendiente";
          return `• ${i.product} — ${i.quantity} — ${formatCurrency(
            i.price || 0
          )} (${estado})`;
        })
        .join("\n");
      alert(
        `Lista: ${record.name}\nFecha: ${formatDate(
          record.date
        )}\nTotal: ${formatCurrency(record.total)}\n\n${detalle}`
      );
    };

    container.appendChild(card);
  });
}

function deleteHistoryItem(id) {
  if (!confirm("¿Eliminar esta compra del historial?")) return;
  purchaseHistory = purchaseHistory.filter((r) => r.id !== id);
  saveHistory();
  renderHistory();
  showMessage("Compra eliminada del historial");
}

function clearHistory() {
  if (!purchaseHistory.length) {
    showMessage("No hay historial para borrar");
    return;
  }
  if (!confirm("¿Eliminar TODO el historial?")) return;
  purchaseHistory = [];
  saveHistory();
  renderHistory();
  showMessage("Historial borrado");
}

function openHistoryModal() {
  renderHistory();
  document.getElementById("modal-historial").classList.remove("hidden");
}

function closeHistoryModal(e) {
  if (e && e.target && e.target.id !== "modal-historial") return;
  document.getElementById("modal-historial").classList.add("hidden");
}

// ====== INICIO ======
document.addEventListener("DOMContentLoaded", () => {
  // Cargar datos
  loadFromStorage();
  loadHistory();
  renderLists();

  // Crear lista
  document
    .getElementById("btn-open-new-list-modal")
    ?.addEventListener("click", () => openListModal());

  // Guardar lista
  document
    .getElementById("list-form")
    ?.addEventListener("submit", saveListFromForm);

  // Formularios de ítems
  document
    .getElementById("item-form")
    ?.addEventListener("submit", addItemFromForm);

  document
    .getElementById("item-qty-unit")
    ?.addEventListener("change", () => {
      const sel = document.getElementById("item-qty-unit");
      const custom = document.getElementById("item-qty-custom");
      if (sel.value === "otro") custom.classList.remove("hidden");
      else {
        custom.classList.add("hidden");
        custom.value = "";
      }
    });

  // Botón guardar compra (solo guarda y cierra)
  document
    .getElementById("btn-guardar-compra")
    ?.addEventListener("click", () => {
      saveToStorage();
      showMessage("Compra guardada ✔");
      closeItemsModal();
      renderLists();
    });

  // Botón finalizar compra
  document
    .getElementById("btn-finalizar-compra")
    ?.addEventListener("click", finalizarCompra);

  // Modal pendientes
  document
    .getElementById("btn-crear-lista-pendientes")
    ?.addEventListener("click", crearListaPendientes);

  document
    .getElementById("btn-descartar-pendientes")
    ?.addEventListener("click", descartarPendientes);

  // Botón Historial
  document
    .getElementById("btn-open-history")
    ?.addEventListener("click", openHistoryModal);

  // Botón borrar todo historial
  document
    .getElementById("btn-clear-history")
    ?.addEventListener("click", clearHistory);

  console.log("Súper Lista iniciada con historial ✓");
});
