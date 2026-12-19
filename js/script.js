
// ======================================
// IMRAN PHARMACY MANAGEMENT SYSTEM
// ======================================

const API = "http://localhost:3000";

// GET DATA
async function getData(endpoint) {
    const response = await fetch(`${API}/${endpoint}`);

    if (!response.ok) {
        throw new Error("Could not load data.");
    }

    return response.json();
}

// SAVE DATA
async function saveData(endpoint, data, id = null) {
    const url = id
        ? `${API}/${endpoint}/${id}`
        : `${API}/${endpoint}`;

    const response = await fetch(url, {
        method: id ? "PUT" : "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        throw new Error("Could not save data.");
    }

    return response.json();
}

// DELETE DATA
async function deleteData(endpoint, id) {
    const response = await fetch(`${API}/${endpoint}/${id}`, {
        method: "DELETE"
    });

    if (!response.ok) {
        throw new Error("Could not delete data.");
    }
}

// SAFE HTML TEXT
function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// MONEY FORMAT
function money(amount) {
    return "KSh " + Number(amount || 0).toLocaleString("en-KE");
}

// MODALS
function openModal(id) {
    document.getElementById(id)?.classList.add("show");
}

function closeModal(id) {
    document.getElementById(id)?.classList.remove("show");
}

// ERROR MESSAGE
function showError(error) {
    console.error(error);
    alert("Something went wrong. Please check that JSON Server is running.");
}

// ======================================
// MOBILE NAVIGATION
// ======================================

document.getElementById("menuToggle")?.addEventListener("click", () => {
    document.querySelector(".sidebar")?.classList.toggle("open");
});

// ======================================
// DASHBOARD
// ======================================

async function loadDashboard() {
    if (!document.getElementById("totalMedicines")) return;

    try {
        const [medicines, customers, sales] = await Promise.all([
            getData("medicines"),
            getData("customers"),
            getData("sales")
        ]);

        document.getElementById("totalMedicines").textContent = medicines.length;
        document.getElementById("totalCustomers").textContent = customers.length;
        document.getElementById("totalSales").textContent = sales.length;

        const revenue = sales.reduce(
            (sum, sale) => sum + Number(sale.price || 0), 0
        );

        document.getElementById("totalRevenue").textContent = money(revenue);

        const recentSales = document.getElementById("recentSalesBody");

        if (recentSales) {
            recentSales.innerHTML = sales.slice(-5).reverse().map(sale => `
                <tr>
                    <td>#${safe(sale.id)}</td>
                    <td>${safe(sale.customer)}</td>
                    <td>${safe(sale.medicine)}</td>
                    <td>${money(sale.price)}</td>
                    <td>${safe(sale.date)}</td>
                </tr>
            `).join("") || `<tr><td colspan="5">No sales available.</td></tr>`;
        }

        const lowStock = document.getElementById("lowStockList");

        if (lowStock) {
            const items = medicines.filter(item => Number(item.quantity) <= 20);

            lowStock.innerHTML = items.map(item => `
                <li>${safe(item.name)} - ${safe(item.quantity)} units</li>
            `).join("") || "<li>No low-stock medicines.</li>";
        }

        const date = document.getElementById("currentDate");

        if (date) {
            date.textContent = new Date().toLocaleDateString();
        }

    } catch (error) {
        showError(error);
    }
}

// ======================================
// MEDICINES
// ======================================

async function loadMedicines() {
    const table = document.getElementById("medicinesTableBody");
    if (!table) return;

    try {
        const medicines = await getData("medicines");

        const search = document.getElementById("medicineSearch")?.value.toLowerCase() || "";
        const category = document.getElementById("medicineCategory")?.value || "";

        const filtered = medicines.filter(item =>
            item.name.toLowerCase().includes(search) &&
            (!category || item.category === category)
        );

        document.getElementById("medicineCount").textContent = medicines.length;

        table.innerHTML = filtered.map(item => `
            <tr>
                <td>${safe(item.id)}</td>
                <td>${safe(item.name)}</td>
                <td>${safe(item.category)}</td>
                <td>${money(item.price)}</td>
                <td>${safe(item.quantity)}</td>
                <td>${safe(item.expiry)}</td>
                <td>
                    <button class="secondary-btn" onclick="editMedicine('${safe(item.id)}')">Edit</button>
                    <button class="secondary-btn" onclick="removeMedicine('${safe(item.id)}')">Delete</button>
                </td>
            </tr>
        `).join("") || `<tr><td colspan="7">No medicines found.</td></tr>`;

    } catch (error) {
        showError(error);
    }
}

document.getElementById("addMedicineBtn")?.addEventListener("click", () => {
    document.getElementById("medicineForm").reset();
    document.getElementById("medicineId").value = "";
    openModal("medicineModal");
});

document.getElementById("closeMedicineModal")?.addEventListener("click", () => closeModal("medicineModal"));
document.getElementById("cancelMedicineBtn")?.addEventListener("click", () => closeModal("medicineModal"));

document.getElementById("medicineForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.getElementById("medicineId").value;

    const medicine = {
        name: document.getElementById("medicineName").value.trim(),
        category: document.getElementById("medicineCategoryInput").value,
        price: Number(document.getElementById("medicinePrice").value),
        quantity: Number(document.getElementById("medicineQuantity").value),
        expiry: document.getElementById("medicineExpiry").value
    };

    try {
        await saveData("medicines", medicine, id || null);
        closeModal("medicineModal");
        loadMedicines();
        loadDashboard();
    } catch (error) {
        showError(error);
    }
});

async function editMedicine(id) {
    try {
        const item = (await getData("medicines")).find(m => String(m.id) === String(id));
        if (!item) return;

        document.getElementById("medicineId").value = item.id;
        document.getElementById("medicineName").value = item.name;
        document.getElementById("medicineCategoryInput").value = item.category;
        document.getElementById("medicinePrice").value = item.price;
        document.getElementById("medicineQuantity").value = item.quantity;
        document.getElementById("medicineExpiry").value = item.expiry;

        openModal("medicineModal");
    } catch (error) {
        showError(error);
    }
}

async function removeMedicine(id) {
    if (!confirm("Are you sure you want to delete this medicine?")) return;

    try {
        await deleteData("medicines", id);
        loadMedicines();
        loadDashboard();
    } catch (error) {
        showError(error);
    }
}

document.getElementById("medicineSearch")?.addEventListener("input", loadMedicines);
document.getElementById("medicineCategory")?.addEventListener("change", loadMedicines);

// ======================================
// CUSTOMERS
// ======================================

async function loadCustomers() {
    const table = document.getElementById("customersTableBody");
    if (!table) return;

    try {
        const customers = await getData("customers");
        const search = document.getElementById("customerSearch")?.value.toLowerCase() || "";

        const filtered = customers.filter(customer =>
            customer.name.toLowerCase().includes(search) ||
            customer.phone.includes(search) ||
            customer.email.toLowerCase().includes(search)
        );

        document.getElementById("totalCustomerCount").textContent = customers.length;
        document.getElementById("activeCustomerCount").textContent = customers.length;
        document.getElementById("newCustomerCount").textContent = customers.length;
        document.getElementById("customerCount").textContent = customers.length;

        table.innerHTML = filtered.map(customer => `
            <tr>
                <td>${safe(customer.id)}</td>
                <td>${safe(customer.name)}</td>
                <td>${safe(customer.phone)}</td>
                <td>${safe(customer.email)}</td>
                <td>
                    <button class="secondary-btn" onclick="editCustomer('${safe(customer.id)}')">Edit</button>
                    <button class="secondary-btn" onclick="removeCustomer('${safe(customer.id)}')">Delete</button>
                </td>
            </tr>
        `).join("") || `<tr><td colspan="5">No customers found.</td></tr>`;

    } catch (error) {
        showError(error);
    }
}

document.getElementById("addCustomerBtn")?.addEventListener("click", () => {
    document.getElementById("customerForm").reset();
    document.getElementById("customerId").value = "";
    document.getElementById("customerModalTitle").textContent = "Add Customer";
    openModal("customerModal");
});

document.getElementById("closeCustomerModal")?.addEventListener("click", () => closeModal("customerModal"));
document.getElementById("cancelCustomerBtn")?.addEventListener("click", () => closeModal("customerModal"));

document.getElementById("customerForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.getElementById("customerId").value;

    const customer = {
        name: document.getElementById("customerName").value.trim(),
        phone: document.getElementById("customerPhone").value.trim(),
        email: document.getElementById("customerEmail").value.trim()
    };

    try {
        await saveData("customers", customer, id || null);
        closeModal("customerModal");
        loadCustomers();
        loadDashboard();
    } catch (error) {
        showError(error);
    }
});

async function editCustomer(id) {
    try {
        const customer = (await getData("customers")).find(c => String(c.id) === String(id));
        if (!customer) return;

        document.getElementById("customerId").value = customer.id;
        document.getElementById("customerName").value = customer.name;
        document.getElementById("customerPhone").value = customer.phone;
        document.getElementById("customerEmail").value = customer.email;
        document.getElementById("customerModalTitle").textContent = "Edit Customer";

        openModal("customerModal");
    } catch (error) {
        showError(error);
    }
}

async function removeCustomer(id) {
    if (!confirm("Are you sure you want to delete this customer?")) return;

    try {
        await deleteData("customers", id);
        loadCustomers();
        loadDashboard();
    } catch (error) {
        showError(error);
    }
}

document.getElementById("customerSearch")?.addEventListener("input", loadCustomers);

// ======================================
// SALES
// ======================================

async function loadSales() {
    const table = document.getElementById("salesTableBody");
    if (!table) return;

    try {
        const sales = await getData("sales");
        const search = document.getElementById("salesSearch")?.value.toLowerCase() || "";
        const status = document.getElementById("salesStatusFilter")?.value || "";

        const filtered = sales.filter(sale =>
            (sale.customer.toLowerCase().includes(search) ||
             sale.medicine.toLowerCase().includes(search)) &&
            (!status || sale.status === status)
        );

        const revenue = sales.reduce((sum, sale) => sum + Number(sale.price || 0), 0);

        document.getElementById("totalTransactions").textContent = sales.length;
        document.getElementById("salesRevenue").textContent = money(revenue);
        document.getElementById("todaySales").textContent = sales.filter(
            sale => sale.date === new Date().toISOString().slice(0, 10)
        ).length;
        document.getElementById("salesCount").textContent = sales.length;

        table.innerHTML = filtered.map(sale => `
            <tr>
                <td>#${safe(sale.id)}</td>
                <td>${safe(sale.customer)}</td>
                <td>${safe(sale.medicine)}</td>
                <td>${safe(sale.quantity)}</td>
                <td>${money(sale.price)}</td>
                <td>${safe(sale.date)}</td>
                <td>${safe(sale.status)}</td>
            </tr>
        `).join("") || `<tr><td colspan="7">No sales found.</td></tr>`;

    } catch (error) {
        showError(error);
    }
}

async function fillSaleOptions() {
    try {
        const [customers, medicines] = await Promise.all([
            getData("customers"),
            getData("medicines")
        ]);

        const customerSelect = document.getElementById("saleCustomer");
        const medicineSelect = document.getElementById("saleMedicine");

        if (customerSelect) {
            customerSelect.innerHTML = customers.map(customer =>
                `<option value="${safe(customer.name)}">${safe(customer.name)}</option>`
            ).join("");
        }

        if (medicineSelect) {
            medicineSelect.innerHTML = medicines.map(medicine =>
                `<option value="${safe(medicine.name)}" data-price="${Number(medicine.price)}">${safe(medicine.name)}</option>`
            ).join("");

            updateSaleTotal();
        }
    } catch (error) {
        showError(error);
    }
}

function updateSaleTotal() {
    const medicine = document.getElementById("saleMedicine");
    const quantity = document.getElementById("saleQuantity");
    const price = document.getElementById("salePrice");
    const total = document.getElementById("saleTotal");

    if (!medicine || !quantity || !price || !total) return;

    const selected = medicine.options[medicine.selectedIndex];
    const unitPrice = Number(selected?.dataset.price || 0);

    price.value = unitPrice;
    total.value = unitPrice * Number(quantity.value || 0);
}

document.getElementById("addSaleBtn")?.addEventListener("click", async () => {
    document.getElementById("saleForm").reset();
    await fillSaleOptions();
    updateSaleTotal();
    openModal("saleModal");
});

document.getElementById("closeSaleModal")?.addEventListener("click", () => closeModal("saleModal"));
document.getElementById("cancelSaleBtn")?.addEventListener("click", () => closeModal("saleModal"));

document.getElementById("saleMedicine")?.addEventListener("change", updateSaleTotal);
document.getElementById("saleQuantity")?.addEventListener("input", updateSaleTotal);

document.getElementById("saleForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const medicineName = document.getElementById("saleMedicine").value;
    const quantity = Number(document.getElementById("saleQuantity").value);

    try {
        const medicines = await getData("medicines");
        const medicine = medicines.find(item => item.name === medicineName);

        if (!medicine || quantity < 1 || quantity > Number(medicine.quantity)) {
            alert("Please check the medicine and available sample stock quantity.");
            return;
        }

        const total = Number(medicine.price) * quantity;

        const sale = {
            customer: document.getElementById("saleCustomer").value,
            medicine: medicineName,
            quantity,
            price: total,
            date: new Date().toISOString().slice(0, 10),
            status: document.getElementById("salePaymentStatus").value
        };

        await saveData("sales", sale);

        // Update the sample inventory count
        await saveData("medicines", {
            ...medicine,
            quantity: Number(medicine.quantity) - quantity
        }, medicine.id);

        closeModal("saleModal");
        loadSales();
        loadDashboard();

    } catch (error) {
        showError(error);
    }
});

document.getElementById("salesSearch")?.addEventListener("input", loadSales);
document.getElementById("salesStatusFilter")?.addEventListener("change", loadSales);

// ======================================
// ORDERS
// ======================================

async function loadOrders() {
    const table = document.getElementById("ordersTableBody");
    if (!table) return;

    try {
        const orders = await getData("orders");
        const search = document.getElementById("orderSearch")?.value.toLowerCase() || "";
        const status = document.getElementById("orderStatusFilter")?.value || "";

        const filtered = orders.filter(order =>
            (order.customer.toLowerCase().includes(search) ||
             order.medicine.toLowerCase().includes(search)) &&
            (!status || order.status === status)
        );

        // Update the visible orders count
        const orderCount = document.getElementById("orderCount");
        if (orderCount) {
            orderCount.textContent = filtered.length;
        }

        document.getElementById("totalOrders").textContent = orders.length;
        document.getElementById("pendingOrders").textContent =
            orders.filter(order => order.status === "Pending").length;
        document.getElementById("completedOrders").textContent =
            orders.filter(order => order.status === "Completed").length;

        table.innerHTML = filtered.map(order => `
            <tr>
                <td>#${safe(order.id)}</td>
                <td>${safe(order.customer)}</td>
                <td>${safe(order.medicine)}</td>
                <td>${safe(order.quantity)}</td>
                <td>${money(order.total)}</td>
                <td>${safe(order.date)}</td>
                <td>${safe(order.status)}</td>
                <td>
                    <button class="secondary-btn" onclick="editOrder('${safe(order.id)}')">Edit</button>
                    <button class="secondary-btn" onclick="removeOrder('${safe(order.id)}')">Delete</button>
                </td>
            </tr>
        `).join("") || `<tr><td colspan="8">No orders found.</td></tr>`;

    } catch (error) {
        showError(error);
    }
}

document.getElementById("addOrderBtn")?.addEventListener("click", () => {
    document.getElementById("orderForm").reset();
    document.getElementById("orderId").value = "";
    document.getElementById("orderModalTitle").textContent = "Add New Order";
    openModal("orderModal");
});

document.getElementById("closeOrderModal")?.addEventListener("click", () => closeModal("orderModal"));
document.getElementById("cancelOrderBtn")?.addEventListener("click", () => closeModal("orderModal"));

document.getElementById("orderForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.getElementById("orderId").value;

    const order = {
        customer: document.getElementById("orderCustomer").value.trim(),
        medicine: document.getElementById("orderMedicine").value.trim(),
        quantity: Number(document.getElementById("orderQuantity").value),
        total: Number(document.getElementById("orderTotal").value),
        date: document.getElementById("orderDate").value,
        status: document.getElementById("orderStatus").value
    };

    try {
        await saveData("orders", order, id || null);
        closeModal("orderModal");
        loadOrders();
    } catch (error) {
        showError(error);
    }
});

async function editOrder(id) {
    try {
        const order = (await getData("orders")).find(item => String(item.id) === String(id));
        if (!order) return;

        document.getElementById("orderId").value = order.id;
        document.getElementById("orderCustomer").value = order.customer;
        document.getElementById("orderMedicine").value = order.medicine;
        document.getElementById("orderQuantity").value = order.quantity;
        document.getElementById("orderTotal").value = order.total;
        document.getElementById("orderDate").value = order.date;
        document.getElementById("orderStatus").value = order.status;
        document.getElementById("orderModalTitle").textContent = "Edit Order";

        openModal("orderModal");
    } catch (error) {
        showError(error);
    }
}

async function removeOrder(id) {
    if (!confirm("Are you sure you want to delete this order?")) return;

    try {
        await deleteData("orders", id);
        loadOrders();
    } catch (error) {
        showError(error);
    }
}

document.getElementById("orderSearch")?.addEventListener("input", loadOrders);
document.getElementById("orderStatusFilter")?.addEventListener("change", loadOrders);

// ======================================
// STOCK
// ======================================

async function loadStock() {
    const table = document.getElementById("stockTableBody");
    if (!table) return;

    try {
        const medicines = await getData("medicines");

        const search = document.getElementById("stockSearch")?.value.toLowerCase() || "";
        const filter = document.getElementById("stockFilter")?.value || "";

        const totalUnits = medicines.reduce(
            (sum, item) => sum + Number(item.quantity), 0
        );

        const low = medicines.filter(
            item => Number(item.quantity) > 0 && Number(item.quantity) <= 20
        );

        const out = medicines.filter(item => Number(item.quantity) === 0);

        document.getElementById("stockMedicineTypes").textContent = medicines.length;
        document.getElementById("totalStockUnits").textContent = totalUnits;
        document.getElementById("lowStockCount").textContent = low.length;
        document.getElementById("outOfStockCount").textContent = out.length;

        const filtered = medicines.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(search);

            let matchesFilter = true;

            if (filter === "available") matchesFilter = Number(item.quantity) > 20;
            if (filter === "low") matchesFilter =
                Number(item.quantity) > 0 && Number(item.quantity) <= 20;
            if (filter === "out") matchesFilter = Number(item.quantity) === 0;

            return matchesSearch && matchesFilter;
        });

        table.innerHTML = filtered.map(item => {
            let status = "Available";

            if (Number(item.quantity) === 0) status = "Out of Stock";
            else if (Number(item.quantity) <= 20) status = "Low Stock";

            return `
                <tr>
                    <td>${safe(item.id)}</td>
                    <td>${safe(item.name)}</td>
                    <td>${safe(item.category)}</td>
                    <td>${safe(item.quantity)}</td>
                    <td>${money(item.price)}</td>
                    <td>${status}</td>
                </tr>
            `;
        }).join("") || `<tr><td colspan="6">No stock records found.</td></tr>`;

    } catch (error) {
        showError(error);
    }
}

document.getElementById("stockSearch")?.addEventListener("input", loadStock);
document.getElementById("stockFilter")?.addEventListener("change", loadStock);

// ======================================
// START THE CORRECT PAGE
// ======================================

loadDashboard();
loadMedicines();
loadCustomers();
loadSales();
loadOrders();
loadStock();
