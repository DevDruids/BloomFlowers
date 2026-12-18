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
// SCROLL ANIMATIONS
// =========================

const animatedElements = document.querySelectorAll(
    ".section-heading, .product-card, .about-image, .about-text, .benefit, .contacts-content"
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

const modalClose = modal.querySelector(".modal-close");
const modalOverlay = modal.querySelector(".modal-overlay");
const modalOrder = modal.querySelector(".modal-order");

let previousFocus = null;

// Всі елементи, на які можна перейти через Tab
const focusableSelector = `
    a[href],
    button:not([disabled]),
    input:not([disabled]),
    select:not([disabled]),
    textarea:not([disabled]),
    [tabindex]:not([tabindex="-1"])
`;

function openModal(name, price) {
    previousFocus = document.activeElement;

    modalTitle.textContent = name;
    modalPrice.textContent = price;

    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");

    document.body.classList.add("modal-open");

    // Забороняємо взаємодію з основною сторінкою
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

// Відкриття модального вікна
document.querySelectorAll(".product-card").forEach((card) => {
    const button = card.querySelector(".product-btn");
    const name = card.querySelector("h3").textContent.trim();
    const price = card.querySelector(".price").textContent.trim();

    button.addEventListener("click", (event) => {
        event.preventDefault();
        openModal(name, price);
    });
});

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

// Демонстраційне замовлення
modalOrder.addEventListener("click", (event) => {
    event.preventDefault();

    alert("Це демонстраційний сайт. Замовлення поки недоступні.");
});
