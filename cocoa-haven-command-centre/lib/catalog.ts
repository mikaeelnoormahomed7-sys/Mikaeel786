export type SeedProduct = { id: string; category: string; name: string; description: string; priceCents: number | null; costCents: number | null; badge?: string | null; available: boolean; sortOrder: number };
export const COLLECTION_LOCATION = "Forest Grove Estate, Linbro Park, Sandton, 2090";
export const COLLECTION_LOCATIONS = [COLLECTION_LOCATION] as const;
export const CATEGORY_ORDER = ["Cinnamon Buns", "Mini Cakes & Bakes", "Dessert Cups & Cheesecakes", "Cookies & Pastries", "Celebration Cakes", "Extras"];

// A rough 40%-of-price placeholder cost, same spirit as the temporary catalogue
// prices this project's own hand-off notes flag for review — visible in the
// command centre as an editable per-product cost, and every margin figure
// built from it is labelled an estimate (see lib/accounting.ts).
function item(id: string, category: string, name: string, description: string, priceCents: number | null, sortOrder: number, badge?: string): SeedProduct {
  return { id, category, name, description, priceCents, costCents: priceCents === null ? null : Math.round(priceCents * 0.4), badge: badge ?? null, available: true, sortOrder };
}

export const SEED_PRODUCTS: SeedProduct[] = [
  item("bun-signature", "Cinnamon Buns", "Signature", "The Cocoa Haven original cinnamon bun.", 6000, 10, "Best seller"),
  item("bun-nutella", "Cinnamon Buns", "Nutella", "Cinnamon bun finished with Nutella.", 7000, 20),
  item("bun-lotus", "Cinnamon Buns", "Lotus", "Lotus Biscoff cinnamon bun.", 6500, 30),
  item("bun-caramel-pecan", "Cinnamon Buns", "Caramel Pecan", "Caramel and pecan cinnamon bun.", 7000, 40),
  item("bun-kinder", "Cinnamon Buns", "Kinder", "Kinder-inspired cinnamon bun.", 7000, 50),
  item("bun-cookies-cream", "Cinnamon Buns", "Cookies & Cream", "Cookies and cream cinnamon bun.", 6500, 60),
  item("bun-pistachio", "Cinnamon Buns", "Pistachio", "Pistachio cinnamon bun.", 7500, 70),
  item("bun-kunafa", "Cinnamon Buns", "Kunafa", "Kunafa-inspired cinnamon bun.", 8000, 80),
  item("mini-chocolate-loaf", "Mini Cakes & Bakes", "Mini Chocolate Loaf Cake", "Individual chocolate loaf cake.", 6500, 110, "Best seller"),
  item("mini-vanilla-loaf", "Mini Cakes & Bakes", "Mini Vanilla Loaf Cake", "Individual vanilla loaf cake.", 5500, 120),
  item("mini-carrot-loaf", "Mini Cakes & Bakes", "Mini Carrot Loaf Cake", "Individual carrot loaf cake.", 6500, 130),
  item("mini-date-loaf", "Mini Cakes & Bakes", "Mini Date Loaf Cake", "Individual date loaf cake.", 6000, 140),
  item("brownies", "Mini Cakes & Bakes", "Brownies", "The Cocoa Haven chocolate brownies.", 4500, 150, "Best seller"),
  item("carrot-cupcakes", "Mini Cakes & Bakes", "Carrot Cupcakes", "Carrot cupcakes with cream cheese icing and nuts.", 3500, 160),
  item("mini-cheesecake-cups", "Dessert Cups & Cheesecakes", "Mini Cheesecake Cups", "Individual cheesecake dessert cups.", 4500, 210),
  item("mini-chocolate-mousse", "Dessert Cups & Cheesecakes", "Mini Chocolate Mousse Cups", "Individual chocolate mousse cups.", 4500, 220),
  item("mini-tiramisu", "Dessert Cups & Cheesecakes", "Mini Tiramisu Cups", "Individual tiramisu dessert cups.", 5000, 230),
  item("peppermint-crisp", "Dessert Cups & Cheesecakes", "Peppermint Crisp Dessert Cups", "Individual peppermint crisp dessert cups.", 4500, 240),
  item("mini-san-sebastian", "Dessert Cups & Cheesecakes", "Mini San Sebastian Cheesecakes", "Individual burnt-style cheesecakes.", 6000, 250),
  item("choc-chip-cookies", "Cookies & Pastries", "Chocolate Chip Cookies", "The Cocoa Haven chocolate chip cookies.", 3000, 310),
  item("pastel-de-nata", "Cookies & Pastries", "Pastel de Nata", "Portuguese-style custard tarts.", 3000, 320),
  item("ganache-cake", "Celebration Cakes", "Chocolate Ganache Cake", "Custom 20–25 cm chocolate ganache cake.", 70000, 410),
  item("addon-more-nuts", "Extras", "More Nuts", "Add extra nuts to an eligible item.", 500, 510),
];
