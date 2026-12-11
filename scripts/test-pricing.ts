// Unit tests for order pricing rules (no DB needed):
// delivery fee Rs. 50 (delivery only), minimum order Rs. 550 (items total).
import { computeTotals, lineTotal, meetsMinimumOrder, DELIVERY_FEE, MIN_ORDER } from "../src/lib/pricing";
import { DEALS, getDeal } from "../src/lib/deals";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${pass ? "PASS" : "FAIL"} — ${name}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
  if (!pass) failures++;
}

// 1. Below minimum: 1x Zinger Burger 360, delivery
check("below-min itemsTotal", computeTotals([{ unitPrice: 360, quantity: 1 }], "delivery").itemsTotal, 360);
check("below-min meetsMinimumOrder", meetsMinimumOrder(360), false);
check("below-min grandTotal (360 + 50 fee)", computeTotals([{ unitPrice: 360, quantity: 1 }], "delivery").grandTotal, 410);

// 2. Above minimum: Zinger 360 + Chicken Patty 240 = 600, delivery
check("above-min grandTotal (600 + 50)", computeTotals([{ unitPrice: 360, quantity: 1 }, { unitPrice: 240, quantity: 1 }], "delivery").grandTotal, 650);
check("above-min meetsMinimumOrder", meetsMinimumOrder(600), true);

// 3. Exact boundary: 310 + 240 = 550
check("exact-550 meetsMinimumOrder", meetsMinimumOrder(550), true);
check("exact-550 grandTotal", computeTotals([{ unitPrice: 310, quantity: 1 }, { unitPrice: 240, quantity: 1 }], "delivery").grandTotal, 600);

// 4. Just under boundary: 549 fails
check("549 meetsMinimumOrder", meetsMinimumOrder(549), false);

// 5. Pickup: no delivery fee
check("pickup fee is 0", computeTotals([{ unitPrice: 990, quantity: 1 }], "pickup").deliveryFee, 0);
check("pickup grandTotal", computeTotals([{ unitPrice: 990, quantity: 1 }], "pickup").grandTotal, 990);

// 6. Pizza with extra topping: M 990 + topping M 200 = 1190 x 1
check("pizza + topping line", lineTotal({ unitPrice: 990, quantity: 1, extraTopping: true, toppingPrice: 200 }), 1190);
check("pizza + topping, qty 2", lineTotal({ unitPrice: 990, quantity: 2, extraTopping: true, toppingPrice: 200 }), 2380);

// 7. Topping flag off: topping price ignored
check("topping off ignored", lineTotal({ unitPrice: 990, quantity: 1, extraTopping: false, toppingPrice: 200 }), 990);

// 8. Constants
check("DELIVERY_FEE", DELIVERY_FEE, 50);
check("MIN_ORDER", MIN_ORDER, 550);

// 9. Deals: fixed bundle prices (server-side truth in deals.ts)
check("deal count", DEALS.length, 3);
check("Crown Crust Family Deal price", getDeal("crown-crust-family-deal")?.price, 1990);
check("Zinger Duo Deal price", getDeal("zinger-duo-deal")?.price, 790);
check("Smash Feast price", getDeal("smash-feast")?.price, 1390);
check("unknown dealId", getDeal("no-such-deal"), undefined);

// 10. Deal line totals: fixed price x quantity, no topping
check("1x Zinger Duo line", lineTotal({ unitPrice: getDeal("zinger-duo-deal")!.price, quantity: 1 }), 790);
check("2x Smash Feast line", lineTotal({ unitPrice: getDeal("smash-feast")!.price, quantity: 2 }), 2780);

// 11. Deal alone meets minimum (790 >= 550), delivery adds fee
check("deal-only meetsMinimumOrder", meetsMinimumOrder(790), true);
check("deal-only grandTotal (790 + 50)", computeTotals([{ unitPrice: 790, quantity: 1 }], "delivery").grandTotal, 840);

// 12. Mixed cart: Crown Crust Family Deal 1990 + Zinger Burger 360, delivery
check(
  "mixed cart grandTotal (1990 + 360 + 50)",
  computeTotals(
    [
      { unitPrice: getDeal("crown-crust-family-deal")!.price, quantity: 1 },
      { unitPrice: 360, quantity: 1 },
    ],
    "delivery"
  ).grandTotal,
  2400
);

if (failures > 0) {
  console.error(`${failures} pricing test(s) FAILED`);
  process.exit(1);
}
console.log("All pricing tests passed.");
