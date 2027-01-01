const products = [
  { id: "air-force-1", name: "Air Force 1 '07", category: "Lifestyle", group: "lifestyle", color: "Fehér / fehér", price: 42990, image: "assets/air-force.svg", badge: "Ikon", sizes: [38, 39, 40, 41, 42, 43, 44, 45] },
  { id: "pegasus-41", name: "Pegasus 41", category: "Futás", group: "running", color: "Fekete / antracit", price: 62990, image: "assets/pegasus.svg", badge: "Futócipő", sizes: [39, 40, 41, 42, 43, 44, 45, 46] },
  { id: "dunk-low-retro", name: "Dunk Low Retro", category: "Lifestyle", group: "lifestyle", color: "Fehér / olívazöld", price: 44990, image: "assets/dunk-low.svg", badge: "Klasszikus", sizes: [38, 39, 40, 41, 42, 43, 44, 45] },
  { id: "vomero-18", name: "Vomero 18", category: "Futás", group: "running", color: "Rózsaszín / krém", price: 67990, image: "assets/vomero.svg", badge: "Párnázott", sizes: [38, 39, 40, 41, 42, 43, 44, 45] },
  { id: "air-max-dn8", name: "Air Max Dn8", category: "Lifestyle", group: "lifestyle", color: "Fehér / szürke", price: 72990, image: "assets/air-force.svg", badge: "Újdonság", sizes: [39, 40, 41, 42, 43, 44, 45] },
  { id: "gt-cut-academy", name: "G.T. Cut Academy", category: "Kosárlabda", group: "basketball", color: "Fekete / fehér", price: 38990, image: "assets/pegasus.svg", badge: "Pályára", sizes: [39, 40, 41, 42, 43, 44, 45, 46] },
  { id: "p-6000", name: "P-6000", category: "Lifestyle", group: "lifestyle", color: "Fehér / ezüst", price: 47990, image: "assets/dunk-low.svg", badge: "Retro futás", sizes: [38, 39, 40, 41, 42, 43, 44, 45] },
  { id: "structure-25", name: "Structure 25", category: "Futás", group: "running", color: "Krém / terrakotta", price: 54990, image: "assets/vomero.svg", badge: "Stabil futás", sizes: [39, 40, 41, 42, 43, 44, 45, 46] }
];

if (typeof module !== "undefined" && module.exports) module.exports = products;
else globalThis.SHOP_PRODUCTS = products;
