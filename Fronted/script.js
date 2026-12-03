
const API_URL = "http://localhost:5000/api";

let allProducts = [];

// =====================================
// API HELPER
// =====================================

async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
        cache: "no-store"
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// =====================================
// COMMON FUNCTIONS
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatPrice(value) {
    return Number(value || 0).toLocaleString("en-IN");
}

function requireLogin() {
    if (!localStorage.getItem("token")) {
        alert("Please login first!");
        showPage("login");
        return false;
    }
    return true;
}

// =====================================
// PAGE NAVIGATION
// =====================================

function showPage(pageId) {
    const page = document.getElementById(pageId);

    if (!page) {
        alert("Page not found: " + pageId);
        return;
    }

    document.querySelectorAll(".page").forEach(item => {
        item.classList.remove("active");
    });

    page.classList.add("active");
    window.scrollTo(0, 0);

    if (pageId === "cart") renderCart();
    if (pageId === "wishlist") loadWishlist();
    if (pageId === "myOrders") loadMyOrders();
    if (pageId === "adminDashboard") loadAdminDashboard();
}

function openSection(sectionId) {
    showPage("home");

    setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({
            behavior: "smooth"
        });
    }, 100);
}

// =====================================
// SIGNUP
// =====================================

async function signupUser(event) {
    event.preventDefault();

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const confirm = document.getElementById("confirmPassword").value;

    if (password !== confirm) {
        alert("Passwords do not match!");
        return;
    }

    if (password.length < 8) {
        alert("Password must be at least 8 characters!");
        return;
    }

    const button = document.getElementById("signupButton");
    button.disabled = true;
    button.textContent = "PLEASE WAIT...";

    try {
        await apiRequest("/auth/signup", {
            method: "POST",
            body: JSON.stringify({ name, email, password })
        });

        alert("Account created successfully! Please login.");
        event.target.reset();
        showPage("login");

    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "CREATE ACCOUNT";
    }
}

// =====================================
// LOGIN
// =====================================

async function loginUser(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const button = document.getElementById("loginButton");
    button.disabled = true;
    button.textContent = "PLEASE WAIT...";

    try {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });

        if (!data.token || !data.user) {
            throw new Error("Login response is incomplete");
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        updateAuthUI();

        alert("Login successful!");

        event.target.reset();
        showPage("home");
        await loadProducts();

    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "LOGIN";
    }
}

// =====================================
// AUTH UI
// =====================================

f
function updateAuthUI() {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    const authButtons = document.getElementById("authButtons");
    const userArea = document.getElementById("userArea");
    const userName = document.getElementById("userName");

    const customerButtons = document.getElementById("customerButtons");
    const adminButtons = document.getElementById("adminButtons");

    let user = null;

    try {
        user = savedUser ? JSON.parse(savedUser) : null;
    } catch (error) {
        console.error("User data parsing error:", error);
    }

    const loggedIn = Boolean(token && user && user.id);

    if (authButtons) {
        authButtons.style.display = loggedIn ? "none" : "flex";
    }

    if (userArea) {
        userArea.style.display = loggedIn ? "flex" : "none";
    }

    if (userName) {
        userName.textContent = loggedIn
            ? "Welcome, " + user.name
            : "";
    }

    if (customerButtons) {
        customerButtons.style.display =
            loggedIn && user.role !== "admin" ? "flex" : "none";
    }

    if (adminButtons) {
        adminButtons.style.display =
            loggedIn && user.role === "admin" ? "flex" : "none";
    }
}


// =====================================
// LOGOUT
// =====================================

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("cart");

    updateAuthUI();
    window.location.reload();
}

// =====================================
// LOAD PRODUCTS FROM MONGODB
// =====================================

async function loadProducts() {
    const container = document.getElementById("productContainer");

    if (!container) return;

    container.innerHTML = "<p>Loading products...</p>";

    try {
        const data = await apiRequest("/products");

        if (!Array.isArray(data)) {
            throw new Error("Invalid products response from server");
        }

        allProducts = data;
        renderProducts();

    } catch (error) {
        container.innerHTML =
            `<p>Products could not be loaded: ${escapeHTML(error.message)}</p>`;
        console.error("Products loading error:", error);
    }
}

// =====================================
// DISPLAY PRODUCTS
// =====================================

f
function renderProducts() {
    const container = document.getElementById("productContainer");

    if (!container) return;

    if (!allProducts.length) {
        container.innerHTML = "<p>No products available yet.</p>";
        return;
    }

    container.innerHTML = allProducts.map(product => {
        const outOfStock = Number(product.stock) <= 0;

        return `
            <div class="product-card">

                <img
                    src="${escapeHTML(product.image || "https://via.placeholder.com/300")}"
                    alt="${escapeHTML(product.name)}">

                <h3>${escapeHTML(product.name)}</h3>
                <p>${escapeHTML(product.description)}</p>
                <h4>₹${formatPrice(product.price)}</h4>

                <p>
                    ${outOfStock
                        ? "Out of Stock"
                        : "Stock: " + Number(product.stock)}
                </p>

                <button
                    onclick="addToCart('${product._id}')"
                    ${outOfStock ? "disabled" : ""}>
                    🛒 Add to Cart
                </button>

                <button onclick="addToWishlist('${product._id}')">
                    ❤️ Wishlist
                </button>

                <button
                    onclick="buyNow('${product._id}')"
                    ${outOfStock ? "disabled" : ""}>
                    ⚡ Buy Now
                </button>

            </div>
        `;
    }).join("");
}

// BUY NOW
function buyNow(productId) {
    const product = allProducts.find(item => item._id === productId);

    if (!product) {
        alert("Product not found!");
        return;
    }

    if (Number(product.stock) <= 0) {
        alert("Product is out of stock!");
        return;
    }

    if (!requireLogin()) return;

    localStorage.setItem("cart", JSON.stringify([{
        productId: product._id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: 1
    }]));

    updateCart();
    checkout();
}

// =====================================
// CART FUNCTIONS
// =====================================

function getCart() {
    try {
        return JSON.parse(localStorage.getItem("cart")) || [];
    } catch {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCart();
}

function addToCart(productId) {
    const product = allProducts.find(item => item._id === productId);

    if (!product) {
        alert("Product not found!");
        return;
    }

    if (Number(product.stock) <= 0) {
        alert("Product is out of stock!");
        return;
    }

    const cart = getCart();

    const existing = cart.find(item => item.productId === productId);

    if (existing) {
        if (existing.quantity >= product.stock) {
            alert("Available stock limit reached!");
            return;
        }

        existing.quantity++;
    } else {
        cart.push({
            productId: product._id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }

    saveCart(cart);
    alert(product.name + " added to cart!");
}

function updateCart() {
    const cart = getCart();

    const count = cart.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    const cartCount = document.getElementById("cartCount");

    if (cartCount) cartCount.textContent = count;

    renderCart();
}

function showCart() {
    showPage("cart");
    renderCart();
}

function renderCart() {
    const container = document.getElementById("cartItems");
    const totalElement = document.getElementById("cartTotal");

    if (!container || !totalElement) return;

    const cart = getCart();

    if (!cart.length) {
        container.innerHTML = "<h3>Your cart is empty!</h3>";
        totalElement.textContent = "0";
        return;
    }

    let total = 0;

    container.innerHTML = cart.map((item, index) => {
        const subtotal = item.price * item.quantity;
        total += subtotal;

        return `
            <div class="cart-item">

                <div>
                    <h3>${escapeHTML(item.name)}</h3>
                    <p>Price: ₹${formatPrice(item.price)}</p>
                    <p>Subtotal: ₹${formatPrice(subtotal)}</p>
                </div>

                <div class="cart-controls">

                    <button onclick="changeQuantity(${index}, -1)">−</button>

                    <span>${item.quantity}</span>

                    <button onclick="changeQuantity(${index}, 1)">+</button>

                    <button onclick="removeItem(${index})">Remove</button>

                </div>

            </div>
        `;
    }).join("");

    totalElement.textContent = formatPrice(total);
}

function changeQuantity(index, amount) {
    const cart = getCart();
    const item = cart[index];

    if (!item) return;

    const product = allProducts.find(p => p._id === item.productId);
    const newQuantity = item.quantity + amount;

    if (amount > 0 && product && newQuantity > product.stock) {
        alert("Available stock limit reached!");
        return;
    }

    item.quantity = newQuantity;

    if (item.quantity <= 0) {
        cart.splice(index, 1);
    }

    saveCart(cart);
}

function removeItem(index) {
    const cart = getCart();
    cart.splice(index, 1);
    saveCart(cart);
}

// =====================================
// CHECKOUT
// =====================================

function checkout() {
    const cart = getCart();

    if (!cart.length) {
        alert("Your cart is empty!");
        return;
    }

    if (!requireLogin()) return;

    if (cart.some(item => !item.productId)) {
        alert("Please remove old cart items and add products again.");
        return;
    }

    showPage("checkout");

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    document.getElementById("checkoutTotal").textContent =
        formatPrice(total);
}

// =====================================
// PLACE ORDER IN MONGODB
// =====================================

async function placeOrder(event) {
    event.preventDefault();

    const cart = getCart();

    if (!cart.length) {
        alert("Your cart is empty!");
        return;
    }

    if (!requireLogin()) return;

    const payment = document.querySelector(
        'input[name="payment"]:checked'
    );

    if (!payment) {
        alert("Please select payment method!");
        return;
    }

    const button = event.submitter;

    if (button) button.disabled = true;

    try {
        const orderData = {
            products: cart.map(item => ({
                productId: item.productId,
                quantity: item.quantity
            })),

            customerName: document.getElementById("customerName").value.trim(),
            phone: document.getElementById("customerPhone").value.trim(),
            address: document.getElementById("customerAddress").value.trim(),
            city: document.getElementById("customerCity").value.trim(),
            pincode: document.getElementById("customerPincode").value.trim(),
            payment: payment.value
        };

        const data = await apiRequest("/orders", {
            method: "POST",
            body: JSON.stringify(orderData)
        });

        localStorage.removeItem("cart");
        updateCart();

        showOrderConfirmation(data.order);

        document.getElementById("checkoutForm").reset();

    } catch (error) {
        alert(error.message);
    } finally {
        if (button) button.disabled = false;
    }
}

// =====================================
// ORDER CONFIRMATION
// =====================================

function showOrderConfirmation(order) {
    document.getElementById("orderId").textContent = order.orderId;
    document.getElementById("orderName").textContent = order.customerName;
    document.getElementById("orderPhone").textContent = order.phone;

    document.getElementById("orderAddress").textContent =
        `${order.address}, ${order.city} - ${order.pincode}`;

    document.getElementById("orderPayment").textContent = order.payment;

    document.getElementById("orderTotal").textContent =
        formatPrice(order.total);

    const productsContainer = document.getElementById("orderProducts");

    productsContainer.innerHTML = "";

    (order.products || []).forEach(item => {
        const p = document.createElement("p");

        p.textContent =
            `${item.name} × ${item.quantity} = ₹${formatPrice(item.price * item.quantity)}`;

        productsContainer.appendChild(p);
    });

    showPage("orderConfirmation");
}

// =====================================
// MY ORDERS
// =====================================

async function loadMyOrders() {
    if (!requireLogin()) return;

    const container = document.getElementById("myOrdersContainer");

    if (!container) return;

    container.innerHTML = "<p>Loading your orders...</p>";

    try {
        const orders = await apiRequest("/orders/my-orders");

        if (!orders.length) {
            container.innerHTML = "<h3>You have not placed any orders yet.</h3>";
            return;
        }

        container.innerHTML = orders.map(order => `
            <div class="cart-item">

                <h3>Order: ${escapeHTML(order.orderId)}</h3>
                <p>Status: ${escapeHTML(order.status)}</p>
                <p>Total: ₹${formatPrice(order.total)}</p>
                <p>Payment: ${escapeHTML(order.payment)}</p>
                <p>Date: ${new Date(order.createdAt).toLocaleString("en-IN")}</p>

                <h4>Products</h4>

                ${(order.products || []).map(item => `
                    <p>${escapeHTML(item.name)} × ${item.quantity}</p>
                `).join("")}

            </div>
        `).join("");

    } catch (error) {
        container.textContent = error.message;
    }
}

// =====================================
// WISHLIST
// =====================================

async function addToWishlist(productId) {
    if (!requireLogin()) return;

    try {
        await apiRequest(`/wishlist/${productId}`, {
            method: "POST"
        });

        alert("Product added to Wishlist!");

    } catch (error) {
        alert(error.message);
    }
}

async function loadWishlist() {
    if (!requireLogin()) return;

    const container = document.getElementById("wishlistContainer");

    if (!container) return;

    container.innerHTML = "<p>Loading wishlist...</p>";

    try {
        const data = await apiRequest("/wishlist");
        const products = data.products || [];

        if (!products.length) {
            container.innerHTML = "<h3>Your wishlist is empty.</h3>";
            return;
        }

        container.innerHTML = products.map(product => `
            <div class="product-card">

                <img
                    src="${escapeHTML(product.image || "https://via.placeholder.com/300")}"
                    alt="${escapeHTML(product.name)}">

                <h3>${escapeHTML(product.name)}</h3>
                <h4>₹${formatPrice(product.price)}</h4>

                <button onclick="addToCart('${product._id}')">
                    Add to Cart
                </button>

                <button onclick="removeFromWishlist('${product._id}')">
                    Remove
                </button>

            </div>
        `).join("");

    } catch (error) {
        container.textContent = error.message;
    }
}

async function removeFromWishlist(productId) {
    if (!requireLogin()) return;

    try {
        await apiRequest(`/wishlist/${productId}`, {
            method: "DELETE"
        });

        alert("Product removed from Wishlist!");
        await loadWishlist();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// ADMIN DASHBOARD
// =====================================

function isAdmin() {
    try {
        const user = JSON.parse(localStorage.getItem("user"));
        return user && user.role === "admin";
    } catch {
        return false;
    }
}

async function loadAdminDashboard() {

    if (!requireLogin()) {
        window.location.href = "../index.html";
        return;
    }

    if (!isAdmin()) {
        alert("Admin access denied!");
        window.location.href = "../index.html";
        return;
    }

    const productsContainer = document.getElementById("adminProducts");
    const ordersContainer = document.getElementById("adminOrders");
    const stockContainer = document.getElementById("adminStock");

    if (!productsContainer || !ordersContainer || !stockContainer) return;

    productsContainer.innerHTML = "Loading products...";
    ordersContainer.innerHTML = "Loading orders...";
    stockContainer.innerHTML = "Loading stock...";

    try {
        const [products, orders] = await Promise.all([
            apiRequest("/products"),
            apiRequest("/orders/all")
        ]);

        allProducts = products;

        renderAdminProducts(products);
        renderAdminOrders(orders);
        renderAdminStock(products);

    } catch (error) {
        productsContainer.textContent = error.message;
        ordersContainer.textContent = error.message;
        stockContainer.textContent = error.message;
    }
}

// =====================================
// ADMIN ADD PRODUCT
// =====================================

function renderAdminProducts(products) {
    const container = document.getElementById("adminProducts");

    if (!container) return;

    container.innerHTML = `
        <h3>Add New Product</h3>

        <form id="addProductForm">

            <input id="newProductName" placeholder="Product Name" required>

            <input id="newProductDescription" placeholder="Description">

            <input id="newProductPrice" type="number" min="0" placeholder="Price" required>

            <input id="newProductImage" type="url" placeholder="Image URL">

            <input id="newProductCategory" placeholder="Category">

            <input id="newProductStock" type="number" min="0" placeholder="Stock" required>

            <button type="submit">ADD PRODUCT</button>

        </form>

        <hr>

        <h3>All Products</h3>

        <div id="adminProductList"></div>
    `;

    document.getElementById("addProductForm").addEventListener(
        "submit",
        addAdminProduct
    );

    document.getElementById("adminProductList").innerHTML =
        products.map(product => `
            <div class="cart-item">

                <h3>${escapeHTML(product.name)}</h3>
                <p>Price: ₹${formatPrice(product.price)}</p>
                <p>Stock: ${product.stock}</p>

                <button onclick="deleteAdminProduct('${product._id}')">
                    Delete Product
                </button>

            </div>
        `).join("");
}

async function addAdminProduct(event) {
    event.preventDefault();

    const product = {
        name: document.getElementById("newProductName").value.trim(),
        description: document.getElementById("newProductDescription").value.trim(),
        price: Number(document.getElementById("newProductPrice").value),
        image: document.getElementById("newProductImage").value.trim(),
        category: document.getElementById("newProductCategory").value.trim(),
        stock: Number(document.getElementById("newProductStock").value)
    };

    try {
        await apiRequest("/products", {
            method: "POST",
            body: JSON.stringify(product)
        });

        alert("Product added successfully!");

        await loadProducts();
        await loadAdminDashboard();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// ADMIN DELETE PRODUCT
// =====================================

async function deleteAdminProduct(productId) {
    if (!confirm("Are you sure you want to delete this product?")) {
        return;
    }

    try {
        await apiRequest(`/products/${productId}`, {
            method: "DELETE"
        });

        alert("Product deleted successfully!");

        await loadProducts();
        await loadAdminDashboard();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// ADMIN STOCK MANAGEMENT
// =====================================

function renderAdminStock(products) {
    const container = document.getElementById("adminStock");

    if (!container) return;

    container.innerHTML = products.map(product => `
        <div class="cart-item">

            <h3>${escapeHTML(product.name)}</h3>

            <p>Current Stock: <strong>${product.stock}</strong></p>

            <p>
                ${product.stock === 0
                    ? "OUT OF STOCK"
                    : product.stock <= 5
                        ? "LOW STOCK"
                        : "IN STOCK"}
            </p>

            <input
                type="number"
                min="0"
                id="stock-${product._id}"
                value="${product.stock}">

            <button onclick="updateAdminStock('${product._id}')">
                UPDATE STOCK
            </button>

        </div>
    `).join("");
}

async function updateAdminStock(productId) {
    const input = document.getElementById(`stock-${productId}`);

    if (!input) return;

    const stock = Number(input.value);

    if (!Number.isInteger(stock) || stock < 0) {
        alert("Enter a valid stock quantity!");
        return;
    }

    try {
        await apiRequest(`/products/${productId}/stock`, {
            method: "PATCH",
            body: JSON.stringify({ stock })
        });

        alert("Stock updated successfully!");

        await loadProducts();
        await loadAdminDashboard();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// ADMIN ORDER MANAGEMENT
// =====================================

function renderAdminOrders(orders) {
    const container = document.getElementById("adminOrders");

    if (!container) return;

    if (!orders.length) {
        container.innerHTML = "<p>No customer orders found.</p>";
        return;
    }

    container.innerHTML = orders.map(order => `
        <div class="cart-item">

            <h3>Order: ${escapeHTML(order.orderId)}</h3>

            <p>
                Customer:
                ${escapeHTML(order.user?.name || order.customerName)}
            </p>

            <p>
                Email:
                ${escapeHTML(order.user?.email || "Not available")}
            </p>

            <p>Phone: ${escapeHTML(order.phone)}</p>
            <p>Total: ₹${formatPrice(order.total)}</p>
            <p>Current Status: ${escapeHTML(order.status)}</p>

            <select id="status-${order._id}">
                ${["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"]
                    .map(status => `
                        <option
                            value="${status}"
                            ${order.status === status ? "selected" : ""}>
                            ${status}
                        </option>
                    `).join("")}
            </select>

            <button onclick="updateOrderStatus('${order._id}')">
                UPDATE STATUS
            </button>

        </div>
    `).join("");
}

async function updateOrderStatus(orderId) {
    const select = document.getElementById(`status-${orderId}`);

    if (!select) return;

    const status = select.value;

    try {
        await apiRequest(`/orders/${orderId}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });

        alert("Order status updated!");
        await loadAdminDashboard();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// CONTACT FORM
// =====================================

async function contactMessage(event) {
    event.preventDefault();

    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const message = document.getElementById("contactMessage").value.trim();

    try {
        const data = await apiRequest("/contact", {
            method: "POST",
            body: JSON.stringify({ name, email, message })
        });

        alert(data.message || "Message sent successfully!");
        event.target.reset();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// INITIALIZE WEBSITE
// =====================================

document.addEventListener("DOMContentLoaded", async () => {
    updateAuthUI();
    updateCart();
    await loadProducts();
});
