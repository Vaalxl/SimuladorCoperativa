document.addEventListener('DOMContentLoaded', function() {
    // Verificar autenticación
    if (localStorage.getItem('isAuthenticated') !== 'true') {
        window.location.href = '../index.html';
        return;
    }

    // Elementos del DOM
    const usernameElement = document.getElementById('username');
    const transactionsTableBody = document.getElementById('transactionsTableBody');
    const filterBtn = document.getElementById('filterBtn');
    const filterModal = document.getElementById('filterModal');
    const closeModal = document.querySelector('.close');
    const applyFilter = document.getElementById('applyFilter');

    // Event listeners para el modal
    filterBtn.addEventListener('click', function() {
        filterModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        setTimeout(() => filterModal.classList.add('active'), 10);
    });

    // Event listener para el botón Regresar
    const btnRegresar = document.getElementById('btnRegresar');
    if (btnRegresar) {
        btnRegresar.addEventListener('click', function() {
            window.location.href = 'dashboard.html';
        });
    }

    const closeFilterBtn = document.getElementById('closeFilterBtn');
    closeFilterBtn.addEventListener('click', function() {
        filterModal.classList.remove('active');
        setTimeout(() => {
            filterModal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }, 300);
    });

    filterModal.addEventListener('click', function(e) {
        if (e.target === filterModal) {
            closeFilterBtn.click();
        }
    });
    const startDate = document.getElementById('startDate');
    const endDate = document.getElementById('endDate');
    const accountSelect = document.getElementById('accountSelect');
    const movementTypeSelect = document.getElementById('movementType');
    const activeFilters = document.getElementById('activeFilters');
    const downloadPdf = document.getElementById('downloadPdf');
    const logoutButton = document.getElementById('logout');

    // Función para desmarcar los radio buttons cuando se hace click en los campos de fecha
    const clearQuickDateRadios = () => {
        const radioButtons = document.querySelectorAll('input[name="quickDate"]');
        radioButtons.forEach(radio => radio.checked = false);
    };

    // Event listeners para los campos de fecha
    startDate.addEventListener('click', clearQuickDateRadios);
    endDate.addEventListener('click', clearQuickDateRadios);
    
    // Verificar elementos críticos
    if (!transactionsTableBody || !filterModal || !accountSelect || !movementTypeSelect) {
        console.error('Elementos críticos no encontrados');
        return;
    }

    // Función para establecer el rango de fechas inicial
    function setInitialDateRange() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.transactions || currentUser.transactions.length === 0) {
            const today = new Date();
            const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            startDate.value = firstDayOfMonth.toISOString().split('T')[0];
            endDate.value = today.toISOString().split('T')[0];
            return;
        }

        // Ordenar transacciones por fecha
        const sortedTransactions = [...currentUser.transactions].sort((a, b) => 
            new Date(a.date) - new Date(b.date)
        );

        // Obtener primera y última fecha
        const firstDate = new Date(sortedTransactions[0].date);
        const lastDate = new Date(sortedTransactions[sortedTransactions.length - 1].date);

        // Establecer los valores en los inputs
        startDate.value = firstDate.toISOString().split('T')[0];
        endDate.value = lastDate.toISOString().split('T')[0];
    }

    // Establecer rango de fechas inicial
    setInitialDateRange();
    
    // Obtener la cuenta seleccionada del dashboard
    const selectedAccount = sessionStorage.getItem('selectedAccount') || '1';

    // Mostrar nombre de usuario
    usernameElement.textContent = `${localStorage.getItem('username')}`;

    // Restaurar el estado del menú si es necesario
    if (sessionStorage.getItem('sidebarActive') === 'true') {
        const sidebar = document.querySelector('.sidebar');
        const mainContent = document.querySelector('.main-content');
        if (sidebar && mainContent) {
            sidebar.classList.add('active');
            mainContent.classList.add('sidebar-active');
        }
    }

    // Inicializar la vista
    function initializeView() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.accounts) {
            console.error('No se encontraron datos del usuario');
            return;
        }

        // Cargar cuentas en el selector (sin la opción de todas las cuentas)
        accountSelect.innerHTML = '';
        currentUser.accounts.forEach(account => {
            accountSelect.innerHTML += `
                <option value="${account.number}">${account.type} - ${account.number}</option>
            `;
        });

        // Determinar la cuenta a mostrar
        let selectedAccountNumber;
        const dashboardAccount = sessionStorage.getItem('selectedAccount');
        
        if (dashboardAccount) {
            accountSelect.value = dashboardAccount;
            selectedAccountNumber = dashboardAccount;
        } else if (currentUser.accounts.length > 0) {
            const firstAccount = currentUser.accounts[0];
            accountSelect.value = firstAccount.number;
            selectedAccountNumber = firstAccount.number;
        }

        // Actualizar toda la información del encabezado
        updateHeaderInfo(
            selectedAccountNumber,
            { start: startDate.value, end: endDate.value },
            movementTypeSelect.value
        );

        // Mostrar transacciones iniciales
        displayFilteredTransactions();
    }

    // Inicializar la vista
    initializeView();

    // Escuchar eventos de actualización de transacciones
    document.addEventListener('transactionUpdated', function(event) {
        // Recargar los datos
        const updatedUser = JSON.parse(localStorage.getItem('currentUser'));
        if (updatedUser && updatedUser.accounts) {
            // Actualizar la información del encabezado
            updateHeaderInfo(
                accountSelect.value,
                { start: startDate.value, end: endDate.value },
                movementTypeSelect.value
            );
            // Mostrar transacciones actualizadas
            displayFilteredTransactions();
        }
    });

    // Función para generar el HTML de una transacción
    function generateTransactionHtml(transaction) {
        const dateObj = new Date(transaction.date);
        // Formatear fecha y hora manualmente
        const formatDate = (date) => {
            const day = date.getDate().toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            const hours = date.getHours().toString().padStart(2, '0');
            const minutes = date.getMinutes().toString().padStart(2, '0');
            return `${day}/${month}/${year} ${hours}:${minutes}`;
        };
        const dateTimeStr = formatDate(dateObj);
        const isDebit = transaction.amount < 0;

        let transactionType;
        let description = transaction.description;
        
        if (transaction.type === 'transfer') {
            transactionType = 'Transferencia';
            if (transaction.targetAccount) {
                // Si es un pago con tarjeta, mostrar "No Tarjeta" en lugar de "Cuenta destino"
                const accountLabel = transaction.cardPayment ? 'No Tarjeta' : 'Cuenta destino';
                description = `${description}<br><small>${accountLabel}: ${transaction.targetAccount}</small>`;
                if (transaction.beneficiaryName) {
                    description += `<br><small>Beneficiario: ${transaction.beneficiaryName}</small>`;
                }
            }
        } else {
            transactionType = isDebit ? 'Nota de débito' : 'Nota de crédito';
        }

        return `
            <td>${transaction.reference || `TRX-${transaction.id}`}</td>
            <td>${dateTimeStr}</td>
            <td>${transactionType}</td>
            <td>${description}</td>
            <td style="text-align: center">
                <span style="font-size: 1.5em; color: ${isDebit ? '#e74c3c' : '#2ecc71'}">
                    ${isDebit ? '↓' : '↑'}
                </span>
            </td>
            <td class="${isDebit ? 'negative' : 'positive'}">
                ${isDebit ? '-' : '+'}$${Math.abs(transaction.amount).toFixed(2)}
            </td>
            <td class="${isDebit ? 'negative' : 'positive'}">
                $${transaction.balance.toFixed(2)}
            </td>
        `;
    }

    // Función para renderizar las transacciones en la tabla
    function renderTransactions(transactions) {
        if (!transactions || transactions.length === 0) {
            transactionsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        No se encontraron transacciones para los filtros seleccionados
                    </td>
                </tr>`;
            return;
        }

        // Limpiar la tabla
        transactionsTableBody.innerHTML = '';
        transactions.forEach(transaction => {
            const row = document.createElement('tr');
            row.innerHTML = generateTransactionHtml(transaction);
            transactionsTableBody.appendChild(row);
        });

        // Cerrar el modal de filtros
        filterModal.style.display = 'none';

        // Actualizar texto de filtros activos
        const accountText = accountSelect.options[accountSelect.selectedIndex].text;
        const typeText = {
            'all': 'Todos los movimientos',
            'credit': 'Solo créditos',
            'debit': 'Solo débitos'
        }[movementType];

        activeFilters.innerHTML = `
            <div class="filter-item">
                <strong>Cuenta:</strong> ${accountText}
            </div>
            <div class="filter-item">
                <strong>Tipo:</strong> ${typeText}
            </div>
            <div class="filter-item">
                <strong>Desde:</strong> ${startDate.value}
            </div>
            <div class="filter-item">
                <strong>Hasta:</strong> ${endDate.value}
            </div>
        `;
    }

    // Función para actualizar toda la información del encabezado
    function updateHeaderInfo(accountNumber, dateRange, movementType) {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.accounts) return;

        // Actualizar información de la cuenta
        const account = currentUser.accounts.find(acc => acc.number === accountNumber);
        if (account) {
            document.getElementById('accountType').textContent = account.type;
            document.getElementById('accountNumber').textContent = account.number;
        }

        // Actualizar rango de fechas
        // Ajustamos las fechas para mostrarlas correctamente
        const startDate = new Date(dateRange.start + 'T00:00:00');
        const endDate = new Date(dateRange.end + 'T00:00:00');
        
        // Formatear las fechas manualmente para evitar problemas con zonas horarias
        const formatDate = (date) => {
            const day = date.getDate().toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
        };
        
        // Actualizar los elementos de fecha en el encabezado
        document.getElementById('currentStartDate').textContent = formatDate(startDate);
        document.getElementById('currentEndDate').textContent = formatDate(endDate);
        
        if (document.getElementById('dateRange')) {
            document.getElementById('dateRange').textContent = 
                `Período: ${startDateStr} al ${endDateStr}`;
        }

        // Actualizar tipo de movimiento
        const movementTypeText = {
            'all': 'Todos los movimientos',
            'credit': 'Créditos',
            'debit': 'Débitos'
        }[movementType];
        
        if (document.getElementById('currentMovementType')) {
            document.getElementById('currentMovementType').textContent = 
                `${movementTypeText}`;
        }
    }

    function displayFilteredTransactions() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.transactions) {
            console.error('No se encontraron transacciones');
            return;
        }

        // Obtener valores de los filtros
        const selectedAccount = accountSelect.value;
        const selectedType = movementTypeSelect.value;
        const startDateTime = startDate.value ? new Date(startDate.value + 'T00:00:00') : null;
        const endDateTime = endDate.value ? new Date(endDate.value + 'T23:59:59') : null;

        // Filtrar transacciones
        let filteredTransactions = currentUser.transactions.filter(transaction => {
            const transactionDate = new Date(transaction.date);
            
            // Filtrar por fecha
            if (startDateTime && endDateTime) {
                if (transactionDate < startDateTime || transactionDate > endDateTime) {
                    return false;
                }
            }
            
            // Filtrar por cuenta
            if (selectedAccount !== 'all') {
                const isAccountRelated = 
                    transaction.sourceAccount === selectedAccount || 
                    transaction.targetAccount === selectedAccount;
                if (!isAccountRelated) {
                    return false;
                }
            }
            
            // Filtrar por tipo de movimiento
            if (selectedType !== 'all') {
                const isDebit = transaction.amount < 0;
                if (selectedType === 'debit' && !isDebit) {
                    return false;
                }
                if (selectedType === 'credit' && isDebit) {
                    return false;
                }
            }
            
            return true;
        });

        // Ordenar por fecha (más recientes primero)
        filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Mostrar resultados
        if (!filteredTransactions.length) {
            transactionsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        No hay transacciones disponibles para los filtros seleccionados
                    </td>
                </tr>`;
            return;
        }

        // Limpiar y llenar la tabla
        transactionsTableBody.innerHTML = '';
        filteredTransactions.forEach(transaction => {
            const row = document.createElement('tr');
            const dateObj = new Date(transaction.date);
            const dateTimeStr = dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString();
            const isDebit = transaction.amount < 0;
            
            row.innerHTML = `
                <td>${transaction.reference || `TRX-${transaction.id}`}</td>
                <td>${dateTimeStr}</td>
                <td>${isDebit ? 'Nota de débito' : 'Nota de crédito'}</td>
                <td>${transaction.description}</td>
                <td style="text-align: center">
                    <span style="font-size: 1.5em; color: ${isDebit ? '#e74c3c' : '#2ecc71'}">
                        ${isDebit ? '↓' : '↑'}
                    </span>
                </td>
                <td class="${isDebit ? 'negative' : 'positive'}">
                    ${isDebit ? '-' : '+'}$${Math.abs(transaction.amount).toFixed(2)}
                </td>
                <td class="${isDebit ? 'negative' : 'positive'}">
                    $${transaction.balance.toFixed(2)}
                </td>
            `;
            transactionsTableBody.appendChild(row);
        });
    }

    // Función para actualizar la información de la cuenta
    function updateAccountInfo(accountId) {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.accounts) {
            console.error('No se encontraron datos de cuentas');
            return;
        }

        const account = currentUser.accounts.find(acc => acc.number === accountId || acc.id === accountId);
        if (!account) {
            console.error('No se encontró la cuenta:', accountId);
            return;
        }

        document.getElementById('accountType').textContent = account.type;
        document.getElementById('accountNumber').textContent = `**** ${account.number.slice(-4)}`;
    }

    // Función para obtener fechas según el período seleccionado
    function getDateRangeFromPeriod(period) {
        const today = new Date();
        let start = new Date(today);
        let end = new Date(today);

        switch (period) {
            case 'all':
                const currentUser = JSON.parse(localStorage.getItem('currentUser'));
                if (currentUser && currentUser.transactions && currentUser.transactions.length > 0) {
                    // Ordenar transacciones por fecha
                    const sortedTransactions = [...currentUser.transactions].sort((a, b) => 
                        new Date(a.date) - new Date(b.date)
                    );
                    // Obtener primera y última fecha
                    start = new Date(sortedTransactions[0].date);
                    end = new Date(sortedTransactions[sortedTransactions.length - 1].date);
                }
                break;
            case 'today':
                // Mantener la fecha actual para inicio y fin
                break;
            case 'yesterday':
                start.setDate(today.getDate() - 1);
                end = new Date(start);
                break;
            case 'lastMonth':
                start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                end = new Date(today.getFullYear(), today.getMonth(), 0);
                break;
        }

        // Actualizar los campos de fecha sin aplicar filtros automáticamente
        startDate.value = start.toISOString().split('T')[0];
        endDate.value = end.toISOString().split('T')[0];
    }

    // Filtrar y mostrar transacciones
    function displayFilteredTransactions() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.transactions) {
            transactionsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">No hay transacciones disponibles</td>
                </tr>`;
            return;
        }

        // Obtener valores de los filtros
        const selectedAccount = accountSelect.value;
        const selectedType = movementTypeSelect.value;
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;

        // Convertir fechas a objetos Date para comparación
        const startDateTime = new Date(startDate + 'T00:00:00');
        const endDateTime = new Date(endDate + 'T23:59:59');

        // Filtrar transacciones
        let filteredTransactions = currentUser.transactions.filter(transaction => {
            const transactionDate = new Date(transaction.date);
            
            // Filtrar por fecha
            if (transactionDate < startDateTime || transactionDate > endDateTime) {
                return false;
            }

            // Filtrar por cuenta
            if (selectedAccount !== 'all') {
                const isAccountRelated = 
                    transaction.sourceAccount === selectedAccount || 
                    transaction.targetAccount === selectedAccount;
                if (!isAccountRelated) {
                    return false;
                }
            }

            // Filtrar por tipo (crédito/débito)
            if (selectedType !== 'all') {
                const isDebit = transaction.amount < 0;
                if ((selectedType === 'debit' && !isDebit) || 
                    (selectedType === 'credit' && isDebit)) {
                    return false;
                }
            }

            return true;
        });

        // Ordenar por fecha (más recientes primero)
        filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Mostrar resultados
        if (filteredTransactions.length === 0) {
            transactionsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        No se encontraron transacciones para los filtros seleccionados
                    </td>
                </tr>`;
            return;
        }

        // Renderizar transacciones filtradas
        transactionsTableBody.innerHTML = '';
        filteredTransactions.forEach(transaction => {
            const dateObj = new Date(transaction.date);
            const dateTimeStr = dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString();
            const isDebit = transaction.amount < 0;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${transaction.reference || `TRX-${transaction.id}`}</td>
                <td>${dateTimeStr}</td>
                <td>${isDebit ? 'Nota de débito' : 'Nota de crédito'}</td>
                <td>${transaction.description}</td>
                <td style="text-align: center">
                    <span style="font-size: 1.5em; color: ${isDebit ? '#e74c3c' : '#2ecc71'}">
                        ${isDebit ? '↓' : '↑'}
                    </span>
                </td>
                <td class="${isDebit ? 'negative' : 'positive'}">
                    ${isDebit ? '-' : '+'}$${Math.abs(transaction.amount).toFixed(2)}
                </td>
                <td style="color: black">
                    $${transaction.balance.toFixed(2)}
                </td>
            `;
            transactionsTableBody.appendChild(row);
        });
    }

    // Mostrar modal
    filterBtn.addEventListener('click', function() {
        filterModal.style.display = 'block';
    });

    // Cerrar modal al hacer clic fuera
    window.addEventListener('click', function(event) {
        if (event.target == filterModal) {
            filterModal.style.display = 'none';
        }
    });

    // Manejar cambios en los checkboxes de fecha rápida
    document.querySelectorAll('input[name="quickDate"]').forEach(checkbox => {
        checkbox.addEventListener('change', function(e) {
            if (this.checked) {
                // Desmarcar otros checkboxes
                document.querySelectorAll('input[name="quickDate"]').forEach(cb => {
                    if (cb !== this) cb.checked = false;
                });

                const { start, end } = getDateRangeFromPeriod(this.value);
                startDate.value = start.toISOString().split('T')[0];
                endDate.value = end.toISOString().split('T')[0];
            }
        });
    });

    // Aplicar filtros
    applyFilter.addEventListener('click', function() {
        try {
            // Validar fechas
            const start = new Date(startDate.value);
            const end = new Date(endDate.value);
            
            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                throw new Error('Fechas inválidas');
            }
            
            if (end < start) {
                throw new Error('La fecha final debe ser posterior a la fecha inicial');
            }

            const selectedAccount = accountSelect.value;
            const selectedType = movementTypeSelect.value;

            // Actualizar toda la información del encabezado
            updateHeaderInfo(
                selectedAccount,
                { start: startDate.value, end: endDate.value },
                selectedType
            );

            // Actualizar filtros activos
            if (activeFilters) {
                const accountText = accountSelect.options[accountSelect.selectedIndex].text;
                const typeText = {
                    'all': 'Todos los movimientos',
                    'credit': 'Solo créditos',
                    'debit': 'Solo débitos'
                }[selectedType];

                activeFilters.innerHTML = `
                    <div class="filter-item">
                        <strong>Cuenta:</strong> ${accountText}
                    </div>
                    <div class="filter-item">
                        <strong>Tipo:</strong> ${typeText}
                    </div>
                    <div class="filter-item">
                        <strong>Desde:</strong> ${startDate.value}
                    </div>
                    <div class="filter-item">
                        <strong>Hasta:</strong> ${endDate.value}
                    </div>
                `;
            }

            // Guardar cuenta seleccionada en sessionStorage
            sessionStorage.setItem('selectedAccount', selectedAccount);

            // Actualizar el encabezado con los nuevos filtros
            updateHeaderInfo(
                selectedAccount,
                { start: startDate.value, end: endDate.value },
                movementTypeSelect.value
            );

            // Aplicar filtros y mostrar resultados
            displayFilteredTransactions();
            
            // Cerrar modal
            filterModal.style.display = 'none';
            
        } catch (error) {
            console.error('Error al aplicar filtros:', error);
            alert('Error al aplicar filtros: ' + error.message);
        }
    });

    // Generar y mostrar PDF
    downloadPdf.addEventListener('click', async function() {
        if (!window.jspdf || !window.jspdf.jsPDF) {
            alert('Error: El generador de PDF no está cargado correctamente');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        try {
            // Cargar y agregar el logo
            const img = new Image();
            img.src = '../assets/logo-PDF.png';
            
            // Esperamos a que la imagen se cargue antes de continuar
            await new Promise((resolve, reject) => {
                img.onload = () => {
                    try {
                        doc.addImage(img, 'PNG', 10, 5, 80, 20);
                        resolve();
                    } catch (error) {
                        console.error('Error al agregar la imagen:', error);
                        resolve(); // Continuamos aunque falle la imagen
                    }
                };
                img.onerror = () => {
                    console.error('Error al cargar el logo');
                    resolve(); // Continuamos aunque falle la carga
                };
            });

            // Información de la cuenta en la esquina superior derecha
            const accountNumber = document.getElementById('accountNumber').textContent;
            const formattedAccount = accountNumber.replace(/(\d{4})/g, '$1-').slice(0, -1);
            doc.setFontSize(11);
            doc.setTextColor(52, 73, 94);
            // Alineamos con el logo (y=10 para la primera línea)
            doc.text(`Nro de Cuenta ${formattedAccount}`, doc.internal.pageSize.width - 20, 10, { align: 'right' });

            // Formatear fechas con mes en texto
            const formatDateWithMonth = (dateStr) => {
                const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
                const date = new Date(dateStr);
                const day = date.getDate().toString().padStart(2, '0');
                const month = months[date.getMonth()];
                const year = date.getFullYear();
                return `${day}/${month}/${year}`;
            };

            // Información del período debajo del número de cuenta (y=15 para la segunda línea)
            const startDateFormatted = formatDateWithMonth(startDate.value);
            const endDateFormatted = formatDateWithMonth(endDate.value);
            doc.setFontSize(11);
            doc.text(`Desde ${startDateFormatted} - Hasta ${endDateFormatted}`, doc.internal.pageSize.width - 20, 15, { align: 'right' });

        // Obtener las transacciones filtradas actuales
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.transactions) {
            alert('No hay transacciones disponibles');
            return;
        }

        // Obtener los valores actuales de los filtros
        const selectedAccount = accountSelect.value;
        const selectedType = movementTypeSelect.value;
        const startDateFilter = new Date(startDate.value + 'T00:00:00');
        const endDateFilter = new Date(endDate.value + 'T23:59:59');

        // Filtrar las transacciones usando los mismos criterios que en la tabla
        const filteredTransactions = currentUser.transactions.filter(transaction => {
            const transactionDate = new Date(transaction.date);
            
            // Filtrar por fecha
            if (transactionDate < startDateFilter || transactionDate > endDateFilter) {
                return false;
            }

            // Filtrar por cuenta
            if (selectedAccount !== 'all') {
                const isAccountRelated = 
                    transaction.sourceAccount === selectedAccount || 
                    transaction.targetAccount === selectedAccount;
                if (!isAccountRelated) {
                    return false;
                }
            }

            // Filtrar por tipo (crédito/débito)
            if (selectedType !== 'all') {
                const isDebit = transaction.amount < 0;
                if ((selectedType === 'debit' && !isDebit) || 
                    (selectedType === 'credit' && isDebit)) {
                    return false;
                }
            }

            return true;
        });

        // Ordenar por fecha (más recientes primero)
        const sortedTransactions = [...filteredTransactions].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        const tableData = sortedTransactions.map(transaction => {
            const dateObj = new Date(transaction.date);
            // Formatear fecha y hora manualmente para evitar problemas de zona horaria
            const formatDate = (date) => {
                const day = date.getDate().toString().padStart(2, '0');
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const year = date.getFullYear();
                const hours = date.getHours().toString().padStart(2, '0');
                const minutes = date.getMinutes().toString().padStart(2, '0');
                return `${day}/${month}/${year} ${hours}:${minutes}`;
            };
            
            const dateTimeStr = formatDate(dateObj);
            const isDebit = transaction.amount < 0;

            let transactionType;
            let description = transaction.description;

            if (transaction.type === 'transfer') {
                transactionType = 'Transferencia';
                if (transaction.targetAccount) {
                    // Si es un pago con tarjeta, mostrar "No Tarjeta" en lugar de "Cuenta destino"
                    const accountLabel = transaction.cardPayment ? 'No Tarjeta' : 'Cuenta destino';
                    description = `${description}\n${accountLabel}: ${transaction.targetAccount}`;
                    if (transaction.beneficiaryName) {
                        description += `\nBeneficiario: ${transaction.beneficiaryName}`;
                    }
                }
            } else {
                transactionType = isDebit ? 'Nota de débito' : 'Nota de crédito';
            }
            
            // Determinar si es NC o ND y los montos correspondientes
            const type = transaction.amount < 0 ? 'ND' : 'NC';
            const debitAmount = transaction.amount < 0 ? `$${Math.abs(transaction.amount).toFixed(2)}` : `$0.00`;
            const creditAmount = transaction.amount > 0 ? `$${Math.abs(transaction.amount).toFixed(2)}` : `$0.00`;

            return [
                transaction.reference || `TRX-${transaction.id}`,
                dateTimeStr,
                type,
                description,
                debitAmount,
                creditAmount,
                `$${transaction.balance.toFixed(2)}`
            ];
        });

        // Agregar leyenda explicativa
        doc.setFontSize(8);
        doc.setTextColor(128, 128, 128); // Color gris opaco
        doc.text('(NC) = NOTA DE CRÉDITO', 10, 50);
        doc.text('(ND) = NOTA DE DÉBITO', 10, 55);

        // Agregar tabla con estilo
        doc.autoTable({
            startY: 60, 
            margin: {top: 10, right: 10, bottom: 10, left: 10},
            head: [['REFERENCIA', 'FECHA', 'TIPO', 'CONCEPTO', 'DÉBITO', 'CRÉDITO', 'SALDO']],
            body: tableData,
            theme: 'grid',
            styles: {
                fontSize: 8,
                cellPadding: 2,
                overflow: 'linebreak',
                halign: 'left'
            },
            headStyles: {
                fillColor: [6, 95, 155],
                textColor: 255,
                fontSize: 9,
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [245, 245, 245]
            },
            columnStyles: {
                0: { cellWidth: 25 },  // Referencia
                1: { cellWidth: 35 },  // Fecha
                2: { cellWidth: 15 },  // Tipo
                3: { cellWidth: 50 },  // Descripción
                4: { cellWidth: 20 },  // Debitos
                5: { cellWidth: 20 },  // Créditos
                6: { cellWidth: 20 }   // Saldo
            },
            didParseCell: function(data) {
                // Centrar las flechas
                if (data.column.index === 4) {
                    data.cell.styles.halign = 'center';
                }
                // Alinear montos a la derecha
                if (data.column.index === 5 || data.column.index === 6) {
                    data.cell.styles.halign = 'right';
                }
            }
        });

            // Crear blob y URL del PDF
            const pdfBlob = doc.output('blob');
            const pdfUrl = URL.createObjectURL(pdfBlob);
            
            // Mostrar vista previa
            const modal = document.getElementById('pdfPreviewModal');
            const iframe = document.getElementById('pdfPreviewFrame');
            
            if (!modal || !iframe) {
                alert('Error: No se pueden encontrar los elementos de vista previa');
                return;
            }

            // Limpiar URL anterior si existe
            if (iframe.src) {
                URL.revokeObjectURL(iframe.src);
            }

            iframe.src = pdfUrl;
            modal.style.display = 'block';
            
            // Limpiar URL cuando se cierre el modal
            modal.addEventListener('hidden', function() {
                URL.revokeObjectURL(pdfUrl);
            }, { once: true });

            // Manejar cierre de vista previa
            const closeBtn = document.querySelector('.pdf-preview-close');
            if (closeBtn) {
                closeBtn.onclick = function() {
                    modal.style.display = 'none';
                };
            }

            // Cerrar al hacer clic fuera
            window.onclick = function(event) {
                if (event.target == modal) {
                    modal.style.display = 'none';
                }
            };
        } catch (error) {
            console.error('Error al generar el PDF:', error);
            alert('Error al generar el PDF. Por favor, intente nuevamente.');
        }
    });

    // Inicializar fechas y filtros
    function initializeFilters() {
        // Establecer la cuenta seleccionada en el selector
        const accountSelect = document.getElementById('accountSelect');
        accountSelect.value = selectedAccount;

        // Obtener la primera y última fecha de las transacciones
        const accountTransactions = transactionsByAccount[selectedAccount] || [];
        if (accountTransactions.length > 0) {
            const dates = accountTransactions.map(t => new Date(t.date));
            const firstDate = new Date(Math.min(...dates));
            const lastDate = new Date(Math.max(...dates));

            // Establecer fechas en el filtro
            document.getElementById('currentStartDate').textContent = firstDate.toISOString().split('T')[0];
            document.getElementById('currentEndDate').textContent = lastDate.toISOString().split('T')[0];
            document.getElementById('currentMovementType').textContent = 'Todos';

            // Establecer fechas en los campos de entrada
            startDate.value = firstDate.toISOString().split('T')[0];
            endDate.value = lastDate.toISOString().split('T')[0];
        }

        // Actualizar información de la cuenta
        updateAccountInfo(selectedAccount);
    }

    // Cargar transacciones iniciales y configurar filtros
    initializeFilters();
    loadTransactions(selectedAccount);
});
