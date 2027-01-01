const products = [
  { id: 1, name: "Barcelona táska", subtitle: "Bézs bőrhatású", price: 34900, category: "Divat", badge: "Új", art: "bag", color: "sand", variants: ["Köves", "Fekete"] },
  { id: 2, name: "Nora sneaker", subtitle: "Tejszín / natúr", price: 28500, category: "Divat", badge: "", art: "shoe", color: "cream", variants: ["36", "37", "38", "39"] },
  { id: 3, name: "Termosz kulacs", subtitle: "Olajzöld, 500 ml", price: 12900, category: "Otthon", badge: "Bestseller", art: "bottle", color: "olive", variants: ["500 ml", "750 ml"] },
  { id: 4, name: "Rózsa asztali lámpa", subtitle: "Matt porcelán", price: 21500, category: "Otthon", badge: "", art: "lamp", color: "blush", variants: ["Rózsa", "Krém"] },
  { id: 5, name: "Alba kabát", subtitle: "Puha gyapjúkeverék", price: 58900, category: "Divat", badge: "Új", art: "jacket", color: "sage", variants: ["XS", "S", "M", "L"] },
  { id: 6, name: "Sera váza", subtitle: "Kézzel mázatott kerámia", price: 16900, category: "Otthon", badge: "", art: "vase", color: "stone", variants: ["Natúr", "Zöld"] },
  { id: 7, name: "Aster gyűrű", subtitle: "18 karátos aranyozás", price: 18900, category: "Ékszerek", badge: "Limitált", art: "ring", color: "clay", variants: ["54", "56", "58"] },
  { id: 8, name: "Milo pénztárca", subtitle: "Texturált puha bőr", price: 14900, category: "Ékszerek", badge: "", art: "wallet", color: "charcoal", variants: ["Natúr", "Barna"] }
];

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const formatPrice = (price) => `${new Intl.NumberFormat("hu-HU").format(price)} Ft`;

let activeFilter = "Összes";
let searchQuery = "";
let cart = [];
let favorites = [];
try { cart = JSON.parse(localStorage.getItem("nova-cart") || "[]"); } catch (error) { cart = []; }
try { favorites = JSON.parse(localStorage.getItem("nova-favorites") || "[]"); } catch (error) { favorites = []; }
let toastTimer;
let checkoutStep = 1;

const productGrid = $("#productGrid");
const cartPanel = $("#cartPanel");
const cartItems = $("#cartItems");
const cartCount = $("#cartCount");
const cartTotal = $("#cartTotal");
const overlay = $("#overlay");
const toast = $("#toast");

function persist() {
  localStorage.setItem("nova-cart", JSON.stringify(cart));
  localStorage.setItem("nova-favorites", JSON.stringify(favorites));
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function artMarkup(product) {
  return `<span class="art-object art-${product.art}" aria-hidden="true"></span>`;
}

function filteredProducts() {
  let result = products.filter((product) => {
    const categoryMatches = activeFilter === "Összes" ||
      product.category === activeFilter ||
      (activeFilter === "Újdonságok" && product.badge);
    const haystack = `${product.name} ${product.subtitle} ${product.category}`.toLowerCase();
    return categoryMatches && haystack.includes(searchQuery.toLowerCase());
  });

  const sort = $("#sortSelect").value;
  if (sort === "price-low") result.sort((a, b) => a.price - b.price);
  if (sort === "price-high") result.sort((a, b) => b.price - a.price);
  if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name, "hu"));
  return result;
}

function renderProducts() {
  const result = filteredProducts();
  if (!result.length) {
    productGrid.innerHTML = '<p class="empty-cart">Nincs találat a választásodhoz.</p>';
    return;
  }

  productGrid.innerHTML = result.map((product) => `
    <article class="product-card" data-id="${product.id}">
      <div class="product-image" data-art="${product.color}">
        ${product.badge ? `<span class="badge">${product.badge}</span>` : ""}
        <button class="favorite ${favorites.includes(product.id) ? "active" : ""}" type="button" data-favorite="${product.id}" aria-label="${favorites.includes(product.id) ? "Eltávolítás a kedvencekből" : "Hozzáadás a kedvencekhez"}">${favorites.includes(product.id) ? "♥" : "♡"}</button>
        <button class="quick-view" type="button" data-quick="${product.id}" aria-label="${product.name} részletei">${artMarkup(product)}</button>
      </div>
      <div class="product-info">
        <div><h3>${product.name}</h3><p>${product.subtitle}</p></div>
        <strong>${formatPrice(product.price)}</strong>
      </div>
      <button class="add-button" type="button" data-add="${product.id}">Kosárba</button>
    </article>
  `).join("");
}

function openCart() {
  cartPanel.classList.add("open");
  cartPanel.setAttribute("aria-hidden", "false");
  overlay.classList.add("open");
  document.body.classList.add("locked");
  $("#closeCart").focus();
}

function closeCart() {
  cartPanel.classList.remove("open");
  cartPanel.setAttribute("aria-hidden", "true");
  overlay.classList.remove("open");
  document.body.classList.remove("locked");
}

function cartProductCount() {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

function renderCart() {
  cartCount.textContent = cartProductCount();
  $("#favoritesCount").textContent = favorites.length;
  const total = cart.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);
  cartTotal.textContent = formatPrice(total);
  const percent = Math.min(100, Math.round(total / 25000 * 100));
  $("#shippingPercent").textContent = `${percent}%`;
  $("#shippingBar").style.width = `${percent}%`;
  $("#shippingText").textContent = total >= 25000
    ? "Ingyenes szállítás — elérve"
    : `Még ${formatPrice(25000 - total)} az ingyenes szállításig`;

  if (!cart.length) {
    cartItems.innerHTML = '<p class="empty-cart">A kosarad jelenleg üres.<br><br><a href="#shop">Vissza a válogatáshoz</a></p>';
    $("#cartFooter").style.display = "none";
    return;
  }
  $("#cartFooter").style.display = "";
  cartItems.innerHTML = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.id);
    if (!product) return "";
    return `
      <div class="cart-row" data-cart-id="${product.id}">
        <div class="cart-thumb">${product.name.charAt(0)}</div>
        <div>
          <h3>${product.name}</h3>
          <p>${item.variant || product.subtitle}</p>
          <div class="quantity" aria-label="${product.name} mennyisége">
            <button type="button" data-quantity="-1" data-id="${product.id}" aria-label="Csökkentés">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-quantity="1" data-id="${product.id}" aria-label="Növelés">+</button>
          </div>
          <button type="button" class="remove-item" data-remove="${product.id}">Eltávolítás</button>
        </div>
        <strong>${formatPrice(product.price * item.quantity)}</strong>
      </div>
    `;
  }).join("");
}

function addToCart(productId, variant = "") {
  const existing = cart.find((item) => item.id === productId && item.variant === variant);
  if (existing) existing.quantity += 1;
  else cart.push({ id: productId, quantity: 1, variant });
  persist();
  renderCart();
  const product = products.find((entry) => entry.id === productId);
  showToast(`${product.name} a kosárban`);
  const addButton = $(`[data-add="${productId}"]`);
  if (addButton) {
    addButton.textContent = "Hozzáadva ✓";
    addButton.classList.add("selected");
    setTimeout(() => {
      addButton.textContent = "Kosárba";
      addButton.classList.remove("selected");
    }, 1300);
  }
}

function toggleFavorite(productId) {
  if (favorites.includes(productId)) favorites = favorites.filter((id) => id !== productId);
  else favorites.push(productId);
  persist();
  renderProducts();
  renderCart();
  const product = products.find((entry) => entry.id === productId);
  showToast(favorites.includes(productId) ? `${product.name} kedvencekhez adva` : `${product.name} eltávolítva`);
}

function openQuickView(productId) {
  const product = products.find((entry) => entry.id === productId);
  if (!product) return;
  $("#modalContent").innerHTML = `
    <div class="modal-layout">
      <div class="modal-art" style="background:${product.color === "olive" ? "#cbd0bc" : product.color === "sand" ? "#ddd2bd" : product.color === "cream" ? "#ece9df" : product.color === "blush" ? "#dfcaca" : product.color === "sage" ? "#bcc3aa" : product.color === "clay" ? "#d8bcaa" : "#cfcfc5"}">
        ${artMarkup(product)}
      </div>
      <div class="modal-details">
        <p class="eyebrow">${product.category}${product.badge ? ` · ${product.badge}` : ""}</p>
        <h2 id="modalTitle">${product.name}</h2>
        <p class="modal-price">${formatPrice(product.price)}</p>
        <p class="modal-description">${product.subtitle}. Változatos mindennapokra tervezett NOVA darab, gondos anyagválasztással és tartós kivitelben.</p>
        <p class="variant-label">${product.category === "Divat" ? "Méret / szín" : "Választás"}</p>
        <div class="variants">${product.variants.map((variant, index) => `<button type="button" class="${index === 0 ? "active" : ""}" data-modal-variant="${variant}">${variant}</button>`).join("")}</div>
        <button class="checkout-button" type="button" data-modal-add="${product.id}" style="margin-top:28px">Kosárba <span>→</span></button>
      </div>
    </div>
  `;
  $("#quickModal").classList.add("open");
  $("#quickModal").setAttribute("aria-hidden", "false");
  document.body.classList.add("locked");
  $(".modal-close").focus();
}

function closeQuickView() {
  $("#quickModal").classList.remove("open");
  $("#quickModal").setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
}

function cartSubtotal() {
  return cart.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);
}

function selectedDeliveryFee() {
  const selected = $('input[name="delivery"]:checked');
  if (!selected) return 0;
  if (selected.value === "Házhoz szállítás") return cartSubtotal() >= 25000 ? 0 : 1990;
  if (selected.value === "Csomagpont") return cartSubtotal() >= 25000 ? 0 : 990;
  return 0;
}

function openCheckout() {
  if (!cart.length) {
    showToast("Előbb tegyél terméket a kosárba");
    return;
  }
  closeCart();
  checkoutStep = 1;
  $("#checkoutForm").hidden = false;
  $("#checkoutSuccess").hidden = true;
  showCheckoutStep();
  $("#checkoutModal").classList.add("open");
  $("#checkoutModal").setAttribute("aria-hidden", "false");
  document.body.classList.add("locked");
  $("#checkoutTitle").focus();
  $("#checkoutForm input")?.focus();
}

function closeCheckout() {
  $("#checkoutModal").classList.remove("open");
  $("#checkoutModal").setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
}

function showCheckoutStep() {
  $$("[data-checkout-step]").forEach((step) => step.classList.toggle("active", Number(step.dataset.checkoutStep) === checkoutStep));
  $$("[data-checkout-step-indicator]").forEach((indicator) => indicator.classList.toggle("active", Number(indicator.dataset.checkoutStepIndicator) <= checkoutStep));
  $("#checkoutBack").hidden = checkoutStep === 1;
  $("#checkoutNext").innerHTML = checkoutStep === 3 ? "Megrendelem <span>→</span>" : "Tovább <span>→</span>";
  if (checkoutStep === 3) renderCheckoutReview();
  const activeStep = $(`[data-checkout-step="${checkoutStep}"]`);
  const firstControl = activeStep?.querySelector("input");
  firstControl?.focus();
}

function validateCheckoutDetails() {
  let valid = true;
  const fields = $$('[data-checkout-step="1"] input[required]');
  fields.forEach((field) => {
    const invalid = !field.value.trim() || (field.type === "email" && !field.validity.valid);
    field.classList.toggle("invalid", invalid);
    field.setAttribute("aria-invalid", String(invalid));
    if (invalid) valid = false;
  });
  if (!valid) {
    const firstInvalid = fields.find((field) => field.getAttribute("aria-invalid") === "true");
    firstInvalid?.focus();
    showToast("Kérjük, töltsd ki az összes kötelező mezőt");
  }
  return valid;
}

function renderCheckoutReview() {
  const form = new FormData($("#checkoutForm"));
  $("#checkoutCustomer").innerHTML = `
    <strong>${escapeHtml(form.get("name"))}</strong><br>
    ${escapeHtml(form.get("address"))}<br>
    ${escapeHtml(form.get("postal"))} ${escapeHtml(form.get("city"))}<br>
    ${escapeHtml(form.get("email"))} · ${escapeHtml(form.get("phone"))}<br>
    Szállítás: ${escapeHtml(form.get("delivery"))}
  `;
  $("#checkoutItems").innerHTML = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.id);
    return `<div class="order-review-row"><span>${product.name} × ${item.quantity}${item.variant ? ` · ${escapeHtml(item.variant)}` : ""}</span><strong>${formatPrice(product.price * item.quantity)}</strong></div>`;
  }).join("");
  $("#checkoutTotal").textContent = formatPrice(cartSubtotal() + selectedDeliveryFee());
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value || "";
  return div.innerHTML;
}

function placeOrder() {
  const form = new FormData($("#checkoutForm"));
  const order = {
    id: `NOVA-${Date.now().toString().slice(-8)}`,
    createdAt: new Date().toISOString(),
    customer: {
      name: form.get("name"),
      email: form.get("email"),
      phone: form.get("phone"),
      address: form.get("address"),
      postal: form.get("postal"),
      city: form.get("city")
    },
    delivery: form.get("delivery"),
    items: cart,
    total: cartSubtotal() + selectedDeliveryFee()
  };
  localStorage.setItem("nova-last-order", JSON.stringify(order));
  cart = [];
  persist();
  renderCart();
  $("#checkoutForm").hidden = true;
  $("#checkoutSuccess").hidden = false;
  $("#checkoutSuccessText").textContent = `${order.id} · ${formatPrice(order.total)} · Visszaigazolást küldünk a ${order.customer.email} címre.`;
  $("#checkoutSuccess [data-checkout-close]").focus();
}

$("#cartButton").addEventListener("click", openCart);
$("#closeCart").addEventListener("click", closeCart);
overlay.addEventListener("click", () => {
  closeCart();
  closeQuickView();
  closeCheckout();
});

$$("[data-checkout-close]").forEach((button) => button.addEventListener("click", closeCheckout));

$("#checkoutNext").addEventListener("click", () => {
  if (checkoutStep === 1 && !validateCheckoutDetails()) return;
  if (checkoutStep === 3) {
    placeOrder();
    return;
  }
  checkoutStep += 1;
  showCheckoutStep();
});

$("#checkoutBack").addEventListener("click", () => {
  if (checkoutStep <= 1) return;
  checkoutStep -= 1;
  showCheckoutStep();
});

$$(".form-grid input").forEach((field) => {
  field.addEventListener("input", () => {
    field.classList.remove("invalid");
    field.setAttribute("aria-invalid", "false");
  });
});

productGrid.addEventListener("click", (event) => {
  const favorite = event.target.closest("[data-favorite]");
  if (favorite) {
    event.stopPropagation();
    toggleFavorite(Number(favorite.dataset.favorite));
    return;
  }
  const add = event.target.closest("[data-add]");
  if (add) {
    addToCart(Number(add.dataset.add));
    return;
  }
  const quick = event.target.closest("[data-quick]");
  if (quick) openQuickView(Number(quick.dataset.quick));
});

cartItems.addEventListener("click", (event) => {
  const remove = event.target.closest("[data-remove]");
  if (remove) {
    cart = cart.filter((item) => item.id !== Number(remove.dataset.remove));
    persist();
    renderCart();
    showToast("Termék eltávolítva");
  }
  const quantity = event.target.closest("[data-quantity]");
  if (quantity) {
    const id = Number(quantity.dataset.id);
    const change = Number(quantity.dataset.quantity);
    const item = cart.find((entry) => entry.id === id);
    if (!item) return;
    item.quantity += change;
    if (item.quantity <= 0) cart = cart.filter((entry) => entry.id !== id);
    persist();
    renderCart();
  }
});

$("#filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  $$("#filters button").forEach((entry) => entry.classList.remove("active"));
  button.classList.add("active");
  activeFilter = button.dataset.filter;
  renderProducts();
});

$("#sortSelect").addEventListener("change", renderProducts);

$$("[data-category]").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.category;
    $$("#filters button").forEach((entry) => entry.classList.toggle("active", entry.dataset.filter === activeFilter));
    renderProducts();
    $("#shop").scrollIntoView({ behavior: "smooth" });
  });
});

$$("[data-category-link]").forEach((link) => {
  link.addEventListener("click", () => {
    activeFilter = link.dataset.categoryLink;
    $$("#filters button").forEach((entry) => entry.classList.toggle("active", entry.dataset.filter === activeFilter));
    renderProducts();
  });
});

$("#searchButton").addEventListener("click", () => {
  $("#searchOverlay").classList.add("open");
  $("#searchOverlay").setAttribute("aria-hidden", "false");
  document.body.classList.add("locked");
  $("#searchInput").focus();
});
$("#searchClose").addEventListener("click", () => {
  $("#searchOverlay").classList.remove("open");
  $("#searchOverlay").setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
});
$("#searchInput").addEventListener("input", (event) => {
  searchQuery = event.target.value.trim();
  $("#searchHint").textContent = searchQuery ? `${filteredProducts().length} találat` : "Próbáld: táska, kulacs vagy lámpa";
  renderProducts();
});

$("#menuButton").addEventListener("click", () => {
  const open = $("#mainNav").classList.toggle("open");
  $("#menuButton").setAttribute("aria-expanded", String(open));
});

$(".announcement-close").addEventListener("click", () => {
  $(".announcement").remove();
});

$("#favoritesButton").addEventListener("click", () => {
  activeFilter = "Összes";
  searchQuery = "";
  const favoriteProducts = products.filter((product) => favorites.includes(product.id));
  if (!favoriteProducts.length) {
    showToast("A kedvenceid jelenleg üresek");
    return;
  }
  productGrid.innerHTML = favoriteProducts.map((product) => `
    <article class="product-card" data-id="${product.id}">
      <div class="product-image" data-art="${product.color}">
        ${product.badge ? `<span class="badge">${product.badge}</span>` : ""}
        <button class="favorite active" type="button" data-favorite="${product.id}" aria-label="Eltávolítás a kedvencekből">♥</button>
        <button class="quick-view" type="button" data-quick="${product.id}" aria-label="${product.name} részletei">${artMarkup(product)}</button>
      </div>
      <div class="product-info"><div><h3>${product.name}</h3><p>${product.subtitle}</p></div><strong>${formatPrice(product.price)}</strong></div>
      <button class="add-button" type="button" data-add="${product.id}">Kosárba</button>
    </article>
  `).join("");
  $("#shop").scrollIntoView({ behavior: "smooth" });
});

$("#newsletterForm").addEventListener("submit", (event) => {
  event.preventDefault();
  showToast("Köszönjük a feliratkozást");
  event.target.reset();
});

$("#storyButton").addEventListener("click", () => showToast("A NOVA műhelytörténete hamarosan"));

$("#quickModal").addEventListener("click", (event) => {
  if (event.target.closest("[data-modal-close]")) closeQuickView();
  const variant = event.target.closest("[data-modal-variant]");
  if (variant) {
    $$(".variants button").forEach((button) => button.classList.remove("active"));
    variant.classList.add("active");
  }
  const add = event.target.closest("[data-modal-add]");
  if (add) {
    const selectedVariant = $(".variants button.active")?.dataset.modalVariant || "";
    addToCart(Number(add.dataset.modalAdd), selectedVariant);
  }
});

$("#checkoutButton").addEventListener("click", () => {
  openCheckout();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    const activeContainer = $(".modal.open .modal-card, .modal.open .checkout-card, .cart-panel.open");
    if (activeContainer) {
      const focusable = [...activeContainer.querySelectorAll('button:not([hidden]), input:not([hidden]), select:not([hidden]), [href], [tabindex]:not([tabindex="-1"])')]
        .filter((element) => !element.disabled && element.offsetParent !== null);
      if (focusable.length) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
  }
  if (event.key !== "Escape") return;
  closeCart();
  closeQuickView();
  closeCheckout();
  $("#mainNav").classList.remove("open");
  $("#menuButton").setAttribute("aria-expanded", "false");
  $("#searchOverlay").classList.remove("open");
  $("#searchOverlay").setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
});

renderProducts();
renderCart();
