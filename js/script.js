import { fetchProducts } from "./products.js";
import { supabase } from "./supbase.js";

import {
    addToCart,
    removeFromCart,
    updateQuantity,
    getCart,
    getCartCount,
    getCartTotal,
    clearCart,
    setCartProducts
} from "./cart.js";

let products = [];

const cartButton = document.querySelector("#cartButton");
const cartCount = document.querySelector("#cartCount");

function updateCartCounter() {
    cartCount.textContent = getCartCount();
}

updateCartCounter();

const burger = document.querySelector("#burger");
const nav = document.querySelector("#nav");

// Відкриття та закриття мобільного меню
function closeMenu() {
    nav.classList.remove("active");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Відкрити меню");
}

burger.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("active");

    burger.setAttribute("aria-expanded", String(isOpen));
    burger.setAttribute(
        "aria-label",
        isOpen ? "Закрити меню" : "Відкрити меню"
    );
});

// Закриття меню після вибору розділу
nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
});

// Закриття через Escape
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeMenu();
    }
});

// Закриття меню при натисканні поза ним
document.addEventListener("click", (event) => {
    if (
        nav.classList.contains("active") &&
        !nav.contains(event.target) &&
        !burger.contains(event.target)
    ) {
        closeMenu();
    }
});

// Закриття меню при переході на десктопну версію
window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
        closeMenu();
    }
});

// =========================
// DYNAMIC PRODUCTS
// =========================

const catalogGrid = document.querySelector("#catalogGrid");

const showMoreBtn = document.querySelector("#showMoreBtn");

const PRODUCTS_PER_PAGE = 3;

let visibleProducts = PRODUCTS_PER_PAGE;

function renderProducts() {
    catalogGrid.innerHTML = "";

    products.slice(0, visibleProducts).forEach((product) => {
        const card = document.createElement("article");

        card.className = "product-card";

        const image = document.createElement("img");
        image.src = product.image;
        image.alt = `Букет ${product.name}`;
        image.loading = "lazy";

        const title = document.createElement("h3");
        title.textContent = product.name;

        const price = document.createElement("p");
        price.className = "price";
        price.textContent =
            `${product.price.toLocaleString("uk-UA")} грн`;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "product-btn";
        button.dataset.productId = product.id;

        button.textContent = product.available
            ? "Замовити"
            : "Немає в наявності";

        button.disabled = !product.available;

        card.append(image, title, price, button);
        catalogGrid.appendChild(card);
    });

    showMoreBtn.hidden = visibleProducts >= products.length;
}

showMoreBtn.addEventListener("click", () => {
    visibleProducts += PRODUCTS_PER_PAGE;

    renderProducts();
});

async function initializeProducts() {
    try {
        products = await fetchProducts();

        setCartProducts(products);

        renderProducts();
        updateCartCounter();

    } catch (error) {
        console.error(error);

        catalogGrid.textContent =
            "Не вдалося завантажити букети.";
    }
}

initializeProducts();

// =========================
// SCROLL ANIMATIONS
// =========================

const animatedElements = document.querySelectorAll(
    ".section-heading, .about-image, .about-text, .benefit, .contacts-content"
);

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

if (!reducedMotion && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.1,
            rootMargin: "0px 0px -30px 0px"
        }
    );

    animatedElements.forEach((element) => {
        element.classList.add("reveal");
        observer.observe(element);
    });
}


// =========================
// ORDER MODAL
// =========================

const modal = document.querySelector("#orderModal");
const modalContent = modal.querySelector(".modal-content");

const modalTitle = document.querySelector("#modalTitle");
const modalPrice = document.querySelector(".modal-price");
const modalDescription = document.querySelector(".modal-description");

const modalClose = modal.querySelector(".modal-close");
const modalOverlay = modal.querySelector(".modal-overlay");
const modalOrder = modal.querySelector(".modal-order");

let previousFocus = null;
let selectedProductId = null;

// Всі елементи, на які можна перейти через Tab
const focusableSelector = `
    a[href],
    button:not([disabled]),
    input:not([disabled]),
    select:not([disabled]),
    textarea:not([disabled]),
    [tabindex]:not([tabindex="-1"])
`;

catalogGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".product-btn");

    if (!button || button.disabled) return;

    const productId = Number(button.dataset.productId);

    const product = products.find(
        product => product.id === productId
    );

    if (!product) return;

    event.preventDefault();

    openModal(
        product.name,
        `${product.price.toLocaleString("uk-UA")} грн`,
        product.description,
        product.id
    );
});

function openModal(name, price, description, productId) {
    previousFocus = document.activeElement;
    selectedProductId = productId;

    modalTitle.textContent = name;
    modalPrice.textContent = price;
    modalDescription.textContent = description;

    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");

    if (!cartPanel.classList.contains("active")) {
        document.body.classList.remove("modal-open");
    }

    document.querySelector("header").inert = true;
    document.querySelector("main").inert = true;
    document.querySelector("footer").inert = true;

    modalClose.focus();
}

function closeModal() {
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");

    document.body.classList.remove("modal-open");

    document.querySelector("header").inert = false;
    document.querySelector("main").inert = false;
    document.querySelector("footer").inert = false;

    // Повертаємо фокус на кнопку замовлення
    if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
    }
}


// Закриття
modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", closeModal);

// Керування клавіатурою
document.addEventListener("keydown", (event) => {
    if (!modal.classList.contains("active")) return;

    // Escape
    if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
    }

    // Tab
    if (event.key === "Tab") {
        const focusableElements = [
            ...modalContent.querySelectorAll(focusableSelector)
        ].filter(element => element.getClientRects().length > 0);

        if (focusableElements.length === 0) {
            event.preventDefault();
            modalContent.focus();
            return;
        }

        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        } else if (!modalContent.contains(document.activeElement)) {
            event.preventDefault();
            first.focus();
        }
    }
});

modalOrder.addEventListener("click", (event) => {
    event.preventDefault();

    if (selectedProductId === null) return;

    addToCart(selectedProductId);

    closeModal();
    refreshCart();

    selectedProductId = null;
});


// =========================
// CART PANEL
// =========================

const cartPanel = document.querySelector("#cartPanel");
const cartOverlay = document.querySelector("#cartOverlay");
const cartClose = document.querySelector("#cartClose");
const cartItems = document.querySelector("#cartItems");
const cartTotal = document.querySelector("#cartTotal");
const cartCheckout = document.querySelector("#cartCheckout");

let previousCartFocus = null;

function formatPrice(price) {
    return `${price.toLocaleString("uk-UA")} грн`;
}

function renderCart() {
    const items = getCart();

    cartItems.replaceChildren();

    if (items.length === 0) {
        const empty = document.createElement("p");

        empty.className = "cart-empty";
        empty.textContent = "Ваш кошик порожній";

        cartItems.appendChild(empty);
    }

    items.forEach(product => {
        const item = document.createElement("div");
        item.className = "cart-item";

        const image = document.createElement("img");
        image.src = product.image;
        image.alt = product.name;

        const info = document.createElement("div");
        info.className = "cart-item-info";

        const title = document.createElement("h3");
        title.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = formatPrice(
            product.price * product.quantity
        );

        const quantity = document.createElement("div");
        quantity.className = "cart-quantity";

        const minus = document.createElement("button");
        minus.type = "button";
        minus.textContent = "−";
        minus.setAttribute(
            "aria-label",
            `Зменшити кількість: ${product.name}`
        );

        const count = document.createElement("span");
        count.textContent = product.quantity;

        const plus = document.createElement("button");
        plus.type = "button";
        plus.textContent = "+";
        plus.setAttribute(
            "aria-label",
            `Збільшити кількість: ${product.name}`
        );

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "cart-remove";
        remove.textContent = "Видалити";

        minus.addEventListener("click", () => {
            updateQuantity(product.id, product.quantity - 1);
            refreshCart();
        });

        plus.addEventListener("click", () => {
            updateQuantity(product.id, product.quantity + 1);
            refreshCart();
        });

        remove.addEventListener("click", () => {
            removeFromCart(product.id);
            refreshCart();
        });

        quantity.append(minus, count, plus);
        info.append(title, price, quantity, remove);
        item.append(image, info);

        cartItems.appendChild(item);
    });

    cartTotal.textContent = formatPrice(getCartTotal());
    cartCheckout.disabled = items.length === 0;
}

function refreshCart() {
    renderCart();
    updateCartCounter();
}

function openCart() {
    checkoutView.hidden = true;
    cartItems.hidden = false;
    cartFooter.hidden = false;
    if (modal.classList.contains("active")) {
        closeModal();
    }

    previousCartFocus = document.activeElement;

    refreshCart();

    cartPanel.inert = false;
    cartPanel.setAttribute("aria-hidden", "false");

    cartPanel.classList.add("active");
    cartOverlay.classList.add("active");

    document.body.classList.add("modal-open");

    cartClose.focus();
}

function closeCart() {
    cartPanel.classList.remove("active");
    cartOverlay.classList.remove("active");

    cartPanel.inert = true;
    cartPanel.setAttribute("aria-hidden", "true");

    document.body.classList.remove("modal-open");

    if (previousCartFocus?.isConnected) {
        previousCartFocus.focus();
    }
}

cartButton.addEventListener("click", openCart);
cartClose.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

cartPanel.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;

    const focusable = [
        ...cartPanel.querySelectorAll(
            'button:not([disabled]), a[href]'
        )
    ].filter(element => element.getClientRects().length > 0);

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (
        !event.shiftKey &&
        document.activeElement === last
    ) {
        event.preventDefault();
        first.focus();
    }
});

document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        cartPanel.classList.contains("active")
    ) {
        closeCart();
    }
});

// =========================
// CHECKOUT FORM
// =========================

const checkoutView = document.querySelector("#checkoutView");
const checkoutBack = document.querySelector("#checkoutBack");
const checkoutForm = document.querySelector("#checkoutForm");
const cartFooter = document.querySelector(".cart-footer");

function showCheckout() {
    if (getCartCount() === 0) return;

    cartItems.hidden = true;
    cartFooter.hidden = true;

    checkoutView.hidden = false;
    checkoutView.scrollTop = 0;

    const firstInput = checkoutForm.querySelector("input");

    if (firstInput) {
        firstInput.focus();
    }
}

function showCartItems() {
    checkoutView.hidden = true;

    cartItems.hidden = false;
    cartFooter.hidden = false;

    refreshCart();
    cartCheckout.focus();
}

cartCheckout.addEventListener("click", showCheckout);

checkoutBack.addEventListener("click", showCartItems);

// =========================
// ORDER POPUP
// =========================

const orderPopup = document.querySelector("#orderPopup");
const orderPopupTitle = document.querySelector("#orderPopupTitle");
const orderPopupMessage = document.querySelector("#orderPopupMessage");
const orderPopupIcon = document.querySelector("#orderPopupIcon");
const orderPopupClose = document.querySelector("#orderPopupClose");
const orderPopupOverlay = document.querySelector(".order-popup-overlay");

let popupPreviousFocus = null;

function showOrderPopup(type, title, message) {
    popupPreviousFocus = document.activeElement;

    orderPopupIcon.innerHTML = type === "success"
        ? '<i class="bi bi-check2"></i>'
        : '<i class="bi bi-x-lg"></i>';
    orderPopupTitle.textContent = title;
    orderPopupMessage.textContent = message;

    orderPopup.hidden = false;
    document.body.classList.add("modal-open");

    orderPopupClose.focus();
}

function closeOrderPopup() {
    orderPopup.hidden = true;
    document.body.classList.remove("modal-open");

    if (popupPreviousFocus?.isConnected) {
        popupPreviousFocus.focus();
    }
}

orderPopupClose.addEventListener("click", closeOrderPopup);
orderPopupOverlay.addEventListener("click", closeOrderPopup);

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !orderPopup.hidden) {
        closeOrderPopup();
    }
});

const customerPhone = document.querySelector("#customerPhone");

customerPhone.addEventListener("input", () => {
    customerPhone.setCustomValidity("");
});

function formatPhone(value) {
    let digits = value.replace(/\D/g, "");

    if (digits.startsWith("380")) {
        digits = digits.slice(3);
    } else if (digits.startsWith("0")) {
        digits = digits.slice(1);
    }

    digits = digits.slice(0, 9);

    let result = "+380";

    if (digits.length > 0) {
        result += " (" + digits.slice(0, 2);
    }

    if (digits.length >= 2) {
        result += ")";
    }

    if (digits.length > 2) {
        result += " " + digits.slice(2, 5);
    }

    if (digits.length > 5) {
        result += "-" + digits.slice(5, 7);
    }

    if (digits.length > 7) {
        result += "-" + digits.slice(7, 9);
    }

    return result;
}

customerPhone.addEventListener("focus", () => {
    if (!customerPhone.value) {
        customerPhone.value = "+380";
    }
});

customerPhone.addEventListener("input", () => {
    customerPhone.value = formatPhone(customerPhone.value);
});

customerPhone.addEventListener("blur", () => {
    if (customerPhone.value === "+380") {
        customerPhone.value = "";
    }
});

checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!checkoutForm.reportValidity()) return;

    const phoneDigits = customerPhone.value.replace(/\D/g, "");

    if (!/^380\d{9}$/.test(phoneDigits)) {
        customerPhone.setCustomValidity(
            "Введіть повний номер телефону"
        );

        customerPhone.reportValidity();
        return;
    }

    customerPhone.setCustomValidity("");

    const cartProducts = getCart();

    if (cartProducts.length === 0) return;

    const submitButton = checkoutForm.querySelector(
        'button[type="submit"]'
    );

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Надсилання...";
    }

    try {
        const formData = new FormData(checkoutForm);

        const items = cartProducts.map(product => ({
            id: product.id,
            quantity: product.quantity
        }));

        const { data, error } = await supabase.rpc(
            "create_order",
            {
                p_customer_name: String(formData.get("name") || "").trim(),
                p_customer_phone: String(formData.get("phone") || "").trim(),
                p_delivery_address: String(formData.get("address") || "").trim(),
                p_delivery_date: formData.get("date"),
                p_delivery_time: formData.get("time"),
                p_comment: String(formData.get("comment") || "").trim(),
                p_items: items
            }
        );

        if (error) throw error;

        const orderId = data;

        clearCart();
        refreshCart();

        checkoutForm.reset();
        closeCart();

        showOrderPopup(
            "success",
            "Дякуємо за замовлення!",
            `Ваш номер замовлення: №${orderId}\n\n` +
            "Ми зв'яжемося з вами для підтвердження."
        );

    } catch (error) {
        console.error("Помилка оформлення замовлення:", error);

        showOrderPopup(
            "error",
            "Не вдалося оформити замовлення",
            "Перевірте дані та спробуйте ще раз."
        );

    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Підтвердити замовлення";
        }
    }
});


