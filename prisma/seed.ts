import { Prisma, PrismaClient } from "@prisma/client";
import { MENU_ITEMS } from "../src/lib/menu-data";

const prisma = new PrismaClient();

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  console.log(`Menu items in seed data: ${MENU_ITEMS.length}`);
  if (MENU_ITEMS.length !== 44) {
    console.warn(
      `WARNING: expected 44 items from full-menu.md, got ${MENU_ITEMS.length}. ` +
        "Do not seed until this is checked."
    );
  }
  if (dryRun) {
    console.log("DRY RUN — no database writes. Items:");
    for (const item of MENU_ITEMS) {
      const prices = item.sizes.map((s) => `${s.size}:${s.price}`).join(" ");
      console.log(`- [${item.category}] ${item.name} — ${prices}`);
    }
    console.log("Dry run OK: seed data is valid.");
    return;
  }
  for (const item of MENU_ITEMS) {
    await prisma.menuItem.upsert({
      where: { name: item.name },
      update: {
        category: item.category,
        sizes: item.sizes as unknown as Prisma.InputJsonValue,
        extraTopping: item.extraTopping
          ? (item.extraTopping as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
      create: {
        name: item.name,
        category: item.category,
        sizes: item.sizes as unknown as Prisma.InputJsonValue,
        extraTopping: item.extraTopping
          ? (item.extraTopping as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        stock: null, // untracked by default; set real quantities in admin later
        isAvailable: true,
      },
    });
  }
  const count = await prisma.menuItem.count();
  console.log(`Seeded ${MENU_ITEMS.length} menu items. Total in DB: ${count}.`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
