let products = [];

export function setCartProducts(newProducts) {
  products = newProducts;

  cart = cart.filter(item =>
    products.some(product => product.id === item.id)
  );

  saveCart();
}

// =========================
// CART
// =========================

const CART_KEY = "bloom-flowers-cart";

let cart = loadCart();


// Завантаження кошика
function loadCart() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(CART_KEY)
    );

    if (!Array.isArray(saved)) return [];

    return saved.filter(item => {
      return (
        Number.isSafeInteger(item.id) &&
        item.id > 0 &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0
      );
    });
  } catch {
    return [];
  }
}


// Збереження кошика
function saveCart() {
  try {
    localStorage.setItem(
      CART_KEY,
      JSON.stringify(cart)
    );
  } catch {
    console.warn("Не вдалося зберегти кошик");
  }
}


// Додавання товару
export function addToCart(productId) {
  const product = products.find(
    product => product.id === productId
  );

  if (!product || !product.available) return;

  const cartItem = cart.find(
    item => item.id === productId
  );

  if (cartItem) {
    cartItem.quantity++;
  } else {
    cart.push({
      id: productId,
      quantity: 1
    });
  }

  saveCart();
}

// Видалення товару
export function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  saveCart();
}

// Зміна кількості
export function updateQuantity(productId, quantity) {
  if (!Number.isInteger(quantity)) return;

  if (quantity <= 0) {
    removeFromCart(productId);
    return;
  }

  const item = cart.find(item => item.id === productId);

  if (!item) return;

  item.quantity = quantity;
  saveCart();
}

// Отримання товарів
export function getCart() {
  return cart.map(item => {
    const product = products.find(
      product => product.id === item.id
    );

    return {
      ...product,
      quantity: item.quantity
    };
  });
}

// Кількість товарів
export function getCartCount() {
  return cart.reduce(
    (total, item) => total + item.quantity,
    0
  );
}

// Загальна сума
export function getCartTotal() {
  return getCart().reduce(
    (total, product) => total + product.price * product.quantity,
    0
  );
}

// Очищення кошика
export function clearCart() {
  cart = [];
  saveCart();
}