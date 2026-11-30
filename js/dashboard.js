// Verificar autenticación al cargar la página
document.addEventListener('DOMContentLoaded', function() {
    if (!localStorage.getItem('isAuthenticated')) {
        window.location.replace('../index.html');
        return;
    }

    // Cargar datos del usuario
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || !currentUser.accounts) {
        console.error('No se encontraron datos del usuario o sus cuentas');
        localStorage.clear();
        window.location.replace('../index.html');
        return;
    }
    
    // Cargar las cuentas
    loadAccounts(currentUser.accounts);

    // Escuchar eventos de actualización de transacciones
    document.addEventListener('transactionUpdated', function(event) {
        // Recargar los datos del usuario
        const updatedUser = JSON.parse(localStorage.getItem('currentUser'));
        if (updatedUser && updatedUser.accounts) {
            loadAccounts(updatedUser.accounts);
            // Recargar la cuenta seleccionada
            const selectedAccount = sessionStorage.getItem('selectedAccount');
            if (selectedAccount) {
                selectAccount(selectedAccount);
            }
        }
    });
});

function loadAccounts(accounts) {
    if (!accounts || !Array.isArray(accounts)) {
        console.error('No hay cuentas disponibles');
        return;
    }

    const container = document.getElementById('accountsContainer');
    if (!container) {
        console.error('No se encontró el contenedor de cuentas');
        return;
    }

    // Limpiar el contenedor
    container.innerHTML = '';

    // Crear y añadir las tarjetas de cuenta
    accounts.forEach((account, index) => {
        // Crear la tarjeta
        const card = document.createElement('div');
        card.className = 'account-card';
        card.setAttribute('data-account-number', account.number);
        
        // Añadir el contenido de la tarjeta
        card.innerHTML = `
            <h3>${account.type}</h3>
            <div class="account-balance">$${account.balance.toFixed(2)}</div>
            <div class="account-number">${account.number}</div>
        `;
        
        // Agregar evento de clic
        card.addEventListener('click', () => selectAccount(account.number));
        
        // Agregar la tarjeta al contenedor
        container.appendChild(card);
        
        // Seleccionar la primera cuenta por defecto
        if (index === 0) {
            selectAccount(account.number);
        }
    });
}

function selectAccount(accountNumber) {
    // Obtener datos del usuario
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || !currentUser.accounts) {
        console.error('No se encontraron datos de usuario');
        return;
    }

    // Encontrar la cuenta seleccionada
    const selectedAccount = currentUser.accounts.find(acc => acc.number === accountNumber);
    if (!selectedAccount) {
        console.error('Cuenta no encontrada:', accountNumber);
        return;
    }

    // Actualizar selección visual
    const allCards = document.querySelectorAll('.account-card');
    allCards.forEach(card => {
        if (card.getAttribute('data-account-number') === accountNumber) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });

    // Actualizar detalles de la cuenta
    updateAccountDetails(selectedAccount);
    
    // Cargar transacciones de la cuenta
    loadTransactions(accountNumber);
    
    // Guardar selección en sessionStorage
    sessionStorage.setItem('selectedAccount', accountNumber);
}

function updateAccountDetails(account) {
    if (!account) {
        console.error('No se proporcionó una cuenta válida');
        return;
    }

    // Actualizar cada campo con los datos de la cuenta
    const fields = {
        'accountType': account.type,
        'accountNumber': account.number,
        'availableBalance': `$${account.balance.toFixed(2)}`,
        'accountingBalance': `$${account.balance.toFixed(2)}`
    };

    // Actualizar cada campo si existe
    for (const [id, value] of Object.entries(fields)) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        } else {
            console.error(`Elemento no encontrado: ${id}`);
        }
    }
}

function loadTransactions(accountNumber) {
    const transactionsList = document.getElementById('transactions-list');
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const transactions = currentUser.transactions || [];
    
    // Filtrar transacciones por cuenta
    const accountTransactions = transactions.filter(t => 
        t.sourceAccount === accountNumber || t.targetAccount === accountNumber
    );
    
    // Ordenar por fecha, más recientes primero
    accountTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Mostrar solo las 5 transacciones más recientes
    const recentTransactions = accountTransactions.slice(0, 5);
    
    transactionsList.innerHTML = '';
    
    if (recentTransactions.length === 0) {
        transactionsList.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center;">No hay transacciones recientes</td>
            </tr>
        `;
        return;
    }

    recentTransactions.forEach(transaction => {
        const row = document.createElement('tr');
        const dateObj = new Date(transaction.date);
        const dateStr = dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString();
        const isDebit = transaction.amount < 0;
        
        row.innerHTML = `
            <td>${dateStr}</td>
            <td>${transaction.description}</td>
            <td style="text-align: center">
                <span style="font-size: 1.5em; color: ${isDebit ? '#e74c3c' : '#2ecc71'}">
                    ${isDebit ? '↓' : '↑'}
                </span>
            </td>
            <td class="${isDebit ? 'negative' : 'positive'}">
                ${isDebit ? '-' : '+'}$${Math.abs(transaction.amount).toFixed(2)}
            </td>
        `;
        
        transactionsList.appendChild(row);
    });
}
