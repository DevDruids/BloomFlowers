import { supabase } from "./supbase.js";

// =========================
// AUTH
// =========================

const loginForm = document.querySelector("#loginForm");
const loginSection = document.querySelector("#loginSection");
const dashboardSection = document.querySelector("#dashboardSection");
const loginError = document.querySelector("#loginError");
const loginButton = document.querySelector("#loginButton");
const logoutButton = document.querySelector("#logoutButton");

// =========================
// PRODUCTS
// =========================

const adminProducts = document.querySelector("#adminProducts");
const productsMessage = document.querySelector("#productsMessage");

// =========================
// PRODUCT EDITOR
// =========================

const productEditor = document.querySelector("#productEditor");
const addProductButton = document.querySelector("#addProductButton");

const editProductForm = document.querySelector("#editProductForm");

const editProductId = document.querySelector("#editProductId");
const editProductName = document.querySelector("#editProductName");
const editProductPrice = document.querySelector("#editProductPrice");
const editProductDescription = document.querySelector("#editProductDescription");
const productImageFile = document.querySelector("#productImageFile");
const selectedFileName =
  document.querySelector("#selectedFileName");

productImageFile.addEventListener("change", () => {
  const file = productImageFile.files[0];

  selectedFileName.textContent = file
    ? file.name
    : "Файл не вибрано";
});
const editProductAvailable = document.querySelector("#editProductAvailable");

const editProductMessage = document.querySelector("#editProductMessage");
const saveProductButton = document.querySelector("#saveProductButton");
const cancelEditButton = document.querySelector("#cancelEditButton");

let editorMode = "edit";

const ordersFilter = document.querySelector("#ordersFilter");

function showDashboard() {
  loginSection.hidden = true;
  dashboardSection.hidden = false;

  switchAdminTab("products");
  loadProducts();

  subscribeToOrders();
}

function showLogin() {
  dashboardSection.hidden = true;
  loginSection.hidden = false;
}

async function checkAdmin() {
  const { data, error } = await supabase.rpc("is_admin");

  if (error) throw error;

  return data === true;
}

async function loadProducts() {
  productsMessage.textContent = "Завантаження букетів...";
  adminProducts.replaceChildren();

  const { data, error } = await supabase
    .from("products")
    .select("id, name, description, price, image, available")
    .order("id", { ascending: true });

  if (error) {
    console.error(error);

    productsMessage.textContent =
      "Не вдалося завантажити букети.";

    return;
  }

  productsMessage.textContent = "";

  data.forEach(product => {
    const card = document.createElement("article");
    card.className = "admin-product";

    const image = document.createElement("img");
    image.src = product.image || "";
    image.alt = product.name;

    const title = document.createElement("h4");
    title.textContent = product.name;

    const price = document.createElement("p");
    price.className = "price";

    price.textContent =
      `${Number(product.price).toLocaleString("uk-UA")} грн`;

    const availability = document.createElement("p");
    availability.className = "availability";

    availability.textContent = product.available
      ? "✅ У наявності"
      : "❌ Немає в наявності";

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.className = "edit-product-btn";
    editButton.textContent = "Редагувати";

    editButton.addEventListener("click", () => {
      openProductEditor(product);
    });

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-product-btn";
    deleteButton.textContent = "Видалити";

    deleteButton.addEventListener("click", () => {
      deleteProduct(product.id, product.name);
    });

    card.append(
      image,
      title,
      price,
      availability,
      editButton,
      deleteButton
    );

    adminProducts.appendChild(card);
  });
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  const email = document.querySelector("#adminEmail").value.trim();
  const password = document.querySelector("#adminPassword").value;

  loginError.textContent = "";
  loginButton.disabled = true;

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    const isAdmin = await checkAdmin();

    if (!isAdmin) {
      await supabase.auth.signOut();

      loginError.textContent =
        "У вас немає прав адміністратора.";

      return;
    }

    showDashboard();

  } catch (error) {
    console.error(error);

    loginError.textContent =
      "Помилка входу. Перевірте дані.";

  } finally {
    loginButton.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  if (ordersChannel) {
    await supabase.removeChannel(ordersChannel);
    ordersChannel = null;
  }

  await supabase.auth.signOut();
  showLogin();
});

async function deleteProduct(id, name) {
  const confirmed = confirm(
    `Видалити букет "${name}"?`
  );

  if (!confirmed) return;

  try {
    const { data, error } = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) throw error;

    if (!data || data.length !== 1) {
      throw new Error("Товар не видалено.");
    }

    await loadProducts();

  } catch (error) {
    console.error(error);

    productsMessage.textContent =
      "Помилка видалення букета.";
  }
}

function openProductEditor(product) {
  editorMode = "edit";

  productEditor.querySelector("h3").textContent =
    "Редагування букета";

  editProductForm.reset();

  editProductId.value = product.id;
  editProductName.value = product.name;
  editProductPrice.value = product.price;
  editProductDescription.value = product.description || "";
  editProductForm.dataset.currentImage = product.image || "";
  editProductAvailable.checked = product.available;

  editProductMessage.textContent = "";
  productEditor.hidden = false;
  document.body.style.overflow = "hidden";

  productEditor.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

  editProductName.focus();
}

addProductButton.addEventListener("click", () => {
  editorMode = "create";

  editProductForm.reset();
  delete editProductForm.dataset.currentImage;
  editProductId.value = "";

  editProductMessage.textContent = "";
  productEditor.hidden = false;
  document.body.style.overflow = "hidden";

  productEditor.querySelector("h3").textContent =
    "Додавання нового букета";

  editProductName.focus();

});

function closeProductEditor() {
  selectedFileName.textContent = "Файл не вибрано";
  productEditor.hidden = true;
  editProductForm.reset();

  document.body.style.overflow = "";
  delete editProductForm.dataset.currentImage;
}

cancelEditButton.addEventListener("click", closeProductEditor);

async function uploadProductImage(file) {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Дозволені лише JPG, PNG або WebP.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Максимальний розмір фото — 5 МБ.");
  }

  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  }[file.type];

  const fileName = `${crypto.randomUUID()}.${extension}`;

  const { data, error } = await supabase.storage
    .from("product-images")
    .upload(fileName, file, {
      contentType: file.type,
      upsert: false
    });

  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from("product-images")
    .getPublicUrl(data.path);

  return urlData.publicUrl;
}

editProductForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!editProductForm.reportValidity()) return;

  const id = Number(editProductId.value);
  const name = editProductName.value.trim();
  const price = Number(editProductPrice.value);

  if (
    (editorMode === "edit" &&
      (!Number.isSafeInteger(id) || id <= 0)) ||
    !name ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    editProductMessage.textContent =
      "Перевірте назву та ціну.";

    return;
  }

  saveProductButton.disabled = true;
  editProductMessage.textContent = "Збереження...";

  try {
    let imageUrl =
      editorMode === "edit"
        ? editProductForm.dataset.currentImage || ""
        : "";

    const selectedFile = productImageFile.files[0];

    if (selectedFile) {
      editProductMessage.textContent =
        "Завантаження фотографії...";

      imageUrl = await uploadProductImage(selectedFile);
    }

    // PRODUCT DATA

    const productData = {
      name,
      price,
      description: editProductDescription.value.trim(),
      image: imageUrl,
      available: editProductAvailable.checked
    };

    // CREATE OR UPDATE

    let query;

    if (editorMode === "create") {
      query = supabase
        .from("products")
        .insert(productData);
    } else {
      query = supabase
        .from("products")
        .update(productData)
        .eq("id", id);
    }

    const { data, error } = await query.select("id");

    if (error) throw error;

    if (!data || data.length !== 1) {
      throw new Error("Товар не збережено.");
    }

    closeProductEditor();
    await loadProducts();

  } catch (error) {
    console.error("Помилка Supabase:", error);

    editProductMessage.textContent =
      `Помилка: ${error.message || "Невідома помилка"}`;

  } finally {
    saveProductButton.disabled = false;
  }
});

const adminOrders = document.querySelector("#adminOrders");
const ordersMessage = document.querySelector("#ordersMessage");
const refreshOrdersButton = document.querySelector("#refreshOrdersButton");

const ORDER_STATUSES = {
  new: "Нове",
  processing: "У роботі",
  completed: "Виконано",
  cancelled: "Скасовано"
};

let ordersChannel = null;

function subscribeToOrders() {
  if (ordersChannel) return;

  ordersChannel = supabase
    .channel("admin-orders")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "orders"
      },
      (payload) => {
        console.log("Зміна замовлення:", payload);

        if (!ordersPanel.hidden) {
          loadOrders();
        }
      }
    )
    .subscribe((status) => {
      console.log("Realtime:", status);
    });
}

async function loadOrders() {
  ordersMessage.textContent = "Завантаження замовлень...";
  adminOrders.replaceChildren();

  try {
    const { data, error } = await supabase
      .from("orders")
      .select(`
        id,
        customer_name,
        customer_phone,
        delivery_address,
        delivery_date,
        delivery_time,
        comment,
        total,
        status,
        order_items (
          product_name,
          quantity,
          price
        )
      `)
      .order("id", { ascending: false });

    if (error) throw error;

    ordersMessage.textContent = "";

    if (!data.length) {
      ordersMessage.textContent = "Замовлень поки немає.";
      return;
    }

    data.forEach(order => {
      const card = document.createElement("article");
      card.className = "admin-order";
      card.dataset.status = order.status;

      const header = document.createElement("div");
      header.className = "order-card-header";

      const title = document.createElement("h4");
      title.textContent = `Замовлення №${order.id}`;

      const statusBadge = document.createElement("span");
      statusBadge.className = `order-badge status-${order.status}`;
      statusBadge.textContent =
        ORDER_STATUSES[order.status] || order.status;

      header.append(title, statusBadge);

      const summary = document.createElement("div");
      summary.className = "order-summary";

      const customer = document.createElement("p");
      customer.textContent = `👤 ${order.customer_name}`;

      const delivery = document.createElement("p");
      delivery.textContent =
        `📅 ${order.delivery_date} · ${order.delivery_time.slice(0, 5)}`;

      const total = document.createElement("p");
      total.className = "order-total";
      total.textContent =
        `${Number(order.total).toLocaleString("uk-UA")} грн`;

      summary.append(customer, delivery, total);

      const detailsButton = document.createElement("button");
      detailsButton.type = "button";
      detailsButton.className = "order-details-btn";
      detailsButton.textContent = "Детальніше";

      const details = document.createElement("div");
      details.className = "order-details";
      details.hidden = true;

      const phone = document.createElement("p");
      phone.textContent = `Телефон: ${order.customer_phone}`;

      const address = document.createElement("p");
      address.textContent = `Адреса: ${order.delivery_address}`;

      const comment = document.createElement("p");
      comment.textContent =
        `Коментар: ${order.comment || "Немає"}`;

      const itemsTitle = document.createElement("h5");
      itemsTitle.textContent = "Букети:";

      const itemsList = document.createElement("ul");

      order.order_items.forEach(item => {
        const li = document.createElement("li");

        li.textContent =
          `${item.product_name} × ${item.quantity} — ` +
          `${Number(item.price * item.quantity).toLocaleString("uk-UA")} грн`;

        itemsList.appendChild(li);
      });

      const statusLabel = document.createElement("label");
      statusLabel.textContent = "Статус замовлення";

      const statusSelect = document.createElement("select");
      statusSelect.className = "order-status";

      Object.entries(ORDER_STATUSES).forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        statusSelect.appendChild(option);
      });

      statusSelect.value = order.status;

      statusSelect.addEventListener("change", async () => {
        const newStatus = statusSelect.value;

        statusSelect.disabled = true;

        try {
          const { data, error } = await supabase
            .from("orders")
            .update({ status: newStatus })
            .eq("id", order.id)
            .select("id");

          if (error) throw error;

          if (!data || data.length !== 1) {
            throw new Error("Статус не оновлено.");
          }

          order.status = newStatus;
          card.dataset.status = newStatus;
          filterOrders();

          statusBadge.className =
            `order-badge status-${newStatus}`;

          statusBadge.textContent =
            ORDER_STATUSES[newStatus];

          ordersMessage.textContent = "";

        } catch (error) {
          console.error(error);

          statusSelect.value = order.status;

          ordersMessage.textContent =
            "Не вдалося оновити статус замовлення.";

        } finally {
          statusSelect.disabled = false;
        }
      });

      details.append(
        phone,
        address,
        comment,
        itemsTitle,
        itemsList,
        statusLabel,
        statusSelect
      );

      detailsButton.addEventListener("click", () => {
        details.hidden = !details.hidden;

        detailsButton.textContent = details.hidden
          ? "Детальніше"
          : "Згорнути";
      });

      card.append(header, summary, detailsButton, details);
      adminOrders.appendChild(card);
    });

    filterOrders();

  } catch (error) {
    console.error(error);

    ordersMessage.textContent =
      "Не вдалося завантажити замовлення.";
  }
}

function filterOrders() {
  const activeButton = ordersFilter.querySelector(".filter-btn.active");

  const selectedStatus = activeButton.dataset.status;

  const allOrders = document.querySelectorAll(".admin-order");

  allOrders.forEach(order => {
    order.hidden =
      selectedStatus !== "all" &&
      order.dataset.status !== selectedStatus;
  });
}

ordersFilter.addEventListener("click", event => {
  const button = event.target.closest(".filter-btn");

  if (!button) return;

  ordersFilter.querySelectorAll(".filter-btn").forEach(btn => {
    btn.classList.remove("active");
  });

  button.classList.add("active");

  filterOrders();
});

refreshOrdersButton.addEventListener("click", loadOrders);

async function initializeAdmin() {
  try {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      showLogin();
      return;
    }

    if (await checkAdmin()) {
      showDashboard();
    } else {
      await supabase.auth.signOut();
      showLogin();
    }

  } catch (error) {
    console.error(error);
    showLogin();
  }
}

const productsTab = document.querySelector("#productsTab");
const ordersTab = document.querySelector("#ordersTab");

const productsPanel = document.querySelector("#productsPanel");
const ordersPanel = document.querySelector("#ordersPanel");

function switchAdminTab(tab) {
  const showProducts = tab === "products";

  productsPanel.hidden = !showProducts;
  ordersPanel.hidden = showProducts;

  productsTab.classList.toggle("active", showProducts);
  ordersTab.classList.toggle("active", !showProducts);

  productsTab.setAttribute("aria-selected", String(showProducts));
  ordersTab.setAttribute("aria-selected", String(!showProducts));

  productsTab.tabIndex = showProducts ? 0 : -1;
  ordersTab.tabIndex = showProducts ? -1 : 0;

  if (!showProducts) {
    loadOrders();
  }
}

productsTab.addEventListener("click", () => {
  switchAdminTab("products");
});

ordersTab.addEventListener("click", () => {
  switchAdminTab("orders");
});

initializeAdmin();