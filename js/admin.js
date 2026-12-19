import { supabase } from "./supbase.js";

const loginForm = document.querySelector("#loginForm");
const loginSection = document.querySelector("#loginSection");
const dashboardSection = document.querySelector("#dashboardSection");
const loginError = document.querySelector("#loginError");
const loginButton = document.querySelector("#loginButton");
const logoutButton = document.querySelector("#logoutButton");

function showDashboard() {
  loginSection.hidden = true;
  dashboardSection.hidden = false;

  loadProducts();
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

// =========================
// PRODUCTS MANAGEMENT
// =========================

const adminProducts = document.querySelector("#adminProducts");
const productsMessage = document.querySelector("#productsMessage");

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

// Вхід адміністратора
loginForm.addEventListener("submit", async (event) => {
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
      loginError.textContent = "У вас немає прав адміністратора.";
      return;
    }

    showDashboard();

  } catch (error) {
    loginError.textContent = "Помилка входу. Перевірте дані або налаштування доступу.";
    console.error(error);
  } finally {
    loginButton.disabled = false;
  }
});

// Вихід
logoutButton.addEventListener("click", async () => {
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

// Перевірка сесії після оновлення сторінки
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

// =========================
// PRODUCT EDITOR
// =========================

const productEditor = document.querySelector("#productEditor");
const addProductButton = document.querySelector("#addProductButton");

let editorMode = "edit";
const editProductForm = document.querySelector("#editProductForm");

const editProductId = document.querySelector("#editProductId");
const editProductName = document.querySelector("#editProductName");
const editProductPrice = document.querySelector("#editProductPrice");
const editProductDescription = document.querySelector("#editProductDescription");
const editProductImage = document.querySelector("#editProductImage");
const editProductAvailable = document.querySelector("#editProductAvailable");

const editProductMessage = document.querySelector("#editProductMessage");
const saveProductButton = document.querySelector("#saveProductButton");
const cancelEditButton = document.querySelector("#cancelEditButton");

function openProductEditor(product) {
  editorMode = "edit";

  productEditor.querySelector("h3").textContent = "Редагування букета";
  editProductId.value = product.id;
  editProductName.value = product.name;
  editProductPrice.value = product.price;
  editProductDescription.value = product.description || "";
  editProductImage.value = product.image || "";
  editProductAvailable.checked = product.available;

  editProductMessage.textContent = "";
  productEditor.hidden = false;

  productEditor.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

  editProductName.focus();
}

addProductButton.addEventListener("click", () => {
  editorMode = "create";

  editProductForm.reset();
  editProductId.value = "";

  editProductMessage.textContent = "";

  productEditor.hidden = false;

  productEditor.querySelector("h3").textContent =
    "Додавання нового букета";

  editProductName.focus();
});

function closeProductEditor() {
  productEditor.hidden = true;
  editProductForm.reset();
}

cancelEditButton.addEventListener("click", closeProductEditor);

editProductForm.addEventListener("submit", async (event) => {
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
    editProductMessage.textContent = "Перевірте назву та ціну.";
    return;
  }

  saveProductButton.disabled = true;
  editProductMessage.textContent = "Збереження...";

  saveProductButton.disabled = true;
  editProductMessage.textContent = "Збереження...";

  try {
    const productData = {
      name,
      price,
      description: editProductDescription.value.trim(),
      image: editProductImage.value.trim(),
      available: editProductAvailable.checked
    };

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
    console.error(error);

    editProductMessage.textContent =
      "Не вдалося зберегти букет.";

  } finally {
    saveProductButton.disabled = false;
  }
});

initializeAdmin();