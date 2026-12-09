// Exact menu from files/full-menu.md (transcribed from the Salman full-menu
// photo, with brand renames: "Salman Special Pizza" -> "Othman Special Pizza",
// "Foodies Special Burger" -> "Mehman Special Burger").
// NOTE: full-menu.md lists 44 items. Earlier builds quoted 48, but only 44
// are in the source file — do NOT invent items to reach 48. If 4 more items
// exist, add them here from the real menu and re-seed.
// Prices in PKR. Pizzas: S/M/L/XL. Crown/Kebab/Stuff Cheese have no Small.
// Extra topping: S 100 / M 200 / L 300 / XL 400 (pizzas only).

export interface MenuSize {
  size: string;
  price: number;
}

export interface MenuItemSeed {
  name: string;
  category: string;
  sizes: MenuSize[];
  extraTopping?: Record<string, number>;
}

const PIZZA_TOPPING = { S: 100, M: 200, L: 300, XL: 400 };
const PIZZA_FULL: MenuSize[] = [
  { size: "S", price: 590 },
  { size: "M", price: 990 },
  { size: "L", price: 1690 },
  { size: "XL", price: 2090 },
];
const PIZZA_NO_SMALL: MenuSize[] = [
  { size: "M", price: 990 },
  { size: "L", price: 1690 },
  { size: "XL", price: 2090 },
];

const single = (price: number): MenuSize[] => [{ size: "Regular", price }];

export const MENU_ITEMS: MenuItemSeed[] = [
  // ---- Pizza (11) ----
  { name: "Othman Special Pizza", category: "Pizza", sizes: PIZZA_FULL, extraTopping: PIZZA_TOPPING },
  { name: "Crown Crust", category: "Pizza", sizes: PIZZA_NO_SMALL, extraTopping: PIZZA_TOPPING },
  { name: "Kebab Crust", category: "Pizza", sizes: PIZZA_NO_SMALL, extraTopping: PIZZA_TOPPING },
  { name: "Stuff Cheese", category: "Pizza", sizes: PIZZA_NO_SMALL, extraTopping: PIZZA_TOPPING },
  { name: "Calzone Pizza", category: "Pizza", sizes: PIZZA_FULL, extraTopping: PIZZA_TOPPING },
  { name: "Chicken Fajita", category: "Pizza", sizes: PIZZA_FULL, extraTopping: PIZZA_TOPPING },
  { name: "Creamy Peri Peri", category: "Pizza", sizes: PIZZA_FULL, extraTopping: PIZZA_TOPPING },
  { name: "BBQ Chicken", category: "Pizza", sizes: PIZZA_FULL, extraTopping: PIZZA_TOPPING },
  { name: "BBQ Tikka Pizza", category: "Pizza", sizes: PIZZA_FULL, extraTopping: PIZZA_TOPPING },
  { name: "Chicken Tikka Pizza", category: "Pizza", sizes: PIZZA_FULL, extraTopping: PIZZA_TOPPING },
  { name: "Smoked Chicken", category: "Pizza", sizes: PIZZA_FULL, extraTopping: PIZZA_TOPPING },
  // ---- Chicken Burgers (6) ----
  { name: "Mehman Special Burger", category: "Chicken Burgers", sizes: single(460) },
  { name: "Zinger Burger", category: "Chicken Burgers", sizes: single(360) },
  { name: "Zinger Cheese Burger", category: "Chicken Burgers", sizes: single(400) },
  { name: "Chicken Spicy Burger", category: "Chicken Burgers", sizes: single(310) },
  { name: "Chicken Grill Burger", category: "Chicken Burgers", sizes: single(310) },
  { name: "Chicken Patty Burger", category: "Chicken Burgers", sizes: single(240) },
  // ---- Beef Burgers (3) ----
  { name: "Butter Melt Smash Burger", category: "Beef Burgers", sizes: single(560) },
  { name: "Umami Smash Burger", category: "Beef Burgers", sizes: single(560) },
  { name: "Swiss Mushroom Smash Burger", category: "Beef Burgers", sizes: single(620) },
  // ---- Paratha Rolls (3) ----
  { name: "Chicken Paratha Roll", category: "Paratha Rolls", sizes: single(290) },
  { name: "Zinger Paratha Roll", category: "Paratha Rolls", sizes: single(330) },
  { name: "Zinger Cheese Paratha Roll", category: "Paratha Rolls", sizes: single(380) },
  // ---- Shami Burger (1) ----
  { name: "Shami Burger", category: "Shami Burger", sizes: single(190) },
  // ---- Starters (8) ----
  { name: "BBQ Wings (6 pcs)", category: "Starters", sizes: single(380) },
  { name: "Crispy Wings (6 pcs)", category: "Starters", sizes: single(340) },
  { name: "Hot Wings (6 pcs)", category: "Starters", sizes: single(380) },
  { name: "Crispy Nuggets (8 pcs)", category: "Starters", sizes: single(350) },
  { name: "Tender Wrap", category: "Starters", sizes: single(410) },
  { name: "Zinger Piece", category: "Starters", sizes: single(200) },
  { name: "Chicken Bucket (9 pcs)", category: "Starters", sizes: single(1590) },
  { name: "Chicken Cheese Roll", category: "Starters", sizes: single(220) },
  // ---- Sandwiches (4) ----
  { name: "Panini Grill Sandwich", category: "Sandwiches", sizes: single(410) },
  { name: "Chicken Grill Sandwich", category: "Sandwiches", sizes: single(250) },
  { name: "Special Grill Sandwich", category: "Sandwiches", sizes: single(350) },
  { name: "Club Sandwich", category: "Sandwiches", sizes: single(420) },
  // ---- Fries (3) ----
  { name: "French Fries", category: "Fries", sizes: single(200) },
  { name: "Mayo Fries", category: "Fries", sizes: single(380) },
  { name: "Pizza Fries", category: "Fries", sizes: single(430) },
  // ---- Chicken Lasagne (1) ----
  { name: "Chicken Lasagne", category: "Chicken Lasagne", sizes: single(690) },
  // ---- Drinks (4) ----
  { name: "Regular Drink (345ml)", category: "Drinks", sizes: single(80) },
  { name: "Regular Can", category: "Drinks", sizes: single(120) },
  { name: "1 Ltr Drink", category: "Drinks", sizes: single(170) },
  { name: "1.5 Ltr Drink", category: "Drinks", sizes: single(200) },
];

export const MENU_ITEM_COUNT = MENU_ITEMS.length; // 44
