const PRODUCTS = window.SHOP_PRODUCTS;
const MAX_QUANTITY = 10;
const money = new Intl.NumberFormat("hu-HU", { style: "currency", currency: "HUF", maximumFractionDigits: 0 });
const productGrid = document.getElementById("productGrid");
const cartPanel = document.getElementById("cartPanel");
const overlay = document.getElementById("overlay");
const toast = document.getElementById("toast");
const cart = loadCart();
const favorites = new Set(loadStringList("nike-demo-favorites"));
let activeCategory = "all";
let searchTerm = "";
let sortMode = "featured";
let favoritesOnly = false;
let toastTimer;

function readStoredJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn(`Could not read ${key} from local storage.`, error);
    return fallback;
  }
}

function loadStringList(key) {
  const value = readStoredJson(key, []);
  return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}

function loadCart() {
  const stored = readStoredJson("nike-demo-cart", []);
  if (!Array.isArray(stored)) return [];
  return stored.filter((item) =>
    item &&
    PRODUCTS.some((product) => product.id === item.id && product.sizes.includes(Number(item.size))) &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    item.quantity <= MAX_QUANTITY
  );
}

function saveState() {
  try {
    localStorage.setItem("nike-demo-cart", JSON.stringify(cart));
    localStorage.setItem("nike-demo-favorites", JSON.stringify([...favorites]));
    return true;
  } catch (error) {
    console.error("Could not save the demo shop state in this browser.", error);
    showToast("A böngésző nem engedte a kosár mentését; frissítés után elveszhet.");
    return false;
  }
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function useFallbackImage(image) {
  if (image.dataset.fallback && !image.dataset.fallbackUsed) {
    image.dataset.fallbackUsed = "true";
    image.src = image.dataset.fallback;
  }
}

document.addEventListener("error", (event) => {
  if (event.target instanceof HTMLImageElement) useFallbackImage(event.target);
}, true);
document.querySelectorAll("img[data-fallback]").forEach((image) => {
  if (image.complete && image.naturalWidth === 0) useFallbackImage(image);
});

function matchingProducts() {
  let results = PRODUCTS.filter((product) => {
    const matchesCategory = activeCategory === "all" || activeCategory === "sale" || product.group === activeCategory;
    const matchesSearch = `${product.name} ${product.category} ${product.color}`.toLocaleLowerCase("hu").includes(searchTerm);
    const matchesFavorite = !favoritesOnly || favorites.has(product.id);
    return matchesCategory && matchesSearch && matchesFavorite;
  });
  if (activeCategory === "sale") results = results.filter((product) => product.price < 50000);
  if (sortMode === "price-asc") results.sort((a, b) => a.price - b.price);
  if (sortMode === "price-desc") results.sort((a, b) => b.price - a.price);
  if (sortMode === "name") results.sort((a, b) => a.name.localeCompare(b.name, "hu"));
  return results;
}

function renderProducts() {
  const results = matchingProducts();
  productGrid.innerHTML = results.map((product) => `
    <article class="product-card" data-product-id="${product.id}">
      <div class="product-art">
        <img src="${product.image}" data-fallback="${product.fallback}" alt="${product.name} — illusztrációs mintafotó" loading="lazy" referrerpolicy="no-referrer" />
        <span class="product-label">${product.badge}</span>
        <button class="product-favorite" type="button" data-favorite="${product.id}" aria-label="${favorites.has(product.id) ? "Eltávolítás a kedvencekből" : "Hozzáadás a kedvencekhez"}" aria-pressed="${favorites.has(product.id)}">${favorites.has(product.id) ? "♥" : "♡"}</button>
      </div>
      <div class="product-details">
        <div class="product-title-row"><h3>${product.name}</h3><strong class="product-price">${money.format(product.price)}</strong></div>
        <p class="product-category">${product.category}</p>
        <p class="product-color">${product.color} · mintaszín</p>
        <div class="product-options">
          <select class="size-select" aria-label="${product.name} méret">
            <option value="">Méret</option>
            ${product.sizes.map((size) => `<option value="${size}">EU ${size}</option>`).join("")}
          </select>
          <button class="add-button" type="button" data-add="${product.id}">Kosárba</button>
        </div>
      </div>
    </article>
  `).join("");
  document.getElementById("resultCount").textContent = `${results.length} bemutatótermék`;
  document.getElementById("noResults").hidden = results.length > 0;
  productGrid.hidden = results.length === 0;
}

function updateCategory(category) {
  activeCategory = category;
  document.querySelectorAll(".category-chip").forEach((button) => {
    const isActive = button.dataset.category === category;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  renderProducts();
}

function updateCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => {
    const product = PRODUCTS.find((candidate) => candidate.id === item.id);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);
  document.getElementById("cartCount").textContent = count > 99 ? "99+" : String(count);
  document.getElementById("cartItemLabel").textContent = `(${count})`;
  document.getElementById("cartSubtotal").textContent = money.format(subtotal);
  document.getElementById("emptyCart").hidden = cart.length > 0;
  document.getElementById("cartFooter").hidden = cart.length === 0;
  document.getElementById("cartItems").innerHTML = cart.map((item) => {
    const product = PRODUCTS.find((candidate) => candidate.id === item.id);
    if (!product) return "";
    return `
      <article class="cart-line" data-cart-id="${product.id}" data-size="${item.size}">
        <img src="${product.image}" data-fallback="${product.fallback}" alt="" referrerpolicy="no-referrer" />
        <div class="cart-line-info">
          <h3>${product.name}</h3>
          <p>${product.color}</p><p>EU ${item.size} · mintatermék</p>
          <div class="cart-line-actions">
            <span class="quantity-control">
              <button type="button" data-quantity="-1" aria-label="Egy darabbal kevesebb">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-quantity="1" aria-label="Egy darabbal több">+</button>
            </span>
            <button class="remove-line" type="button" data-remove>Eltávolítás</button>
          </div>
        </div>
        <strong class="cart-line-price">${money.format(product.price * item.quantity)}</strong>
      </article>
    `;
  }).join("");
}

function openCart() {
  cartPanel.classList.add("open");
  overlay.classList.add("open");
  document.body.classList.add("cart-open");
  cartPanel.setAttribute("aria-hidden", "false");
  document.getElementById("closeCart").focus();
}

function closeCart() {
  cartPanel.classList.remove("open");
  overlay.classList.remove("open");
  document.body.classList.remove("cart-open");
  cartPanel.setAttribute("aria-hidden", "true");
}

function addProduct(productId, size) {
  const product = PRODUCTS.find((candidate) => candidate.id === productId);
  if (!product || !product.sizes.includes(size)) {
    showToast("Válassz érvényes cipőméretet.");
    return;
  }
  const existing = cart.find((item) => item.id === productId && item.size === size);
  if (existing && existing.quantity >= MAX_QUANTITY) {
    showToast(`Ebből a méretből legfeljebb ${MAX_QUANTITY} darab tehető a kosárba.`);
    return;
  }
  if (existing) existing.quantity += 1;
  else cart.push({ id: productId, size, quantity: 1 });
  const saved = saveState();
  updateCart();
  if (saved) showToast(`${product.name} · EU ${size} a kosárba került.`);
}

function setQuantity(productId, size, change) {
  const item = cart.find((line) => line.id === productId && line.size === size);
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) cart.splice(cart.indexOf(item), 1);
  if (item.quantity > MAX_QUANTITY) item.quantity = MAX_QUANTITY;
  saveState();
  updateCart();
}

async function beginCheckout() {
  const button = document.getElementById("checkoutButton");
  if (cart.length === 0) return;
  button.disabled = true;
  button.textContent = "Kapcsolódás…";
  try {
    const response = await fetch("/api/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart.map(({ id, size, quantity }) => ({ id, size, quantity })) })
    });
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("A checkout API nincs beállítva ezen az előnézeti oldalon; a bemutató nem fogad rendelést.");
    }
    const result = await response.json();
    if (!response.ok || typeof result.url !== "string") {
      throw new Error(result.error || "A teszt-checkout jelenleg nem érhető el.");
    }
    const checkoutUrl = new URL(result.url);
    if (checkoutUrl.protocol !== "https:" || checkoutUrl.hostname !== "checkout.stripe.com") {
      throw new Error("A checkout szolgáltató címe nem érvényes.");
    }
    window.location.assign(result.url);
  } catch (error) {
    console.error("Checkout could not be started.", error);
    showToast(error.message || "A checkout most nem érhető el. Próbáld újra később.");
    button.disabled = false;
    button.innerHTML = 'Tovább a teszt-checkoutra <span aria-hidden="true">→</span>';
  }
}

document.querySelectorAll(".category-chip").forEach((button) => {
  button.addEventListener("click", () => updateCategory(button.dataset.category));
});

document.querySelectorAll("[data-nav-category]").forEach((link) => {
  link.addEventListener("click", () => {
    updateCategory(link.dataset.navCategory);
    document.getElementById("mainNav").classList.remove("open");
    document.getElementById("menuToggle").setAttribute("aria-expanded", "false");
  });
});

document.getElementById("searchInput").addEventListener("input", (event) => {
  searchTerm = event.target.value.trim().toLocaleLowerCase("hu");
  renderProducts();
});
document.getElementById("sortSelect").addEventListener("change", (event) => {
  sortMode = event.target.value;
  renderProducts();
});
document.getElementById("favoritesButton").addEventListener("click", (event) => {
  favoritesOnly = !favoritesOnly;
  event.currentTarget.setAttribute("aria-pressed", String(favoritesOnly));
  renderProducts();
});

productGrid.addEventListener("click", (event) => {
  const favoriteButton = event.target.closest("[data-favorite]");
  if (favoriteButton) {
    const productId = favoriteButton.dataset.favorite;
    if (favorites.has(productId)) favorites.delete(productId);
    else favorites.add(productId);
    saveState();
    renderProducts();
    return;
  }

  const addButton = event.target.closest("[data-add]");
  if (!addButton) return;
  const card = addButton.closest(".product-card");
  const size = Number(card.querySelector(".size-select").value);
  addProduct(addButton.dataset.add, size);
});

document.getElementById("cartItems").addEventListener("click", (event) => {
  const line = event.target.closest(".cart-line");
  if (!line) return;
  const productId = line.dataset.cartId;
  const size = Number(line.dataset.size);
  if (event.target.closest("[data-remove]")) {
    const index = cart.findIndex((item) => item.id === productId && item.size === size);
    if (index >= 0) cart.splice(index, 1);
    saveState();
    updateCart();
    return;
  }
  const quantityButton = event.target.closest("[data-quantity]");
  if (quantityButton) setQuantity(productId, size, Number(quantityButton.dataset.quantity));
});

document.getElementById("cartButton").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
document.getElementById("continueShopping").addEventListener("click", closeCart);
document.getElementById("checkoutButton").addEventListener("click", beginCheckout);
overlay.addEventListener("click", closeCart);
document.getElementById("sortSelect").addEventListener("change", () => {
  document.getElementById("products").scrollIntoView({ behavior: "smooth", block: "start" });
});
document.getElementById("resetFilters").addEventListener("click", () => {
  searchTerm = "";
  favoritesOnly = false;
  document.getElementById("searchInput").value = "";
  document.getElementById("favoritesButton").setAttribute("aria-pressed", "false");
  updateCategory("all");
});
document.getElementById("menuToggle").addEventListener("click", (event) => {
  const menu = document.getElementById("mainNav");
  const open = menu.classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(open));
  event.currentTarget.setAttribute("aria-label", open ? "Menü bezárása" : "Menü megnyitása");
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeCart();
    document.getElementById("mainNav").classList.remove("open");
    document.getElementById("menuToggle").setAttribute("aria-expanded", "false");
  }
});

async function handleCheckoutReturn() {
  const params = new URLSearchParams(window.location.search);
  const outcome = params.get("checkout");
  if (outcome === "cancel") {
    showToast("A teszt-checkout megszakadt; a kosarad megmaradt.");
    return;
  }
  if (outcome !== "success") return;
  const sessionId = params.get("session_id");
  if (!sessionId) {
    showToast("A fizetés állapotát nem lehetett ellenőrizni.");
    return;
  }
  try {
    const response = await fetch(`/api/checkout-status?session_id=${encodeURIComponent(sessionId)}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "A fizetés állapota nem elérhető.");
    if (result.paymentStatus === "paid") {
      cart.splice(0, cart.length);
      const saved = saveState();
      updateCart();
      showToast(saved
        ? "Sikeres Stripe-tesztfizetés. Valódi rendelés nem jött létre."
        : "A tesztfizetés sikeres, de a kosár mentése nem sikerült; frissítés után visszaállhat.");
    } else {
      showToast("A tesztfizetés feldolgozása még folyamatban van.");
    }
  } catch (error) {
    console.error("Could not verify checkout status.", error);
    showToast(error.message || "Nem sikerült ellenőrizni a tesztfizetést.");
  } finally {
    window.history.replaceState({}, "", window.location.pathname);
  }
}

renderProducts();
updateCart();
handleCheckoutReturn();
