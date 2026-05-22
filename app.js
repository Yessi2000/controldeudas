// 1. Catálogo fijo de productos y precios de tu tienda
const products = [
    { name: "Zapatos Negros", price: 1200 },
    { name: "Playera Tipo Polo", price: 450 },
    { name: "Pantalón de Mezclilla", price: 800 },
    { name: "Vestido Casual", price: 950 },
    { name: "Tenis Deportivos", price: 1500 }
];

// 2. Cargar deudas guardadas en LocalStorage o iniciar con lista vacía si es la primera vez
let debts = JSON.parse(localStorage.getItem('debts_data')) || [];

// Al iniciar la app, cargamos todo el contenido visual
document.addEventListener("DOMContentLoaded", () => {
    initTabs();
    loadProductsDropdown();
    renderProductsCatalog();
    renderDebts();
    
    // Auto-rellenar precio cuando el usuario elija un producto
    document.getElementById("productName").addEventListener("change", (e) => {
        const selectedProd = products.find(p => p.name === e.target.value);
        document.getElementById("totalAmount").value = selectedProd ? selectedProd.price : "";
    });

    // Guardar nueva deuda al hacer clic en el botón
    document.getElementById("btn-save").addEventListener("click", registerDebt);
});

// 3. Sistema de navegación entre pestañas (Tabs)
function initTabs() {
    const navItems = document.querySelectorAll(".nav-item");
    const tabContents = document.querySelectorAll(".tab-content");

    navItems.forEach(item => {
        item.addEventListener("click", () => {
            // Quitar clase activa de todos los botones y secciones
            navItems.forEach(nav => nav.classList.remove("active"));
            tabContents.forEach(content => content.classList.remove("active"));

            // Activar la pestaña seleccionada
            item.classList.add("active");
            const targetTab = item.getAttribute("data-tab");
            document.getElementById(`tab-${targetTab}`).classList.add("active");
        });
    });
}

// 4. Cargar lista de productos en el menú desplegable del formulario
function loadProductsDropdown() {
    const select = document.getElementById("productName");
    products.forEach(p => {
        const option = document.createElement("option");
        option.value = p.name;
        option.textContent = `${p.name} ($${p.price})`;
        select.appendChild(option);
    });
}

// 5. Dibujar el Catálogo de Productos visualmente en su pestaña
function renderProductsCatalog() {
    const container = document.getElementById("productsContainer");
    container.innerHTML = ""; // Limpiar antes de rellenar

    products.forEach(p => {
        const card = document.createElement("div");
        card.className = "product-card";
        card.innerHTML = `
            <div class="product-icon">📦</div>
            <h4>${p.name}</h4>
            <p class="product-price">$${p.price}</p>
        `;
        container.appendChild(card);
    });
}

// 6. Registrar una nueva deuda en el sistema
function registerDebt() {
    const name = document.getElementById("clientName").value.trim();
    const whatsapp = document.getElementById("whatsappNumber").value.trim();
    const product = document.getElementById("productName").value;
    const total = parseFloat(document.getElementById("totalAmount").value);
    const dateInput = document.getElementById("dueDate").value;

    if (!name || !whatsapp || !product || isNaN(total) || !dateInput) {
        alert("Por favor, rellena todos los campos antes de guardar.");
        return;
    }

    // Estructura de la deuda
    const newDebt = {
        id: Date.now(), // Identificador único basado en tiempo
        clientName: name,
        whatsappNumber: whatsapp,
        productName: product,
        totalAmount: total,
        remainingAmount: total, // Al inicio, el saldo restante es igual al total
        dueDate: dateInput
    };

    debts.push(newDebt);
    saveToLocalStorage();
    renderDebts();

    // Limpiar campos del formulario para un nuevo registro
    document.getElementById("clientName").value = "";
    document.getElementById("whatsappNumber").value = "";
    document.getElementById("productName").value = "";
    document.getElementById("totalAmount").value = "";
    document.getElementById("dueDate").value = "";

    alert("¡Deuda registrada exitosamente en el historial!");
}

// 7. Dibujar las tarjetas de deudas en el historial con sus estados y cajas de abono
function renderDebts() {
    const container = document.getElementById("debtsContainer");
    container.innerHTML = ""; // Limpiar contenedor

    if (debts.length === 0) {
        container.innerHTML = `<p style="text-align:center; color:white; opacity:0.8; margin-top:20px;">No hay deudas registradas en este momento.</p>`;
        return;
    }

    const today = new Date().toISOString().split('T')[0];

    debts.forEach((debt, index) => {
        // Determinar el estado (Pagada, Vencida o Pendiente)
        let statusClass = "status-pending";
        let badgeClass = "badge-warning";
        let statusText = "Pendiente";

        if (debt.remainingAmount <= 0) {
            statusClass = "status-paid";
            badgeClass = "badge-success";
            statusText = "Pagado";
        } else if (today > debt.dueDate) {
            statusClass = "status-overdue";
            badgeClass = "badge-danger";
            statusText = "¡Vencida!";
        }

        // Formatear la fecha para que se vea amigable (DD/MM/AAAA)
        const dateParts = debt.dueDate.split('-');
        const formattedDate = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;

        const card = document.createElement("div");
        card.className = `debt-card ${statusClass}`;
        card.innerHTML = `
            <span class="badge ${badgeClass}">${statusText}</span>
            <h3>${debt.clientName}</h3>
            <p><strong>Producto:</strong> ${debt.productName}</p>
            <p><strong>Restante:</strong> <span class="balance">$${debt.remainingAmount}</span> / $${debt.totalAmount}</p>
            <p><strong>Vence:</strong> ${formattedDate}</p>

            ${debt.remainingAmount > 0 ? `
                <div class="abono-section">
                    <label style="color:#0f172a; font-size:11px; padding:0;">Registrar Abono ($)</label>
                    <div class="abono-control">
                        <input type="number" id="abono-input-${debt.id}" placeholder="Monto ej. 200" min="1">
                        <button class="btn-abono" onclick="applyAbono(${debt.id})">Abonar</button>
                    </div>
                </div>
            ` : ''}

            <div class="action-buttons">
                <button class="btn-whatsapp" onclick="sendWhatsAppNotification(${index})">
                    💬 Notificar por WhatsApp
                </button>
                <button class="btn-delete" onclick="deleteDebt(${index})" title="Eliminar Registro">🗑️</button>
            </div>
        `;
        container.appendChild(card);
    });
}

// 8. Aplicar abonos de forma dinámica
window.applyAbono = function(id) {
    const input = document.getElementById(`abono-input-${id}`);
    const amount = parseFloat(input.value);
    
    if (isNaN(amount) || amount <= 0) {
        alert("Introduce un monto de abono válido y mayor a cero.");
        return;
    }

    const debt = debts.find(d => d.id === id);

    if (amount > debt.remainingAmount) {
        alert(`El abono no puede ser mayor que el saldo restante ($${debt.remainingAmount}).`);
        return;
    }

    // Restar el abono del saldo restante
    debt.remainingAmount -= amount;
    
    saveToLocalStorage();
    renderDebts();
    alert("¡Abono registrado con éxito!");
};

// 9. Enviar recordatorio de cobro personalizado por WhatsApp
window.sendWhatsAppNotification = function(index) {
    const debt = debts[index];
    
    let message = "";
    if (debt.remainingAmount <= 0) {
        message = `¡Hola ${debt.clientName}! Te confirmamos que tu cuenta por el producto ${debt.productName} está totalmente liquidada. ¡Muchas gracias por tu pago!`;
    } else {
        message = `¡Hola ${debt.clientName}! Te recordamos que tienes un saldo pendiente de $${debt.remainingAmount} por tu compra de ${debt.productName}. Agradecemos tu puntualidad con el pago antes de la fecha límite.`;
    }

    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${debt.whatsappNumber}?text=${encodedMessage}`;
    window.open(url, '_blank');
};

// 10. Eliminar registros del historial
window.deleteDebt = function(index) {
    if (confirm("¿Estás seguro de que deseas eliminar permanentemente este registro del historial?")) {
        debts.splice(index, 1);
        saveToLocalStorage();
        renderDebts();
    }
};

// 11. Guardar deudas de forma segura en LocalStorage
function saveToLocalStorage() {
    localStorage.setItem('debts_data', JSON.stringify(debts));
}