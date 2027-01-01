const cartPanel = document.getElementById("cartPanel");
const overlay = document.getElementById("overlay");
const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const toast = document.getElementById("toast");
const cart = [];

function openCart() {
  cartPanel.classList.add("open");
  overlay.classList.add("open");
  cartPanel.setAttribute("aria-hidden", "false");
}
function closeCart() {
  cartPanel.classList.remove("open");
  overlay.classList.remove("open");
  cartPanel.setAttribute("aria-hidden", "true");
}
function renderCart() {
  cartCount.textContent = cart.length;
  if (!cart.length) {
    cartItems.innerHTML = '<p class="empty-cart">A kosarad jelenleg üres.</p>';
    return;
  }
  cartItems.innerHTML = cart.map((item, index) =>
    `<div class="cart-row"><span>${item}</span><strong>${index + 1}</strong></div>`
  ).join("");
}

document.getElementById("cartButton").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
document.querySelectorAll(".add-button").forEach((button) => {
  button.addEventListener("click", () => {
    cart.push(button.dataset.name);
    renderCart();
    button.textContent = "Hozzáadva ✓";
    setTimeout(() => { button.textContent = "Kosárba"; }, 1300);
    toast.textContent = `${button.dataset.name} a kosárban`;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1800);
  });
});
document.querySelectorAll(".favorite").forEach((button) => {
  button.addEventListener("click", () => {
    button.classList.toggle("active");
    button.textContent = button.classList.contains("active") ? "♥" : "♡";
  });
});
