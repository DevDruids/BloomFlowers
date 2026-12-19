// =========================
// BLOOM FLOWERS PRODUCTS
// =========================

export const products = [
  {
    id: 1,
    name: "Ніжність",
    price: 1200,
    image: "images/bouquet-1.webp",
    description: "Ніжний букет для особливих моментів.",
    available: true
  },

  {
    id: 2,
    name: "Романтика",
    price: 1650,
    image: "images/bouquet-2.webp",
    description: "Романтична композиція для близької людини.",
    available: true
  },

  {
    id: 3,
    name: "Весняний настрій",
    price: 950,
    image: "images/bouquet-3.webp",
    description: "Яскравий букет, що дарує весняний настрій.",
    available: true
  },

  {
    id: 4,
    name: "Ранкова ніжність",
    price: 1350,
    image: "images/bouquet-4.webp",
    description: "Ніжні рожеві гортензії та кремові троянди.",
    available: true
  },

  {
    id: 5,
    name: "Пристрасть",
    price: 1850,
    image: "images/bouquet-5.webp",
    description: "Розкішний букет червоних троянд із гіпсофілою.",
    available: false
  }
];

import { supabase } from "./supbase.js";

export async function fetchProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, description, price, image, available")
    .order("id", { ascending: true });

  if (error) {
    console.error("Помилка завантаження товарів:", error);
    throw error;
  }

  return data.map(product => ({
    ...product,
    price: Number(product.price)
  }));
}