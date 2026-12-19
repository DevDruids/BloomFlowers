import { fetchProducts } from "./products.js";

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

    document.body.classList.add("modal-open");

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

checkoutForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!checkoutForm.reportValidity()) return;
    if (getCartCount() === 0) return;

    const formData = new FormData(checkoutForm);

    const order = {
        customer: {
            name: formData.get("name"),
            phone: formData.get("phone"),
            address: formData.get("address"),
            date: formData.get("date"),
            time: formData.get("time"),
            comment: formData.get("comment")
        },
        products: getCart(),
        total: getCartTotal()
    };

    // Поки не надсилаємо персональні дані
    alert(
        "Демонстраційний режим. Замовлення сформовано, але не надіслано продавцю."
    );
});


