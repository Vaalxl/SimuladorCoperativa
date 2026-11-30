// Cargar datos de cuentas del localStorage
function getAccountsData() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    return currentUser && currentUser.accounts ? currentUser.accounts : [];
}

// Variables globales
let currentService = null;

// Inicializar la página
document.addEventListener('DOMContentLoaded', function() {
    initializeServiceButtons();
    loadAccountCards();
    initializeFilters();
    initializeActionButtons();
});

// Inicializar botones de servicios
function initializeServiceButtons() {
    const serviceOptions = document.querySelectorAll('.service-option');
    
    serviceOptions.forEach(button => {
        button.addEventListener('click', function() {
            const serviceType = this.getAttribute('data-service');
            showServiceView(serviceType);
        });
    });
}

// Mostrar vista de servicio específico
function showServiceView(serviceType) {
    const serviceSelector = document.getElementById('serviceTypeSelector');
    const serviceViews = document.querySelectorAll('.service-content');
    const serviceOptions = document.querySelectorAll('.service-option');
    
    // Actualizar estado de botones
    serviceOptions.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-service="${serviceType}"]`).classList.add('active');
    
    // Ocultar selector con animación
    serviceSelector.classList.add('hidden');
    
    // Mostrar vista correspondiente después de la animación
    setTimeout(() => {
        serviceViews.forEach(view => {
            view.classList.remove('active');
        });
        
        let targetView;
        switch(serviceType) {
            case 'account-statement':
                targetView = document.getElementById('accountStatementView');
                currentService = 'account-statement';
                break;
            case 'quota-customization':
                targetView = document.getElementById('quotaCustomizationView');
                currentService = 'quota-customization';
                // Mostrar stepper y empezar en paso 0 (formulario)
                toggleQuotaStepper(true);
                updateQuotaStepper(0);
                break;
        }
        
        if (targetView) {
            targetView.classList.add('active');
            // Activar animación después de mostrar
            setTimeout(() => {
                targetView.style.opacity = '1';
                targetView.style.transform = 'translateY(0)';
            }, 50);
        }
    }, 300);
}

// Regresar a la vista principal
function backToServices() {
    const serviceSelector = document.getElementById('serviceTypeSelector');
    const serviceViews = document.querySelectorAll('.service-content');
    const serviceOptions = document.querySelectorAll('.service-option');
    
    // Ocultar vistas activas
    serviceViews.forEach(view => {
        view.style.opacity = '0';
        view.style.transform = 'translateY(20px)';
        setTimeout(() => {
            view.classList.remove('active');
        }, 300);
    });
    
    // Remover estado activo de botones
    serviceOptions.forEach(btn => btn.classList.remove('active'));
    
    // Mostrar selector después de la animación
    setTimeout(() => {
        serviceSelector.classList.remove('hidden');
        currentService = null;
        // Ocultar stepper al regresar a servicios principales
        toggleQuotaStepper(false);
    }, 300);
}

// Cargar tarjetas de cuentas (estructura igual al dashboard)
function loadAccountCards() {
    const accountsGrid = document.getElementById('accountsGrid');
    
    if (!accountsGrid) return;
    
    const accountsData = getAccountsData();
    if (!accountsData.length) {
        console.error('No se encontraron cuentas en localStorage');
        return;
    }
    
    accountsGrid.innerHTML = '';
    
    accountsData.forEach(account => {
        const accountCard = document.createElement('div');
        accountCard.className = 'account-card';
        accountCard.setAttribute('data-account-id', account.id);
        
        // Mostrar el número de cuenta completo sin censura
        const accountNumber = account.number;
        
        // Formatear el balance
        const formattedBalance = formatCurrency(account.balance);
        
        accountCard.innerHTML = `
            <div class="account-info">
                <div class="account-type">${account.type}</div>
                <div class="account-number">${accountNumber}</div>
            </div>
            <div class="balance-column">
                <div class="balance-label">Saldo</div>
                <div class="account-balance">${formattedBalance}</div>
            </div>
        `;
        
        // Agregar click handler para seleccionar cuenta
        accountCard.addEventListener('click', function() {
            // Remover selección previa
            document.querySelectorAll('.account-card').forEach(card => {
                card.classList.remove('selected');
            });
            
            // Agregar selección actual
            this.classList.add('selected');
            
            console.log('Cuenta seleccionada:', account);
            
            // Guardar cuenta seleccionada
            sessionStorage.setItem('selectedAccountForStatement', JSON.stringify(account));
        });
        
        accountsGrid.appendChild(accountCard);
    });
    
    // Seleccionar automáticamente la primera cuenta
    if (accountsData.length > 0) {
        const firstAccountCard = accountsGrid.querySelector('.account-card');
        if (firstAccountCard) {
            firstAccountCard.classList.add('selected');
            sessionStorage.setItem('selectedAccountForStatement', JSON.stringify(accountsData[0]));
            console.log('Primera cuenta seleccionada automáticamente:', accountsData[0]);
        }
    }
}

// Función para formatear moneda
function formatCurrency(amount) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

// Inicializar filtros
function initializeFilters() {
    initializeMiniCalendar();
}

// Variables para el calendario
let currentCalendarDate = new Date();
let selectedDate = new Date();

// Inicializar mini calendario
function initializeMiniCalendar() {
    const monthDisplay = document.getElementById('monthDisplay');
    const miniCalendar = document.getElementById('miniCalendar');
    const prevMonth = document.getElementById('prevMonth');
    const nextMonth = document.getElementById('nextMonth');
    
    if (!monthDisplay || !miniCalendar) return;
    
    // Mostrar/ocultar calendario al hacer clic en el display
    monthDisplay.addEventListener('click', function(e) {
        e.stopPropagation();
        const isVisible = miniCalendar.style.display === 'block';
        miniCalendar.style.display = isVisible ? 'none' : 'block';
        
        if (!isVisible) {
            renderCalendar();
        }
    });
    
    // Cerrar calendario al hacer clic fuera
    document.addEventListener('click', function(e) {
        if (!monthDisplay.contains(e.target) && !miniCalendar.contains(e.target)) {
            miniCalendar.style.display = 'none';
        }
    });
    
    // Navegación del calendario (por años)
    if (prevMonth) {
        prevMonth.addEventListener('click', function(e) {
            e.stopPropagation();
            currentCalendarDate.setFullYear(currentCalendarDate.getFullYear() - 1);
            renderCalendar();
            updateNavigationButtons();
        });
    }
    
    if (nextMonth) {
        nextMonth.addEventListener('click', function(e) {
            e.stopPropagation();
            const today = new Date();
            const currentYear = today.getFullYear();
            const nextYear = currentCalendarDate.getFullYear() + 1;
            
            // Solo permitir avanzar si el año siguiente no es futuro
            if (nextYear <= currentYear) {
                currentCalendarDate.setFullYear(nextYear);
                renderCalendar();
                updateNavigationButtons();
            }
        });
    }
    
    // Inicializar estado de botones de navegación
    updateNavigationButtons();
    
    // Inicializar con fecha actual
    updateMonthDisplay();
}

// Actualizar estado de botones de navegación
function updateNavigationButtons() {
    const nextButton = document.getElementById('nextMonth');
    if (!nextButton) return;
    
    const today = new Date();
    const currentYear = today.getFullYear();
    const calendarYear = currentCalendarDate.getFullYear();
    
    // Deshabilitar botón siguiente si estamos en el año actual
    if (calendarYear >= currentYear) {
        nextButton.style.opacity = '0.5';
        nextButton.style.cursor = 'not-allowed';
        nextButton.disabled = true;
    } else {
        nextButton.style.opacity = '1';
        nextButton.style.cursor = 'pointer';
        nextButton.disabled = false;
    }
}

// Renderizar calendario (solo selección de meses)
function renderCalendar() {
    const calendarMonth = document.getElementById('calendarMonth');
    const calendarGrid = document.getElementById('calendarGrid');
    
    if (!calendarMonth || !calendarGrid) return;
    
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    // Actualizar título del año
    calendarMonth.textContent = year;
    
    // Limpiar grid y elementos anteriores
    calendarGrid.innerHTML = '';
    const existingWeekdays = calendarGrid.parentNode.querySelector('.calendar-weekdays');
    if (existingWeekdays) {
        existingWeekdays.remove();
    }
    
    // Cambiar grid para mostrar meses (3x4)
    calendarGrid.style.gridTemplateColumns = 'repeat(3, 1fr)';
    calendarGrid.style.gap = '10px';
    
    // Nombres de los meses
    const monthNames = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    
    // Crear botones para cada mes
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    
    monthNames.forEach((monthName, monthIndex) => {
        const monthElement = document.createElement('div');
        monthElement.className = 'calendar-month-item';
        monthElement.textContent = monthName;
        
        // Verificar si el mes es futuro (después del mes y año actual)
        const isFutureMonth = (year > currentYear) || (year === currentYear && monthIndex > currentMonth);
        
        if (isFutureMonth) {
            monthElement.classList.add('disabled');
            monthElement.style.cursor = 'not-allowed';
        } else {
            // Verificar si es el mes seleccionado
            if (monthIndex === selectedDate.getMonth() && year === selectedDate.getFullYear()) {
                monthElement.classList.add('selected');
            }
            
            // Verificar si es el mes actual
            if (monthIndex === currentMonth && year === currentYear) {
                monthElement.classList.add('current');
            }
            
            // Agregar evento de click solo si no es futuro
            monthElement.addEventListener('click', function(e) {
                e.stopPropagation();
                selectedDate = new Date(year, monthIndex, 1);
                currentCalendarDate = new Date(year, monthIndex, 1);
                updateMonthDisplay();
                filterStatementsByMonth(selectedDate);
                document.getElementById('miniCalendar').style.display = 'none';
            });
        }
        
        calendarGrid.appendChild(monthElement);
    });
}



// Actualizar display del mes
function updateMonthDisplay() {
    const monthText = document.getElementById('monthText');
    if (!monthText) return;
    
    const monthNames = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    
    const month = monthNames[selectedDate.getMonth()];
    const year = selectedDate.getFullYear();
    monthText.textContent = `${month} ${year}`;
}

// Filtrar estados de cuenta por mes
function filterStatementsByMonth(selectedDate) {
    console.log('Filtrando estados de cuenta para:', selectedDate);
    
    const selectedAccount = sessionStorage.getItem('selectedAccountForStatement');
    if (!selectedAccount) {
        showNotification('Por favor, selecciona una cuenta primero.', 'warning');
        return;
    }
    
    const account = JSON.parse(selectedAccount);
    const monthYear = `${selectedDate.getMonth() + 1}/${selectedDate.getFullYear()}`;
    
    console.log(`Filtrando estado de cuenta de ${account.type} para ${monthYear}`);
    
    // Aquí normalmente harías una llamada al servidor para obtener
    // los estados de cuenta del mes seleccionado
    // Notificación removida según solicitud del usuario
}

// Inicializar botones de acción
function initializeActionButtons() {
    // Botón de regresar principal
    const backToServicesButton = document.getElementById('backToServices');
    if (backToServicesButton) {
        backToServicesButton.addEventListener('click', backToServices);
    }
    
    // Otros botones de regresar (para otras vistas)
    const otherBackButtons = document.querySelectorAll('.btn-back');
    otherBackButtons.forEach(button => {
        button.addEventListener('click', backToServices);
    });
    
    // Botón de descarga
    const downloadButton = document.getElementById('downloadAccountStatement');
    if (downloadButton) {
        downloadButton.addEventListener('click', downloadAccountStatement);
    }
}

// Descargar estado de cuenta
async function downloadAccountStatement() {
    const selectedAccountData = sessionStorage.getItem('selectedAccountForStatement');
    
    if (!selectedAccountData) {
        showNotification('Por favor, selecciona una cuenta primero.', 'warning');
        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('Error: El generador de PDF no está cargado correctamente');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const account = JSON.parse(selectedAccountData);
    
    try {
        // Mostrar indicador de descarga
        const downloadButton = document.getElementById('downloadAccountStatement');
        const originalText = downloadButton.innerHTML;
        
        downloadButton.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="animate-spin">
                <path d="M12,4V2A10,10 0 0,0 2,12H4A8,8 0 0,1 12,4Z"/>
            </svg>
            Descargando...
        `;
        downloadButton.disabled = true;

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
        const formattedAccount = account.number.replace(/(\d{4})/g, '$1-').slice(0, -1);
        doc.setFontSize(11);
        doc.setTextColor(52, 73, 94);
        doc.text(`Nro de Cuenta ${formattedAccount}`, doc.internal.pageSize.width - 20, 10, { align: 'right' });

        // Información del mes seleccionado
        const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
                       'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        const monthYear = `${months[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
        doc.text(`Estado de Cuenta - ${monthYear}`, doc.internal.pageSize.width - 20, 15, { align: 'right' });

        // Obtener las transacciones del usuario
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.transactions) {
            downloadButton.innerHTML = originalText;
            downloadButton.disabled = false;
            showNotification('No hay transacciones disponibles', 'warning');
            return;
        }

        // Filtrar transacciones por mes y cuenta seleccionada
        const startOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0, 23, 59, 59);

        const filteredTransactions = currentUser.transactions.filter(transaction => {
            const transactionDate = new Date(transaction.date);
            
            // Filtrar por mes
            if (transactionDate < startOfMonth || transactionDate > endOfMonth) {
                return false;
            }

            // Filtrar por cuenta seleccionada
            const isAccountRelated = 
                transaction.sourceAccount === account.number || 
                transaction.targetAccount === account.number;
            
            return isAccountRelated;
        });

        // Ordenar por fecha (más recientes primero)
        const sortedTransactions = [...filteredTransactions].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        // Preparar datos para la tabla (igual formato que transactions.js)
        // Usar el saldo real de cada transacción (transaction.balance) en lugar de calcularlo
        const tableData = sortedTransactions.map(transaction => {
            const dateObj = new Date(transaction.date);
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

        // Agregar leyenda explicativa (igual que transactions.js)
        doc.setFontSize(8);
        doc.setTextColor(128, 128, 128); // Color gris opaco
        doc.text('(NC) = NOTA DE CRÉDITO', 10, 50);
        doc.text('(ND) = NOTA DE DÉBITO', 10, 55);

        // Crear tabla con mismo estilo que transactions.js
        if (sortedTransactions.length > 0) {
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
                    // Centrar las columnas de tipo
                    if (data.column.index === 2) {
                        data.cell.styles.halign = 'center';
                    }
                    // Alinear montos a la derecha
                    if (data.column.index === 4 || data.column.index === 5 || data.column.index === 6) {
                        data.cell.styles.halign = 'right';
                    }
                }
            });
        } else {
            doc.setFontSize(12);
            doc.setTextColor(108, 117, 125);
            doc.text('No se encontraron transacciones para este período.', 20, 85);
        }

        // Generar el PDF como blob para vista previa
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
        
        // Restaurar botón
        downloadButton.innerHTML = originalText;
        downloadButton.disabled = false;
        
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
        console.error('Error al generar PDF:', error);
        downloadButton.innerHTML = originalText;
        downloadButton.disabled = false;
        showNotification('Error al generar el PDF: ' + error.message, 'error');
    }
}

// Mostrar notificaciones
function showNotification(message, type = 'info') {
    // Crear elemento de notificación
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    // Agregar estilos si no existen
    if (!document.querySelector('#notification-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                max-width: 400px;
                padding: 15px;
                border-radius: 8px;
                color: white;
                z-index: 1000;
                transform: translateX(100%);
                transition: transform 0.3s ease;
            }
            
            .notification.success {
                background: #28a745;
            }
            
            .notification.warning {
                background: #ffc107;
                color: #212529;
            }
            
            .notification.error {
                background: #dc3545;
            }
            
            .notification.info {
                background: var(--primary-color);
            }
            
            .notification-content {
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            
            .notification-close {
                background: none;
                border: none;
                color: inherit;
                font-size: 1.2rem;
                cursor: pointer;
                margin-left: 15px;
            }
            
            .animate-spin {
                animation: spin 1s linear infinite;
            }
            
            @keyframes spin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(styles);
    }
    
    // Agregar al documento
    document.body.appendChild(notification);
    
    // Mostrar con animación
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Manejar cierre
    const closeButton = notification.querySelector('.notification-close');
    closeButton.addEventListener('click', () => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            notification.remove();
        }, 300);
    });
    
    // Auto cerrar después de 5 segundos
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }
    }, 5000);
}

// Función para formatear números con comas (10,000.00)
function formatNumberInput(value) {
    if (!value) return '';
    
    // Convertir a número y luego formatear
    const number = parseFloat(value);
    if (isNaN(number)) return '';
    
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(number);
}

// Función para remover formato y obtener número puro
function parseFormattedNumber(formattedValue) {
    if (!formattedValue) return 0;
    // Remover comas y convertir a número
    return parseFloat(formattedValue.replace(/,/g, '')) || 0;
}

// Funciones para personalización de cupos
function initializeQuotaForm() {
    const form = document.querySelector('.quota-form');
    if (form) {
        form.addEventListener('submit', handleQuotaSubmit);
        loadCurrentQuotas();
    }
}

function loadCurrentQuotas() {
    // Cargar cupos actuales del localStorage (deben existir desde la inicialización)
    const savedQuotas = JSON.parse(localStorage.getItem('userQuotas')) || {};

    // Función para formatear números con comas
    const formatNumber = (value) => {
        const numericValue = parseFloat(value);
        if (isNaN(numericValue)) return '0.00';
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numericValue);
    };

    // Actualizar campos del formulario con formato
    document.getElementById('internal-daily').value = formatNumber(savedQuotas.internal.daily);
    document.getElementById('internal-weekly').value = formatNumber(savedQuotas.internal.weekly);
    document.getElementById('internal-monthly').value = formatNumber(savedQuotas.internal.monthly);
    
    document.getElementById('external-daily').value = formatNumber(savedQuotas.external.daily);
    document.getElementById('external-weekly').value = formatNumber(savedQuotas.external.weekly);
    document.getElementById('external-monthly').value = formatNumber(savedQuotas.external.monthly);

    // Actualizar labels con los montos actuales
    updateQuotaLabels(savedQuotas);
    
    // Agregar listeners para actualizar labels en tiempo real
    setupQuotaInputListeners();
}

function updateQuotaLabels(quotas) {
    // Función para formatear números con comas
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Actualizar labels de transferencias internas
    document.getElementById('internal-daily-label').textContent = 
        `Monto máximo (DIARIO) - $${formatCurrency(quotas.internal.daily)}`;
    document.getElementById('internal-weekly-label').textContent = 
        `Monto máximo (SEMANAL) - $${formatCurrency(quotas.internal.weekly)}`;
    document.getElementById('internal-monthly-label').textContent = 
        `Monto máximo (MENSUAL) - $${formatCurrency(quotas.internal.monthly)}`;

    // Actualizar labels de transferencias externas
    document.getElementById('external-daily-label').textContent = 
        `Monto máximo (DIARIO) - $${formatCurrency(quotas.external.daily)}`;
    document.getElementById('external-weekly-label').textContent = 
        `Monto máximo (SEMANAL) - $${formatCurrency(quotas.external.weekly)}`;
    document.getElementById('external-monthly-label').textContent = 
        `Monto máximo (MENSUAL) - $${formatCurrency(quotas.external.monthly)}`;
}

function setupQuotaInputListeners() {
    // Lista de inputs a configurar
    const quotaInputs = ['internal-daily', 'internal-weekly', 'internal-monthly', 'external-daily', 'external-weekly', 'external-monthly'];
    
    quotaInputs.forEach(inputId => {
        const input = document.getElementById(inputId);
        if (input) {
            // Validar entrada: solo números y punto decimal
            input.addEventListener('input', function(e) {
                // Permitir solo números, punto decimal
                let value = this.value.replace(/[^0-9.]/g, '');
                
                // Prevenir múltiples puntos decimales
                const parts = value.split('.');
                if (parts.length > 2) {
                    value = parts[0] + '.' + parts[1];
                }
                
                this.value = value;
            });
            
            // Formatear cuando el usuario sale del campo
            input.addEventListener('blur', function() {
                const rawValue = this.value.replace(/,/g, '').trim();
                const numericValue = parseFloat(rawValue);
                
                // Solo formatear si es un número válido
                if (rawValue !== '' && !isNaN(numericValue) && numericValue >= 0) {
                    this.value = new Intl.NumberFormat('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }).format(numericValue);
                }
            });
            
            // Mostrar sin formato cuando entra al campo
            input.addEventListener('focus', function() {
                const rawValue = this.value.replace(/,/g, '');
                if (!isNaN(parseFloat(rawValue))) {
                    this.value = rawValue;
                }
            });
        }
    });
}

function handleQuotaSubmit(event) {
    event.preventDefault();
    
    // Limpiar todos los errores visuales antes de validar
    clearAllFieldErrors();
    
    // Obtener valores del formulario (removiendo comas para parsear correctamente)
    const quotas = {
        internal: {
            daily: parseFloat(document.getElementById('internal-daily').value.replace(/,/g, '')) || 0,
            weekly: parseFloat(document.getElementById('internal-weekly').value.replace(/,/g, '')) || 0,
            monthly: parseFloat(document.getElementById('internal-monthly').value.replace(/,/g, '')) || 0
        },
        external: {
            daily: parseFloat(document.getElementById('external-daily').value.replace(/,/g, '')) || 0,
            weekly: parseFloat(document.getElementById('external-weekly').value.replace(/,/g, '')) || 0,
            monthly: parseFloat(document.getElementById('external-monthly').value.replace(/,/g, '')) || 0
        }
    };

    // Validaciones (solo para límites diarios que son funcionales)
    if (!validateDailyQuotas(quotas)) {
        return;
    }

    // Guardar datos temporalmente para el proceso de tres pasos
    sessionStorage.setItem('tempQuotaData', JSON.stringify(quotas));
    
    // Mostrar vista de seguridad
    showQuotaSecurityView();
}

function validateDailyQuotas(quotas) {
    // Validar que los límites diarios sean positivos (estos son los únicos funcionales)
    if (quotas.internal.daily <= 0) {
        return false;
    }
    
    if (quotas.external.daily <= 0) {
        return false;
    }

    // Validar que todos los campos tengan valores (para la UI, aunque no sean funcionales)
    for (const type in quotas) {
        for (const period in quotas[type]) {
            if (quotas[type][period] <= 0) {
                return false;
            }
        }
    }

    // Validar jerarquía visual: diario < semanal < mensual (solo para consistencia visual)
    const { internal, external } = quotas;
    
    if (internal.daily > internal.weekly || internal.weekly > internal.monthly) {
        // Mostrar mensaje general de error
        const generalError = document.getElementById('quotaErrorMessage');
        if (generalError) {
            generalError.style.display = 'block';
        }
        return false;
    }
    
    if (external.daily > external.weekly || external.weekly > external.monthly) {
        // Mostrar mensaje general de error
        const generalError = document.getElementById('quotaErrorMessage');
        if (generalError) {
            generalError.style.display = 'block';
        }
        return false;
    }

    return true;
}

function showQuotaConfirmation() {
    // Actualizar los labels con los nuevos valores guardados
    const newQuotas = {
        internal: {
            daily: parseFloat(document.getElementById('internal-daily').value),
            weekly: parseFloat(document.getElementById('internal-weekly').value),
            monthly: parseFloat(document.getElementById('internal-monthly').value)
        },
        external: {
            daily: parseFloat(document.getElementById('external-daily').value),
            weekly: parseFloat(document.getElementById('external-weekly').value),
            monthly: parseFloat(document.getElementById('external-monthly').value)
        }
    };
    
    updateQuotaLabels(newQuotas);
    showNotification('success', 'Configuración de cupos actualizada exitosamente');
    
    // Los cambios se han aplicado, el usuario permanece en la vista del formulario
}

function goBackToServices() {
    backToServices();
}

// Función auxiliar para limpiar todos los errores de campos
function clearAllFieldErrors() {
    const allInputs = document.querySelectorAll('#quotaCustomizationView input[type="number"]');
    allInputs.forEach(input => {
        const container = input.closest('.field-group');
        const errorMsg = container.querySelector('.field-error');
        
        // Restaurar estilos del input
        input.style.borderColor = '';
        input.style.backgroundColor = '';
        input.classList.remove('error');
        
        // Remover mensaje de error
        if (errorMsg) {
            errorMsg.remove();
        }
    });
    
    // Ocultar mensaje general de error
    const generalError = document.getElementById('quotaErrorMessage');
    if (generalError) {
        generalError.style.display = 'none';
    }
}

// Función para mostrar/ocultar mensaje general de error
function updateGeneralErrorMessage() {
    const hasAnyFieldError = document.querySelectorAll('#quotaCustomizationView .field-error').length > 0;
    const generalError = document.getElementById('quotaErrorMessage');
    
    if (generalError) {
        if (hasAnyFieldError) {
            generalError.style.display = 'block';
        } else {
            generalError.style.display = 'none';
        }
    }
}

// Funciones para verificar límites diarios (para usar en transferencias)
function getDailyQuotaLimits() {
    const activeLimits = JSON.parse(localStorage.getItem('activeDailyQuotas')) || {};
    
    // Si no existen límites activos, usar valores por defecto
    if (!activeLimits.internal || !activeLimits.external) {
        const defaultLimits = {
            internal: {
                daily: 5000,
                weekly: 15000,
                monthly: 50000
            },
            external: {
                daily: 3000,
                weekly: 10000,
                monthly: 30000
            }
        };
        
        // Combinar con límites existentes (si los hay)
        const mergedLimits = {
            internal: activeLimits.internal || defaultLimits.internal,
            external: activeLimits.external || defaultLimits.external
        };
        
        // Guardar los límites por defecto en localStorage para uso futuro
        localStorage.setItem('activeDailyQuotas', JSON.stringify(mergedLimits));
        
        return mergedLimits;
    }
    
    return activeLimits;
}

function getDailyTransferTotal(transferType) {
    // Obtener la fecha actual en formato YYYY-MM-DD
    const today = new Date().toISOString().split('T')[0];
    
    // Obtener transferencias del día actual
    const dailyTransfers = JSON.parse(localStorage.getItem(`dailyTransfers_${today}`)) || {
        internal: 0,
        external: 0
    };
    
    return dailyTransfers[transferType] || 0;
}

function updateDailyTransferTotal(transferType, amount) {
    const today = new Date().toISOString().split('T')[0];
    const dailyTransfers = JSON.parse(localStorage.getItem(`dailyTransfers_${today}`)) || {
        internal: 0,
        external: 0
    };
    
    dailyTransfers[transferType] = (dailyTransfers[transferType] || 0) + amount;
    localStorage.setItem(`dailyTransfers_${today}`, JSON.stringify(dailyTransfers));
}

function checkDailyQuotaLimit(transferType, amount) {
    const limits = getDailyQuotaLimits();
    const currentTotal = getDailyTransferTotal(transferType);
    const newTotal = currentTotal + amount;
    
    const limit = limits[transferType].daily;
    
    if (newTotal > limit) {
        const remaining = limit - currentTotal;
        return {
            allowed: false,
            limit: limit,
            currentTotal: currentTotal,
            remaining: Math.max(0, remaining),
            attempted: amount
        };
    }
    
    return {
        allowed: true,
        limit: limit,
        currentTotal: currentTotal,
        remaining: limit - newTotal,
        attempted: amount
    };
}

function formatCurrencyForDisplay(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

// Función para limpiar transferencias de días anteriores (opcional, para mantenimiento)
function cleanupOldDailyTransfers() {
    const today = new Date().toISOString().split('T')[0];
    const keys = Object.keys(localStorage);
    
    keys.forEach(key => {
        if (key.startsWith('dailyTransfers_') && key !== `dailyTransfers_${today}`) {
            localStorage.removeItem(key);
        }
    });
}

// Agregar inicialización del formulario de cupos cuando se muestra la vista
document.addEventListener('DOMContentLoaded', function() {
    // Limpiar transferencias de días anteriores al cargar la página
    cleanupOldDailyTransfers();
    
    // Observar cambios en la vista de cupos
    const quotaView = document.getElementById('quotaCustomizationView');
    if (quotaView) {
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (quotaView.classList.contains('active')) {
                        initializeQuotaForm();
                    }
                }
            });
        });
        
        observer.observe(quotaView, { attributes: true });
    }
});

// Elementos del stepper (igual que services-pay)
const quotaStepper = document.getElementById('quotaStepper');
const quotaStepperDots = document.querySelectorAll('#quotaStepper .dot');

// Función para actualizar el stepper (igual que services-pay)
function updateQuotaStepper(step) {
    if (!quotaStepper || !quotaStepperDots.length) return;
    
    // Resetear todos los dots
    quotaStepperDots.forEach(dot => dot.classList.remove('active'));
    
    // Activar el dot correspondiente al paso actual
    if (step >= 0 && step < quotaStepperDots.length) {
        quotaStepperDots[step].classList.add('active');
    }
}

// Función para mostrar/ocultar el stepper (igual que services-pay)
function toggleQuotaStepper(show) {
    if (!quotaStepper) return;
    
    if (show) {
        quotaStepper.style.display = 'flex';
    } else {
        quotaStepper.style.display = 'none';
    }
}

// Funciones para el flujo de tres pasos de personalización de cupos
function showQuotaSecurityView() {
    const formView = document.getElementById('quotaCustomizationView');
    const securityView = document.getElementById('quotaSecurityView');
    
    // Actualizar stepper al paso 1 (seguridad)
    updateQuotaStepper(1);
    
    // Ocultar formulario
    formView.classList.remove('active');
    
    // Mostrar vista de seguridad
    securityView.classList.add('active');
    setTimeout(() => {
        securityView.style.opacity = '1';
        securityView.style.transform = 'translateY(0)';
    }, 50);
    
    // Inicializar código de seguridad
    initializeSecurityCode();
    startSecurityTimer();
    
    // Mostrar notificación de email con código
    showSecurityNotification();
}

function initializeSecurityCode() {
    const codeInputs = document.querySelectorAll('#quotaSecurityView .code-input');
    const errorMessage = document.getElementById('quotaSecurityErrorMessage');
    
    // Limpiar inputs y mensajes de error
    codeInputs.forEach(input => {
        input.value = '';
        input.classList.remove('error');
    });
    
    if (errorMessage) {
        errorMessage.textContent = '';
    }
    
    // Focus en el primer input
    if (codeInputs.length > 0) {
        codeInputs[0].focus();
    }
    
    // Agregar event listeners
    addCodeInputListeners();
}

function addCodeInputListeners() {
    const codeInputs = document.querySelectorAll('#quotaSecurityView .code-input');
    const errorMessage = document.getElementById('quotaSecurityErrorMessage');
    
    codeInputs.forEach((input, index) => {
        input.addEventListener('input', function() {
            // Solo permitir un dígito
            this.value = this.value.replace(/[^0-9]/g, '').slice(0, 1);
            
            // Quitar clase de error al escribir
            this.classList.remove('error');
            
            // Limpiar mensaje de error al escribir
            if (errorMessage) {
                errorMessage.textContent = '';
            }
            
            // Mover al siguiente input si se escribió un dígito
            if (this.value && index < codeInputs.length - 1) {
                codeInputs[index + 1].focus();
            }
        });
        
        input.addEventListener('keydown', function(e) {
            // Permitir backspace para moverse al input anterior
            if (e.key === 'Backspace' && !this.value && index > 0) {
                codeInputs[index - 1].focus();
            }
        });
        
        input.addEventListener('paste', function(e) {
            e.preventDefault();
            const pastedData = e.clipboardData.getData('text').replace(/[^0-9]/g, '');
            
            // Distribuir los dígitos pegados en los inputs
            for (let i = 0; i < Math.min(pastedData.length, codeInputs.length - index); i++) {
                if (codeInputs[index + i]) {
                    codeInputs[index + i].value = pastedData[i];
                    codeInputs[index + i].classList.remove('error');
                }
            }
            
            // Mover el foco al siguiente input disponible
            const nextEmptyIndex = index + Math.min(pastedData.length, codeInputs.length - index);
            if (nextEmptyIndex < codeInputs.length) {
                codeInputs[nextEmptyIndex].focus();
            }
        });
    });
}

// Variable global para el timer
let quotaSecurityTimer = null;

function startSecurityTimer() {
    // Limpiar timer anterior si existe
    if (quotaSecurityTimer) {
        clearInterval(quotaSecurityTimer);
        quotaSecurityTimer = null;
    }
    
    let timeLeft = 300; // 5 minutos (300 segundos)
    const timerElement = document.getElementById('quotaSecurityTimer');
    
    // Mostrar tiempo inicial inmediatamente
    if (timerElement) {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerElement.innerHTML = `Tiempo restante: <strong>${minutes}:${seconds.toString().padStart(2, '0')}</strong>`;
    }
    
    quotaSecurityTimer = setInterval(() => {
        timeLeft--;
        
        if (timeLeft >= 0) {
            const minutes = Math.floor(timeLeft / 60);
            const seconds = timeLeft % 60;
            if (timerElement) {
                timerElement.innerHTML = `Tiempo restante: <strong>${minutes}:${seconds.toString().padStart(2, '0')}</strong>`;
            }
        } else {
            clearInterval(quotaSecurityTimer);
            quotaSecurityTimer = null;
            if (timerElement) {
                timerElement.innerHTML = '<strong>Código expirado</strong>';
            }
        }
    }, 1000);
}

function confirmQuotaCode() {
    const codeInputs = document.querySelectorAll('#quotaSecurityView .code-input');
    const enteredCode = Array.from(codeInputs).map(input => input.value).join('');
    const errorMessage = document.getElementById('quotaSecurityErrorMessage');
    
    // Limpiar mensajes de error previos
    errorMessage.textContent = '';
    codeInputs.forEach(input => input.classList.remove('error'));
    
    // Validar que el código tenga 6 dígitos
    if (enteredCode.length !== 6) {
        errorMessage.textContent = 'Por favor, complete todos los campos del código de verificación.';
        codeInputs.forEach(input => {
            if (!input.value) {
                input.classList.add('error');
            }
        });
        return;
    }
    
    // Simular validación - aceptar cualquier código de 6 dígitos
    if (enteredCode.length === 6) {
        // Código correcto, proceder a guardar y mostrar éxito
        // Limpiar timer
        if (quotaSecurityTimer) {
            clearInterval(quotaSecurityTimer);
            quotaSecurityTimer = null;
        }
        hideSecurityNotification();
        saveQuotaChanges();
        showQuotaSuccessView();
    } else {
        // Código incorrecto, mostrar error
        errorMessage.textContent = 'Código de verificación incorrecto. Inténtelo de nuevo.';
        codeInputs.forEach(input => {
            input.classList.add('error');
            input.value = '';
        });
        codeInputs[0].focus();
    }
}

function saveQuotaChanges() {
    // Obtener datos temporales
    const quotas = JSON.parse(sessionStorage.getItem('tempQuotaData'));
    
    // Guardar en localStorage (todos los valores para mantener la UI)
    localStorage.setItem('userQuotas', JSON.stringify(quotas));
    
    // Guardar solo los límites diarios como funcionales
    const functionalQuotas = {
        internal: { daily: quotas.internal.daily },
        external: { daily: quotas.external.daily }
    };
    localStorage.setItem('activeDailyQuotas', JSON.stringify(functionalQuotas));
    
    // Limpiar datos temporales
    sessionStorage.removeItem('tempQuotaData');
}

function showQuotaSuccessView() {
    const securityView = document.getElementById('quotaSecurityView');
    const successView = document.getElementById('quotaSuccessView');
    
    // Actualizar stepper al paso 2 (éxito)
    updateQuotaStepper(2);
    
    // Ocultar vista de seguridad
    securityView.classList.remove('active');
    
    // Mostrar vista de éxito
    successView.classList.add('active');
    setTimeout(() => {
        successView.style.opacity = '1';
        successView.style.transform = 'translateY(0)';
    }, 50);
    
    // Poblar datos en la vista de éxito
    populateSuccessData();
}

function populateSuccessData() {
    const quotas = JSON.parse(localStorage.getItem('userQuotas'));
    
    if (quotas) {
        // Formatear moneda
        const formatCurrency = (amount) => {
            return new Intl.NumberFormat('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(amount);
        };
        
        // Poblar labels de éxito con el formato "Monto máximo (PERIODO) - $amount"
        document.getElementById('success-internal-daily-label').textContent = 
            `Monto máximo (DIARIO) - $${formatCurrency(quotas.internal.daily)}`;
        document.getElementById('success-internal-weekly-label').textContent = 
            `Monto máximo (SEMANAL) - $${formatCurrency(quotas.internal.weekly)}`;
        document.getElementById('success-internal-monthly-label').textContent = 
            `Monto máximo (MENSUAL) - $${formatCurrency(quotas.internal.monthly)}`;
        
        document.getElementById('success-external-daily-label').textContent = 
            `Monto máximo (DIARIO) - $${formatCurrency(quotas.external.daily)}`;
        document.getElementById('success-external-weekly-label').textContent = 
            `Monto máximo (SEMANAL) - $${formatCurrency(quotas.external.weekly)}`;
        document.getElementById('success-external-monthly-label').textContent = 
            `Monto máximo (MENSUAL) - $${formatCurrency(quotas.external.monthly)}`;
    }
}

function backFromQuotaSecurity() {
    const securityView = document.getElementById('quotaSecurityView');
    const formView = document.getElementById('quotaCustomizationView');
    
    // Limpiar timer
    if (quotaSecurityTimer) {
        clearInterval(quotaSecurityTimer);
        quotaSecurityTimer = null;
    }
    
    // Ocultar notificación de email
    hideSecurityNotification();
    
    // Volver al paso 0 (formulario)
    updateQuotaStepper(0);
    
    // Ocultar vista de seguridad
    securityView.classList.remove('active');
    
    // Mostrar formulario
    formView.classList.add('active');
    setTimeout(() => {
        formView.style.opacity = '1';
        formView.style.transform = 'translateY(0)';
    }, 50);
}

function finishQuotaProcess() {
    const successView = document.getElementById('quotaSuccessView');
    const formView = document.getElementById('quotaCustomizationView');
    
    // Volver al paso 0 (formulario)
    updateQuotaStepper(0);
    
    // Ocultar vista de éxito
    successView.classList.remove('active');
    
    // Mostrar formulario actualizado
    formView.classList.add('active');
    setTimeout(() => {
        formView.style.opacity = '1';
        formView.style.transform = 'translateY(0)';
        // Recargar datos actualizados en el formulario
        loadCurrentQuotas();
    }, 50);
}

function resendSecurityCode() {
    // Mostrar nueva notificación de email con código
    showSecurityNotification();
    
    // Reiniciar timer
    startSecurityTimer();
    
    // Limpiar inputs y mensajes de error
    const codeInputs = document.querySelectorAll('#quotaSecurityView .code-input');
    const errorMessage = document.getElementById('quotaSecurityErrorMessage');
    
    codeInputs.forEach(input => {
        input.value = '';
        input.classList.remove('error');
    });
    
    if (errorMessage) {
        errorMessage.textContent = '';
    }
    
    if (codeInputs.length > 0) {
        codeInputs[0].focus();
    }
}

// Función para mostrar notificación de seguridad (idéntica a services-pay)
function showSecurityNotification() {
    const notification = document.querySelector('.email-notification');
    const codeElement = document.getElementById('notificationCode');

    if (!notification || !codeElement) {
        console.error('No se encontraron los elementos necesarios para la notificación');
        return;
    }
    
    // Generar y mostrar nuevo código
    const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
    codeElement.textContent = randomCode;
    
    // Reiniciar la animación eliminando y volviendo a agregar la notificación
    notification.remove();
    setTimeout(() => {
        document.body.appendChild(notification);
        notification.style.display = 'block';
        notification.style.animation = 'slideInNotification 0.5s ease-out';
        // Configurar el timeout para ocultar después de 30 segundos
        setTimeout(() => {
            notification.style.display = 'none';
        }, 30000);
    }, 100);
}

// Función para ocultar la notificación de seguridad
function hideSecurityNotification() {
    const notification = document.querySelector('.email-notification');
    if (notification) {
        notification.style.display = 'none';
    }
}

// Agregar event listeners adicionales para el flujo de cupos
document.addEventListener('DOMContentLoaded', function() {
    // Event listeners para el flujo de cupos
    const quotaSecurityForm = document.getElementById('quotaSecurityForm');
    if (quotaSecurityForm) {
        quotaSecurityForm.addEventListener('submit', function(e) {
            e.preventDefault();
            confirmQuotaCode();
        });
    }
    
    const cancelQuotaSecurity = document.getElementById('cancelQuotaSecurity');
    if (cancelQuotaSecurity) {
        cancelQuotaSecurity.addEventListener('click', backFromQuotaSecurity);
    }
    
    const resendQuotaSecurityCode = document.getElementById('resendQuotaSecurityCode');
    if (resendQuotaSecurityCode) {
        resendQuotaSecurityCode.addEventListener('click', resendSecurityCode);
    }
    
    const quotaSuccessReturn = document.getElementById('quotaSuccessReturn');
    if (quotaSuccessReturn) {
        quotaSuccessReturn.addEventListener('click', finishQuotaProcess);
    }
});

