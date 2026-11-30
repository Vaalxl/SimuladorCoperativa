// JavaScript para la página de pago de tarjetas

// Variable global para el timer de seguridad
let currentSecurityTimer = null;

// Función para formatear el número de tarjeta con censura
function formatCardNumber(cardNumber) {
    // Remover espacios y caracteres no numéricos
    const cleanNumber = cardNumber.replace(/\D/g, '');
    
    // Obtener los primeros 4 y últimos 4 dígitos
    const firstFour = cleanNumber.substring(0, 4);
    const lastFour = cleanNumber.substring(cleanNumber.length - 4);
    
    // Crear la versión censurada con puntos medios
    const censored = firstFour + ' ···· ···· ' + lastFour;
    
    return censored;
}

// Función para formatear número de cuenta
function formatAccountNumber(value) {
    // Validar que el valor no sea undefined o null
    if (!value) {
        return '';
    }
    
    const numbers = value.toString().replace(/[^0-9]/g, '');
    const limited = numbers.slice(0, 16);
    const groups = limited.match(/.{1,4}/g) || [];
    return groups.join('-');
}

// Función para obtener el icono del banco
function getBankIcon(bankName) {
    if (!bankName) return '../assets/banco-default.png';
    
    const bankIcons = {
        'pichincha': '../assets/banco_pichincha.png',
        'guayaquil': '../assets/banco_guayaquil.png',
        'pacifico': '../assets/banco_pacifico.png',
        'dinners': '../assets/dinners.png',
        'produbanco': '../assets/produbanco.png',
    };
    
    // Normalizar el nombre del banco para el matching
    const normalizedName = bankName.toLowerCase().trim();
    
    // Buscar coincidencias exactas o parciales
    for (const [key, iconPath] of Object.entries(bankIcons)) {
        if (normalizedName.includes(key) || key.includes(normalizedName)) {
            return iconPath;
        }
    }
    
    // Si no encuentra coincidencia, usar default
    return '../assets/banco-default.png';
}

// Función para mostrar el modal de confirmación de salida
function showExitConfirmationModal(callback) {
    const modal = document.getElementById('exitConfirmationModal');
    const closeBtn = document.getElementById('exitModalClose');
    const confirmBtn = document.getElementById('exitModalConfirm');

    modal.classList.add('active');

    closeBtn.onclick = function() {
        modal.classList.remove('active');
    };

    confirmBtn.onclick = function() {
        modal.classList.remove('active');
        if (callback) callback();
    };
}

document.addEventListener('DOMContentLoaded', function() {
    
    const addNewCardBtn = document.getElementById('addNewCardBtn');

    // Manejador para el botón de agregar nueva tarjeta
    addNewCardBtn.addEventListener('click', function() {
        // Redirigir al formulario de agregar tarjeta
        window.location.href = 'add-beneficiary.html?type=card&from=cards-pay';
    });

    // Función para mostrar el modal de agregar tarjeta (placeholder)
    function showAddCardModal() {
        // Crear modal temporal
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        `;

        const modalContent = document.createElement('div');
        modalContent.style.cssText = `
            background: white;
            padding: 30px;
            border-radius: 12px;
            max-width: 400px;
            width: 90%;
            text-align: center;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        `;

        modalContent.innerHTML = `
            <div style="margin-bottom: 20px;">
                <img src="../assets/card_pay.svg" alt="Tarjeta" style="width: 64px; height: 64px; margin-bottom: 16px; filter: invert(36%) sepia(30%) saturate(2004%) hue-rotate(189deg) brightness(92%) contrast(91%);">
                <h3 style="color: #305c9c; margin: 0 0 10px 0; font-size: 1.4rem;">Agregar Nueva Tarjeta</h3>
                <p style="color: #666; margin: 0; font-size: 1rem;">Esta funcionalidad estará disponible próximamente.</p>
            </div>
            <button onclick="this.closest('.modal-temp').remove()" 
                style="background: linear-gradient(135deg, #305c9c 0%, #4a90e2 100%); 
                       color: white; 
                       border: none; 
                       padding: 12px 24px; 
                       border-radius: 6px; 
                       cursor: pointer; 
                       font-weight: 600;">
                Entendido
            </button>
        `;

        modal.className = 'modal-temp';
        modal.appendChild(modalContent);
        document.body.appendChild(modal);

        // Cerrar modal al hacer clic fuera del contenido
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    // Función para cargar tarjetas registradas
    function loadRegisteredCards() {
        // Cargar beneficiarios desde localStorage
        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
        
        // Filtrar solo las tarjetas (type === 'card')
        const cards = beneficiaries.filter(beneficiary => beneficiary.type === 'card');
        
        if (cards.length > 0) {
            displayCards(cards);
        } else {
            showNoCardsMessage();
        }
    }

    // Función para mostrar las tarjetas registradas
    function displayCards(cards) {
        // Ocultar vista sin tarjetas y mostrar vista con tarjetas
        const noCardsView = document.getElementById('noCardsView');
        const hasCardsView = document.getElementById('hasCardsView');
        
        if (noCardsView) noCardsView.style.display = 'none';
        if (hasCardsView) hasCardsView.style.display = 'block';
        
        // Obtener elementos del DOM
        const cardsGrid = document.getElementById('cardsGrid');
        const searchInput = document.getElementById('searchCardInput');
        const addCardLink = document.getElementById('addCardLink');
        
        // Configurar enlace de agregar tarjeta
        if (addCardLink) {
            addCardLink.addEventListener('click', (e) => {
                e.preventDefault();
                window.location.href = 'add-beneficiary.html?type=card&from=cards-pay';
            });
        }
        
        // Limpiar grid de tarjetas
        if (cardsGrid) {
            cardsGrid.innerHTML = '';
            
            // Crear tarjetas que emulan tarjetas reales
            cards.forEach(card => {
                const cardElement = document.createElement('div');
                cardElement.className = 'credit-card';
                cardElement.setAttribute('data-card-name', card.name.toLowerCase());
                cardElement.setAttribute('data-card-bank', card.bank.toLowerCase());
                cardElement.setAttribute('data-card-number', card.accountNumber);
                
                cardElement.innerHTML = `
                    <!-- Decoración de fondo -->
                    <div class="card-decoration-1"></div>
                    <div class="card-decoration-2"></div>
                    
                    <!-- Nombre del banco -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 5px; position: relative; z-index: 2;">
                        <div class="card-bank">${card.bank}</div>
                        <div class="card-type-badge">CARD</div>
                    </div>
                    
                    <!-- Iconos de chip y contactless con alias alineado -->
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; position: relative; z-index: 2;">
                        <div style="display: flex; gap: 8px;">
                            <img src="../assets/chip.svg" alt="Chip" style="width: 54px; height: 50px; opacity: 0.9;">
                            <img src="../assets/contactless.svg" alt="Contactless" style="width: 50px; height: 50px; opacity: 0.9; filter:invert(1);">
                        </div>
                        <div class="card-alias" style="font-size: 0.75rem; color: rgba(255, 255, 255, 0.8); text-align: right;">
                            ${card.accountName || 'Mi Tarjeta'}
                        </div>
                    </div>
                    
                    <!-- Número de tarjeta censurado -->
                    <div class="card-number">
                        ${formatCardNumber(card.accountNumber)}
                    </div>
                    
                    <!-- Información del titular -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-end; position: relative; z-index: 2;">
                        <div>
                            <div class="card-holder-label">Titular</div>
                            <div class="card-holder-name">${card.name}</div>
                        </div>
                        <div class="bank-icon" style="width: 46px; height: 46px; background: rgba(255, 255, 255, 0.9); border-radius: 6px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
                            <img src="${getBankIcon(card.bank)}" alt="${card.bank}" style="width: 40px; height: 40px; object-fit: contain;" onerror="this.style.display='none'; this.parentNode.innerHTML='${card.bank.charAt(0).toUpperCase()}'; this.parentNode.style.fontSize='0.9rem'; this.parentNode.style.fontWeight='bold'; this.parentNode.style.color='#333';">
                        </div>
                    </div>
                `;
                
                // Agregar event listener para iniciar el pago
                cardElement.addEventListener('click', () => {
                    startCardPayment(card);
                });
                
                cardElement.style.cursor = 'pointer';
                cardsGrid.appendChild(cardElement);
            });
        }
        
        // Funcionalidad de búsqueda
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const searchTerm = e.target.value.toLowerCase();
                const cardElements = cardsGrid.querySelectorAll('.credit-card');
                
                cardElements.forEach(cardEl => {
                    const cardName = cardEl.getAttribute('data-card-name');
                    const cardBank = cardEl.getAttribute('data-card-bank');
                    const cardNumber = cardEl.getAttribute('data-card-number');
                    
                    const matches = cardName.includes(searchTerm) || 
                                   cardBank.includes(searchTerm) || 
                                   cardNumber.includes(searchTerm);
                    
                    cardEl.style.display = matches ? 'flex' : 'none';
                });
            });
        }
    }

    // Función para mostrar el mensaje de "no tienes tarjetas"
    function showNoCardsMessage() {
        // Mostrar vista sin tarjetas y ocultar vista con tarjetas
        const noCardsView = document.getElementById('noCardsView');
        const hasCardsView = document.getElementById('hasCardsView');
        
        if (noCardsView) noCardsView.style.display = 'block';
        if (hasCardsView) hasCardsView.style.display = 'none';
    }

    // Cargar tarjetas al inicializar la página
    loadRegisteredCards();

    // Escuchar eventos de actualización de beneficiarios
    document.addEventListener('beneficiaryUpdated', function(event) {
        // Recargar las tarjetas cuando se agrega una nueva
        loadRegisteredCards();
    });

    // Detectar si se regresa desde agregar beneficiario
    window.addEventListener('focus', function() {
        // Recargar tarjetas cuando la ventana recibe el foco
        loadRegisteredCards();
    });

    // Funcionalidad para mostrar/ocultar contenido del campo de búsqueda
    const toggleSearchVisibilityBtn = document.getElementById('toggleSearchVisibility');
    const searchCardInput = document.getElementById('searchCardInput');

    if (toggleSearchVisibilityBtn && searchCardInput) {
        toggleSearchVisibilityBtn.addEventListener('click', function() {
            const icon = this.querySelector('img');
            
            if (searchCardInput.type === 'text') {
                // Cambiar a tipo password para ocultar contenido
                searchCardInput.type = 'password';
                icon.src = '../assets/show-pass.svg';
                icon.alt = 'Mostrar';
            } else {
                // Cambiar a tipo text para mostrar contenido
                searchCardInput.type = 'text';
                icon.src = '../assets/hide-pass.svg';
                icon.alt = 'Ocultar';
            }
        });
    }

    // Manejar el reenvío de código de seguridad
    document.getElementById('resendSecurityCode')?.addEventListener('click', function() {
        showSecurityNotification();
    });

    // Manejar el botón de cancelar en la vista de seguridad
    document.getElementById('cancelSecurity')?.addEventListener('click', function(e) {
        e.preventDefault();
        
        showExitConfirmationModal(() => {
            // Limpiar timer de seguridad
            if (currentSecurityTimer) {
                clearInterval(currentSecurityTimer);
                currentSecurityTimer = null;
            }
            
            // Ocultar notificación usando la función helper
            hideSecurityNotification();
            
            // Volver a la vista principal
            showMainView();
            resetPaymentForm();
        });
    });
});

// Función para establecer campos como readonly/disabled
function setFieldsReadonly(readonly = true) {
    const targetAccountSelect = document.getElementById('targetAccount');
    const amountInput = document.getElementById('amount');
    
    if (targetAccountSelect) {
        targetAccountSelect.disabled = readonly;
        targetAccountSelect.style.backgroundColor = readonly ? '#f5f5f5' : '';
        targetAccountSelect.style.cursor = readonly ? 'not-allowed' : '';
    }
    
    if (amountInput) {
        amountInput.readOnly = readonly;
        amountInput.style.backgroundColor = readonly ? '#f5f5f5' : '';
        amountInput.style.cursor = readonly ? 'not-allowed' : '';
    }
}

// Función para ocultar la notificación de seguridad
function hideSecurityNotification() {
    const notification = document.querySelector('.email-notification');
    if (notification && notification.parentNode) {
        notification.style.animation = 'slideOut 0.5s ease-out forwards';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.display = 'none';
                notification.remove();
            }
        }, 500);
    }
}

// Variables globales para el flujo de pago
let selectedCard = null;
let paymentData = null;
let securityCode = '';

// Función para generar número de referencia de 7 dígitos
function generateReferenceNumber() {
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

// Función para iniciar el proceso de pago con tarjeta
function startCardPayment(card) {
    selectedCard = card;
    
    // Ocultar todo el contenedor de selección de tarjetas
    const cardsPayContent = document.querySelector('.cards-pay-content');
    if (cardsPayContent) {
        cardsPayContent.style.display = 'none';
    }
    
    // También ocultar las vistas individuales por si acaso
    const noCardsView = document.getElementById('noCardsView');
    const hasCardsView = document.getElementById('hasCardsView');
    
    if (noCardsView) noCardsView.style.display = 'none';
    if (hasCardsView) hasCardsView.style.display = 'none';
    
    // Mostrar vista del formulario de pago
    const cardPaymentFormView = document.getElementById('cardPaymentFormView');
    if (cardPaymentFormView) {
        cardPaymentFormView.style.display = 'block';
    }
    
    // Limpiar el mensaje de error de monto al abrir el formulario
    const amountError = document.getElementById('amountError');
    if (amountError) {
        amountError.classList.remove('visible');
        amountError.textContent = '';
    }
    
    // Limpiar clase de error del input de monto
    const amountInputClean = document.getElementById('amount');
    if (amountInputClean) {
        amountInputClean.classList.remove('error');
    }
    
    // Cargar las cuentas y tarjetas en los selects
    loadAccountsInSelect();
    loadCardsInSelect();
    
    // Pre-seleccionar la tarjeta después de cargar las opciones
    if (selectedCard) {
        setTimeout(() => {
            const targetAccountSelect = document.getElementById('targetAccount');
            const amountInput = document.getElementById('amount');
            
            if (targetAccountSelect) {
                targetAccountSelect.value = selectedCard.accountNumber;
                
                // Disparar evento change para actualizar cualquier UI relacionada
                const changeEvent = new Event('change', { bubbles: true });
                targetAccountSelect.dispatchEvent(changeEvent);
            }
            
            // Establecer el monto fijo para pago de tarjetas
            if (amountInput) {
                amountInput.value = '135.00';
            }
            
            // Hacer los campos de solo lectura
            setFieldsReadonly(true);
        }, 100);
    }
    
    // Configurar event listeners del formulario
    setupFormEventListeners();
}

// Función para llenar la información de la tarjeta seleccionada
function fillSelectedCardInfo() {
    // Esta función es opcional ya que usamos la estructura de transfers.html
    // Solo proceder si existe el elemento y hay una tarjeta seleccionada
    const selectedCardInfo = document.querySelector('.selected-card-info');
    
    if (!selectedCardInfo || !selectedCard) {
        return; // Salir si no existe el elemento o no hay tarjeta seleccionada
    }
    
    selectedCardInfo.innerHTML = `
        <div class="selected-card-display">
            <div class="bank-icon" style="width: 50px; height: 50px; background: rgba(48, 92, 156, 0.1); border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                <img src="${getBankIcon(selectedCard.bank)}" alt="${selectedCard.bank}" style="width: 40px; height: 40px; object-fit: contain;" 
                     onerror="this.style.display='none'; this.parentNode.innerHTML='${selectedCard.bank.charAt(0).toUpperCase()}'; this.parentNode.style.fontSize='1.2rem'; this.parentNode.style.fontWeight='bold'; this.parentNode.style.color='#305c9c';">
            </div>
            <div>
                <h4 style="margin: 0 0 5px 0; color: var(--text-color); font-size: 1.1rem;">${selectedCard.name}</h4>
                <p style="margin: 0; color: #666; font-size: 0.9rem;">${selectedCard.bank}</p>
                <p style="margin: 5px 0 0 0; color: #888; font-size: 0.85rem;">${formatCardNumber(selectedCard.accountNumber)}</p>
            </div>
        </div>
    `;
}

// Función para configurar los event listeners del formulario
function setupFormEventListeners() {
    // Cargar cuentas y tarjetas en los selects
    loadAccountsInSelect();
    loadCardsInSelect();
    
    // Botón cancelar (usar ID correcto de transfers)
    const cancelBtn = document.getElementById('closeFilterBtn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showExitConfirmationModal(() => {
                goBackToCardSelection();
            });
        });
    }
    
    // Botón continuar (usar ID correcto de transfers)
    const continueBtn = document.getElementById('submitTransfer');
    if (continueBtn) {
        continueBtn.addEventListener('click', (e) => {
            e.preventDefault();
            processFormData();
        });
    }
    
    // Formatear monto mientras se escribe (usar ID correcto)
    const amountInput = document.getElementById('amount');
    if (amountInput) {
        amountInput.addEventListener('input', (e) => {
            formatAmountInput(e.target);
            validateAmountWithBalance();
        });
    }
    
    // Validar balance cuando se selecciona una cuenta
    const sourceAccountSelect = document.getElementById('sourceAccount');
    if (sourceAccountSelect) {
        sourceAccountSelect.addEventListener('change', (e) => {
            validateAmountWithBalance();
        });
    }
    
    // Contador de palabras para descripción (usar ID correcto)
    const descriptionTextarea = document.getElementById('reason');
    const wordCountSpan = document.getElementById('wordCount');
    
    if (descriptionTextarea && wordCountSpan) {
        descriptionTextarea.addEventListener('input', (e) => {
            const words = e.target.value.trim().split(/\s+/).filter(word => word.length > 0);
            wordCountSpan.textContent = `${words.length}/20 palabras`;
            
            if (words.length > 20) {
                e.target.style.borderColor = '#dc3545';
                const errorDiv = document.getElementById('reasonError');
                if (errorDiv) errorDiv.style.display = 'block';
            } else {
                e.target.style.borderColor = '';
                const errorDiv = document.getElementById('reasonError');
                if (errorDiv) errorDiv.style.display = 'none';
            }
        });
    }
    
    // Event listener para el enlace de agregar tarjeta
    const registerLink = document.getElementById('registerBeneficiary');
    if (registerLink) {
        registerLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = 'add-beneficiary.html?type=card&from=cards-pay';
        });
    }

    // Event listener para cuando cambia la selección de tarjeta
    const targetAccountSelect = document.getElementById('targetAccount');
    if (targetAccountSelect) {
        targetAccountSelect.addEventListener('change', (e) => {
            const selectedAccountNumber = e.target.value;
            
            if (selectedAccountNumber) {
                // Buscar la tarjeta seleccionada en los beneficiarios
                const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
                const selectedCardInfo = beneficiaries.find(b => 
                    b.type === 'card' && b.accountNumber === selectedAccountNumber
                );
                
                if (selectedCardInfo) {
                    selectedCard = selectedCardInfo;
                }
            } else {
                selectedCard = null;
            }
        });
    }
}

// Función para cargar las cuentas en el select
function loadAccountsInSelect() {
    // Obtener cuentas del currentUser en lugar de localStorage.accounts
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const accounts = currentUser.accounts || [];
    
    const sourceAccountSelect = document.getElementById('sourceAccount');
    
    if (!sourceAccountSelect) {
        return;
    }
    
    // Limpiar opciones existentes
    sourceAccountSelect.innerHTML = '<option value="">Seleccione una cuenta</option>';
    
    // Agregar cada cuenta como opción usando el mismo formato que transfers.js
    accounts.forEach(account => {
        const option = document.createElement('option');
        option.value = account.number;
        option.textContent = `${account.name} - ${account.number} (Saldo: $${parseFloat(account.balance).toFixed(2)})`;
        sourceAccountSelect.appendChild(option);
    });
}

// Función para cargar las tarjetas en el select
function loadCardsInSelect() {
    const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
    const cards = beneficiaries.filter(beneficiary => beneficiary.type === 'card');
    
    const targetAccountSelect = document.getElementById('targetAccount');
    
    if (!targetAccountSelect) {
        return;
    }
    
    // Limpiar opciones existentes
    targetAccountSelect.innerHTML = '<option value="">Seleccione una tarjeta</option>';
    
    // Agregar cada tarjeta como opción
    cards.forEach(card => {
        const option = document.createElement('option');
        option.value = card.accountNumber;
        option.textContent = `${card.name} - ${card.bank} - ${formatCardNumber(card.accountNumber)}`;
        targetAccountSelect.appendChild(option);
    });
    
}

// Función para mostrar información de la tarjeta seleccionada cuando se viene del clic
function showSelectedCardInfo() {
    // Función desactivada para evitar el cuadro blanco encima del formulario
    return;
    
    // Preseleccionar la tarjeta en el select
    const targetAccountSelect = document.getElementById('targetAccount');
    if (targetAccountSelect) {
        targetAccountSelect.value = selectedCard.accountNumber;
    }
}

// Función para formatear el input de monto
function formatAmountInput(input) {
    let value = input.value.replace(/[^\d.,]/g, '');
    
    // Reemplazar comas por puntos para decimales
    value = value.replace(',', '.');
    
    // Limitar a 2 decimales
    const parts = value.split('.');
    if (parts[1] && parts[1].length > 2) {
        parts[1] = parts[1].substring(0, 2);
        value = parts.join('.');
    }
    
    input.value = value;
}

// Función para validar el monto contra el saldo disponible
function validateAmountWithBalance() {
    const amountInput = document.getElementById('amount');
    const sourceAccountSelect = document.getElementById('sourceAccount');
    const amountError = document.getElementById('amountError');
    
    if (!amountInput || !sourceAccountSelect || !amountError) {
        return;
    }
    
    const amount = parseFloat(amountInput.value);
    const sourceAccountNumber = sourceAccountSelect.value;
    
    // Si no hay monto o no hay cuenta seleccionada, no validar
    if (!amount || amount <= 0 || !sourceAccountNumber) {
        amountInput.classList.remove('error');
        amountError.classList.remove('visible');
        amountError.textContent = '';
        return;
    }
    
    // Obtener la cuenta seleccionada
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const accounts = currentUser.accounts || [];
    const selectedAccount = accounts.find(acc => acc.number === sourceAccountNumber);
    
    if (!selectedAccount) {
        amountInput.classList.remove('error');
        amountError.classList.remove('visible');
        return;
    }
    
    const accountBalance = parseFloat(selectedAccount.balance);
    
    // Validar si el monto excede el saldo
    if (amount > accountBalance) {
        amountInput.classList.add('error');
        amountError.classList.add('visible');
        const formattedBalance = parseFloat(accountBalance).toLocaleString('es-CO', { 
            minimumFractionDigits: 2, 
            maximumFractionDigits: 2 
        });
        amountError.textContent = `El monto no puede exceder el saldo disponible de $${formattedBalance}`;
    } else {
        amountInput.classList.remove('error');
        amountError.classList.remove('visible');
        amountError.textContent = '';
    }
}

// Función para procesar los datos del formulario
function processFormData() {
    // Obtener valores usando los IDs correctos de transfers
    const amount = parseFloat(document.getElementById('amount').value);
    const sourceAccount = document.getElementById('sourceAccount').value;
    const targetAccount = document.getElementById('targetAccount').value;
    const description = document.getElementById('reason').value.trim();
    
    // Validaciones
    if (!amount || amount <= 0) {
        showError('Por favor ingrese un monto válido');
        return;
    }
    
    if (!sourceAccount) {
        showError('Por favor seleccione una cuenta de origen');
        return;
    }
    
    if (!targetAccount) {
        showError('Por favor seleccione una tarjeta de destino');
        return;
    }
    
    // Verificar saldo de la cuenta origen
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const accounts = currentUser.accounts || [];
    const originAccount = accounts.find(acc => acc.number === sourceAccount);
    
    if (!originAccount) {
        showError('Cuenta de origen no encontrada');
        return;
    }
    
    if (originAccount.balance < amount) {
        showError('Saldo insuficiente en la cuenta seleccionada');
        return;
    }
    
    // Buscar la tarjeta seleccionada
    const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
    const targetCard = beneficiaries.find(b => b.type === 'card' && b.accountNumber === targetAccount);
    
    if (!targetCard) {
        showError('Tarjeta de destino no encontrada');
        return;
    }
    
    // Crear objeto de datos de pago
    paymentData = {
        card: targetCard,
        amount: amount,
        sourceAccount: originAccount,
        description: description,
        reference: generateReferenceNumber(),
        date: new Date(),
        fee: 0.36 // Comisión para pagos con tarjeta
    };
    
    // Mostrar confirmación
    showPaymentConfirmation();
}

// Función para mostrar la confirmación de pago
function showPaymentConfirmation() {
    // Ocultar formulario
    document.getElementById('cardPaymentFormView').style.display = 'none';
    
    // Mostrar overlay de confirmación (usar ID correcto de transfers)
    const confirmationOverlay = document.getElementById('confirmationOverlay');
    confirmationOverlay.style.display = 'block';
    
    // Llenar datos de confirmación
    fillConfirmationData();
    
    // Configurar botones de confirmación
    setupConfirmationButtons();
}

// Función para llenar los datos de confirmación
function fillConfirmationData() {
    // Usar IDs exactos de transfers.html
    
    // Monto
    const summaryAmount = document.getElementById('summaryAmount');
    if (summaryAmount) {
        summaryAmount.textContent = `$ ${paymentData.amount.toFixed(2)}`;
    }
    
    // Iniciales cuenta origen - usar nombre del usuario como en transfers.js
    const summarySourceInitials = document.getElementById('summarySourceInitials');
    if (summarySourceInitials) {
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const userName = currentUser.name || 'Usuario';
        // Función para obtener iniciales (exactamente igual que en transfers.js)
        const getInitials = (name) => {
            return name.split(' ')
                .map(word => word[0])
                .join('')
                .toUpperCase()
                .substring(0, 2);
        };
        summarySourceInitials.textContent = getInitials(userName);
    }
    
    // Información cuenta origen - usar mismo formato que transfers.js
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const summarySourceAccountName = document.getElementById('summarySourceAccountName');
    if (summarySourceAccountName) {
        summarySourceAccountName.textContent = currentUser.name || 'Usuario';
    }
    
    const summarySourceAccountType = document.getElementById('summarySourceAccountType');
    if (summarySourceAccountType) {
        summarySourceAccountType.textContent = paymentData.sourceAccount.type;
    }
    
    const summarySourceAccountNumber = document.getElementById('summarySourceAccountNumber');
    if (summarySourceAccountNumber) {
        summarySourceAccountNumber.textContent = `****${paymentData.sourceAccount.number.slice(-4)}`;
    }
    
    // Iniciales tarjeta destino - usar función getInitials igual que transfers.js
    const summaryTargetInitials = document.getElementById('summaryTargetInitials');
    if (summaryTargetInitials) {
        // Función para obtener iniciales (exactamente igual que en transfers.js)
        const getInitials = (name) => {
            return name.split(' ')
                .map(word => word[0])
                .join('')
                .toUpperCase()
                .substring(0, 2);
        };
        summaryTargetInitials.textContent = getInitials(paymentData.card.name);
    }
    
    // Información tarjeta destino
    const summaryBeneficiaryName = document.getElementById('summaryBeneficiaryName');
    if (summaryBeneficiaryName) {
        summaryBeneficiaryName.textContent = paymentData.card.name;
    }
    
    const summaryTargetAccountType = document.getElementById('summaryTargetAccountType');
    if (summaryTargetAccountType) {
        summaryTargetAccountType.textContent = `Tarjeta ${paymentData.card.bank}`;
    }
    
    const summaryTargetAccount = document.getElementById('summaryTargetAccount');
    if (summaryTargetAccount) {
        summaryTargetAccount.textContent = formatCardNumber(paymentData.card.accountNumber);
    }
    
    // Motivo
    const summaryReason = document.getElementById('summaryReason');
    if (summaryReason) {
        summaryReason.textContent = paymentData.description || '-';
    }
    
    // Comisión
    const summaryCommission = document.getElementById('summaryCommission');
    if (summaryCommission) {
        summaryCommission.textContent = `$ ${paymentData.fee.toFixed(2)}`;
    }
    
    // Total
    const summaryTotal = document.getElementById('summaryTotal');
    if (summaryTotal) {
        summaryTotal.textContent = `$ ${(paymentData.amount + paymentData.fee).toFixed(2)}`;
    }
}

// Función para configurar los botones de confirmación
function setupConfirmationButtons() {
    
    // Usar IDs correctos del HTML
    const cancelBtn = document.getElementById('cancelTransfer');
    const confirmBtn = document.getElementById('confirmTransfer');
    
    
    if (cancelBtn) {
        cancelBtn.onclick = () => {
            goBackToForm();
        };
    }
    
    if (confirmBtn) {
        confirmBtn.onclick = () => {
            showSecurityVerification();
        };
    }
}

// Variables para el token de seguridad
let currentToken = '';

// Función para generar el token de seguridad
function generateSecurityToken() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Función para mostrar el paso de verificación de token
function showTokenVerification() {
    // Ocultar vista de confirmación
    document.getElementById('confirmationOverlay').style.display = 'none';
    
    // Generar nuevo token
    currentToken = generateSecurityToken();
    
    // Mostrar el token en la consola (simulación de envío por email)
    
    // Mostrar la vista de seguridad
    const securityOverlay = document.getElementById('securityOverlay');
    if (securityOverlay) {
        securityOverlay.style.display = 'block';
    }
    
    // Configurar eventos del token
    setupTokenEvents();
}

// Función para configurar eventos del token
function setupTokenEvents() {
    const securityForm = document.getElementById('securityForm');
    const confirmSecurityBtn = document.getElementById('confirmSecurity');
    const cancelSecurityBtn = document.getElementById('cancelSecurity');
    const codeInputs = document.querySelectorAll('.code-input');
    
    // Configurar inputs de código
    codeInputs.forEach((input, index) => {
        input.value = '';
        input.addEventListener('input', (e) => {
            const value = e.target.value;
            
            if (value.length === 1 && /^\d$/.test(value)) {
                // Mover al siguiente input
                if (index < codeInputs.length - 1) {
                    codeInputs[index + 1].focus();
                }
                
                // Solo actualizar el código, no procesar automáticamente
            } else if (value.length === 0) {
                // Limpiar errores
                input.classList.remove('error');
            } else {
                // Valor inválido
                e.target.value = '';
            }
        });
        
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && e.target.value === '' && index > 0) {
                codeInputs[index - 1].focus();
            }
        });
    });
    
    // Enfocar primer input
    if (codeInputs.length > 0) {
        codeInputs[0].focus();
    }
    
    if (confirmSecurityBtn) {
        confirmSecurityBtn.onclick = (e) => {
            e.preventDefault();
            const code = Array.from(codeInputs).map(inp => inp.value).join('');
            verifyTokenWithCode(code);
        };
    }
    
    if (cancelSecurityBtn) {
        cancelSecurityBtn.onclick = () => {
            // Limpiar timer de seguridad
            if (currentSecurityTimer) {
                clearInterval(currentSecurityTimer);
                currentSecurityTimer = null;
            }
            
            // Ocultar notificación
            hideSecurityNotification();
            
            document.getElementById('securityOverlay').style.display = 'none';
            document.getElementById('confirmationOverlay').style.display = 'block';
        };
    }
}

// Función para verificar el token con código
function verifyTokenWithCode(enteredToken) {
    if (enteredToken.length !== 6) {
        // Mostrar error simple sin función showTokenError
        const securityError = document.getElementById('securityErrorMessage');
        if (securityError) {
            securityError.textContent = 'Por favor, complete todos los campos del código';
            securityError.style.display = 'block';
        }
        return;
    }
    
    // No validar el token - cualquier código de 6 dígitos es válido
    processCardPayment();
}

// Función para limpiar los inputs de código
// Funciones de validación de intentos eliminadas - ahora acepta cualquier código

// Función para procesar el pago con tarjeta
function processCardPayment() {
    // Ocultar verificación de seguridad y notificación
    hideSecurityNotification();
    document.getElementById('securityOverlay').style.display = 'none';
    
    // Actualizar saldo de la cuenta origen
    updateAccountBalance();
    
    // Registrar la transacción
    registerTransaction();
    
    // Mostrar éxito
    showPaymentSuccess();
}

// Función para mostrar la verificación de seguridad
function showSecurityVerification() {
    
    // Limpiar timer anterior si existe
    if (currentSecurityTimer) {
        clearInterval(currentSecurityTimer);
        currentSecurityTimer = null;
    }

    // Obtener elemento principal de seguridad
    const securityOverlay = document.getElementById('securityOverlay');
    
    if (!securityOverlay) {
        return;
    }

    // Ocultar datos de la confirmación
    const confirmationOverlay = document.getElementById('confirmationOverlay');
    if (confirmationOverlay) {
        confirmationOverlay.style.display = 'none';
    }

    // Mostrar la vista de seguridad
    securityOverlay.style.display = 'block';
    securityOverlay.classList.add('active');

    // Llenar datos en la vista de seguridad
    fillSecurityData({});

    // Generar y mostrar código (como en transfers.js)
    const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
    const codeElement = document.getElementById('notificationCode');
    if (codeElement) {
        codeElement.textContent = randomCode;
    }
    
    // Mostrar notificación
    showSecurityNotification();
    
    // Iniciar temporizador (como en transfers.js - doble llamada)
    startSecurityTimer();
    
    // Configurar inputs de seguridad
    setupSecurityInputs(paymentData);
    
}

// Función para llenar los datos en la vista de seguridad
function fillSecurityData(elements) {
    // La vista de seguridad no requiere llenar datos adicionales
    // Solo mostrar el título del tipo de transferencia
    const securityTransferType = document.getElementById('securityTransferType');
    if (securityTransferType) {
        securityTransferType.textContent = 'Factor de seguridad';
    }
}

// Función para mostrar la notificación del código de seguridad
function showSecurityNotification() {
    const notification = document.querySelector('.email-notification');
    const codeElement = document.getElementById('notificationCode');

    if (!notification || !codeElement) {
        return;
    }
    
    // Generar y mostrar nuevo código
    const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
    codeElement.textContent = randomCode;
    
    // Reiniciar el timer
    startSecurityTimer();
    
    // Reiniciar la animación eliminando y volviendo a agregar la notificación
    notification.remove();
    setTimeout(() => {
        document.body.appendChild(notification);
        notification.style.display = 'block';
        notification.style.animation = 'slideInNotification 0.5s ease-out';
        // Configurar el timeout para ocultar después de 30 segundos
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.5s ease-out forwards';
            // Remover la notificación después de que termine la animación
            setTimeout(() => {
                notification.style.display = 'none';
            }, 500);
        }, 30000);
    }, 100);
}

// Función para iniciar el timer de seguridad
function startSecurityTimer() {
    const timerElement = document.getElementById('securityTimer');
    
    if (!timerElement) {
        return;
    }
    
    // Limpiar el timer anterior si existe
    if (currentSecurityTimer) {
        clearInterval(currentSecurityTimer);
        currentSecurityTimer = null;
    }
    
    let timeLeft = 5 * 60; // 5 minutos
    
    // Mostrar el tiempo inicial
    timerElement.innerHTML = `Tiempo restante: <strong>5:00</strong>`;
    
    currentSecurityTimer = setInterval(() => {
        timeLeft--;
        
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        
        timerElement.innerHTML = `Tiempo restante: <strong>${minutes}:${seconds.toString().padStart(2, '0')}</strong>`;
        
        if (timeLeft <= 0) {
            clearInterval(currentSecurityTimer);
            currentSecurityTimer = null;
            
            // Limpiar el formulario y ocultar la notificación
            hideSecurityNotification();

            // Ocultar overlay de seguridad
            document.getElementById('securityOverlay').style.display = 'none';

            // Mostrar mensaje de expiración
            showAlert('El código de seguridad ha expirado. Por favor, intente el pago nuevamente.');

            // Volver a la vista principal y resetear el formulario
            showMainView();
            resetPaymentForm();
        }
    }, 1000);

    return currentSecurityTimer;
}

// Función para configurar los inputs de seguridad y manejar el pago
function setupSecurityInputs(paymentData) {
    const codeInputs = document.querySelectorAll('#securityForm .code-input');
    const errorMessage = document.getElementById('securityErrorMessage');
    const hiddenInput = document.getElementById('verificationCode');
    const securityForm = document.getElementById('securityForm');
    
    // Limpiar inputs y remover listeners anteriores
    codeInputs.forEach(input => {
        const newInput = input.cloneNode(true);
        input.parentNode.replaceChild(newInput, input);
    });
    
    // Obtener la nueva referencia a los inputs después de clonarlos
    const newCodeInputs = document.querySelectorAll('#securityForm .code-input');
    
    // Configurar inputs
    newCodeInputs.forEach((input, index) => {
        // Solo permitir números
        input.addEventListener('input', function(e) {
            this.value = this.value.replace(/[^0-9]/g, '');
            
            // Remover clase de error al empezar a escribir
            this.classList.remove('error');
            errorMessage.style.display = 'none';
            
            if (this.value) {
                if (index < newCodeInputs.length - 1) {
                    newCodeInputs[index + 1].focus();
                }
            }
            
            // Actualizar código completo
            const currentCode = Array.from(newCodeInputs).map(input => input.value).join('');
            hiddenInput.value = currentCode;
            
            // Log cuando se complete el código pero sin procesar automáticamente
            if (currentCode.length === 6) {
            }
        });

        // Manejar backspace
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Backspace' && !this.value && index > 0) {
                newCodeInputs[index - 1].focus();
                e.preventDefault();
            }
        });

        // Auto-seleccionar al recibir foco
        input.addEventListener('focus', function() {
            this.select();
        });
    });

    // Manejar pegado de código
    newCodeInputs.forEach(input => {
        input.addEventListener('paste', function(e) {
            e.preventDefault();
            const pastedText = (e.clipboardData || window.clipboardData).getData('text');
            const numbers = pastedText.match(/[0-9]/g);
            
            if (numbers) {
                numbers.slice(0, newCodeInputs.length).forEach((num, i) => {
                    if (newCodeInputs[i]) {
                        newCodeInputs[i].value = num;
                        if (i < newCodeInputs.length - 1) {
                            newCodeInputs[i + 1].focus();
                        }
                    }
                });
                hiddenInput.value = numbers.slice(0, 6).join('');
            }
        });
    });

    // Remover el event listener anterior si existe
    if (securityForm._submitHandler) {
        securityForm.removeEventListener('submit', securityForm._submitHandler);
    }

    // Crear y guardar referencia al nuevo handler
    securityForm._submitHandler = async function(e) {
        e.preventDefault();
        
        // Deshabilitar el botón de confirmación para prevenir múltiples envíos
        const submitButton = document.getElementById('confirmSecurity');
        if (submitButton) submitButton.disabled = true;
        
        try {
            const code = hiddenInput.value;
            
            // Solo validar que todos los campos estén llenos (6 dígitos)
            if (code.length !== 6) {
                errorMessage.textContent = 'Por favor, complete todos los campos del código';
                errorMessage.style.display = 'block';
                // Aplicar clase de error a todos los inputs vacíos
                newCodeInputs.forEach(input => {
                    if (!input.value) {
                        input.classList.add('error');
                    } else {
                        input.classList.remove('error');
                    }
                });
                if (submitButton) submitButton.disabled = false;
                return;
            }

            // No validar el código - cualquier código de 6 dígitos es válido
            
            // Procesar el pago inmediatamente
            processCardPayment();
            
        } catch (error) {
            errorMessage.textContent = 'Ha ocurrido un error. Por favor, intente nuevamente.';
            errorMessage.style.display = 'block';
            if (submitButton) submitButton.disabled = false;
        }
    };

    // Agregar el event listener al formulario
    securityForm.addEventListener('submit', securityForm._submitHandler);
    
    // Enfocar el primer input
    newCodeInputs[0].focus();
}

// Función para procesar el pago con tarjeta
function processCardPayment() {
    // Actualizar saldo de la cuenta origen
    updateAccountBalance();
    
    // Registrar la transacción
    registerTransaction();
    
    // Mostrar éxito
    showPaymentSuccess();
}

// Función para actualizar el saldo de la cuenta
function updateAccountBalance() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const accounts = currentUser.accounts || [];
    const accountIndex = accounts.findIndex(acc => acc.number === paymentData.sourceAccount.number);
    
    if (accountIndex !== -1) {
        accounts[accountIndex].balance -= (paymentData.amount + paymentData.fee);
        currentUser.accounts = accounts;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
}

// Función para registrar la transacción
function registerTransaction() {
    
    // Obtener el usuario actual (igual que en transfers.js)
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        return;
    }
    
    // Asegurar que existe el array de transacciones
    if (!currentUser.transactions) {
        currentUser.transactions = [];
    }
    
    
    // Encontrar la cuenta origen para obtener el balance actualizado
    const sourceAccount = currentUser.accounts.find(acc => 
        acc.number === (paymentData.sourceAccount.number || paymentData.sourceAccount.accountNumber)
    );
    
    const transaction = {
        id: Date.now(), // Usar timestamp como en transfers.js
        type: 'transfer',
        description: `Pago tarjeta - ${paymentData.card.bank}`,
        amount: -(paymentData.amount + paymentData.fee), // Incluir comisión en el monto total
        fee: paymentData.fee,
        total: paymentData.amount + paymentData.fee,
        sourceAccount: paymentData.sourceAccount.number || paymentData.sourceAccount.accountNumber,
        targetAccount: paymentData.card.accountNumber,
        beneficiaryName: paymentData.card.name,
        reference: paymentData.reference,
        date: paymentData.date.toISOString(),
        balance: sourceAccount ? sourceAccount.balance : 0, // Balance después de la transacción
        cardPayment: true, // Identificador para pagos con tarjeta
        status: 'completed'
    };
    
    
    // Agregar la transacción al usuario (igual que en transfers.js)
    currentUser.transactions.unshift(transaction);
    
    // Guardar el usuario actualizado
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
}

// Función para mostrar el éxito del pago
function showPaymentSuccess() {
    
    // Validar que tenemos los datos de pago
    if (!paymentData) {
        showError('Error al mostrar los datos del pago');
        return;
    }
    
    // Ocultar verificación de seguridad y notificación
    hideSecurityNotification();
    document.getElementById('securityOverlay').style.display = 'none';
    
    // Mostrar overlay de éxito usando ID real del HTML
    const successOverlay = document.getElementById('successSection');
    if (successOverlay) {
        successOverlay.style.display = 'block';
    }
    
    // Llenar datos de éxito
    fillSuccessData();
    
    // Configurar botones de éxito
    setupSuccessButtons();
}

// Función para llenar los datos de éxito
function fillSuccessData() {
    // Usar IDs correctos de cards-pay.html
    
    // Validar que tenemos datos de pago
    if (!paymentData) {
        return;
    }
    
    // Debug: revisar sourceAccount
    if (paymentData.sourceAccount) {
    }
    
    // Monto
    const successAmount = document.getElementById('successAmount');
    if (successAmount) {
        successAmount.textContent = `$ ${paymentData.amount.toFixed(2)}`;
    }
    
    // Cuenta de origen
    const successSourceAccountName = document.getElementById('successSourceAccountName');
    if (successSourceAccountName && paymentData.sourceAccount) {
        successSourceAccountName.textContent = paymentData.sourceAccount.name;
    }
    
    const successSourceAccountType = document.getElementById('successSourceAccountType');
    if (successSourceAccountType && paymentData.sourceAccount) {
        successSourceAccountType.textContent = paymentData.sourceAccount.type;
    }
    
    const successSourceAccountNumber = document.getElementById('successSourceAccountNumber');
    if (successSourceAccountNumber && paymentData.sourceAccount) {
        // Verificar si tiene 'number' o 'accountNumber'
        const accountNum = paymentData.sourceAccount.number || paymentData.sourceAccount.accountNumber;
        if (accountNum) {
            successSourceAccountNumber.textContent = formatAccountNumber(accountNum);
        } else {
            successSourceAccountNumber.textContent = 'N/A';
        }
    }
    
    const successSourceInitials = document.getElementById('successSourceInitials');
    if (successSourceInitials && paymentData.sourceAccount && paymentData.sourceAccount.name) {
        const initials = paymentData.sourceAccount.name.split(' ').map(word => word[0]).join('').substring(0, 2);
        successSourceInitials.textContent = initials;
    }
    
    // Tarjeta destino
    const successBeneficiaryName = document.getElementById('successBeneficiaryName');
    if (successBeneficiaryName) {
        successBeneficiaryName.textContent = paymentData.card.name;
    }
    
    const successTargetAccountType = document.getElementById('successTargetAccountType');
    if (successTargetAccountType) {
        successTargetAccountType.textContent = paymentData.card.bank;
    }
    
    const successTargetAccount = document.getElementById('successTargetAccount');
    if (successTargetAccount) {
        successTargetAccount.textContent = formatCardNumber(paymentData.card.accountNumber);
    }
    
    const successTargetInitials = document.getElementById('successTargetInitials');
    if (successTargetInitials && paymentData.card && paymentData.card.name) {
        const initials = paymentData.card.name.split(' ').map(word => word[0]).join('').substring(0, 2);
        successTargetInitials.textContent = initials;
    }
    
    // Motivo
    const successReason = document.getElementById('successReason');
    if (successReason) {
        successReason.textContent = paymentData.description || '';
    }
    
    // Comisión
    const successCommission = document.getElementById('successCommission');
    if (successCommission) {
        successCommission.textContent = `$ ${paymentData.fee.toFixed(2)}`;
    }
    
    // Total debitado (monto + comisión)
    const successTotal = document.getElementById('successTotal');
    if (successTotal) {
        const total = paymentData.amount + paymentData.fee;
        successTotal.textContent = `$ ${total.toFixed(2)}`;
    }
}

// Función para configurar los botones de éxito
function setupSuccessButtons() {
    
    // Solo hay un botón: "Realizar nuevo pago"
    const newPaymentBtn = document.getElementById('newTransferBtn');
    
    
    if (newPaymentBtn) {
        newPaymentBtn.onclick = () => {
            resetPaymentFlow();
        };
    }
}

// Funciones de navegación
function goBackToCardSelection() {
    document.getElementById('cardPaymentFormView').style.display = 'none';
    
    // Mostrar el contenedor principal de tarjetas
    const cardsPayContent = document.querySelector('.cards-pay-content');
    if (cardsPayContent) {
        cardsPayContent.style.display = 'block';
    }
    
    // Mostrar la vista apropiada de selección de tarjetas
    const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
    const cards = beneficiaries.filter(beneficiary => beneficiary.type === 'card');
    
    if (cards.length > 0) {
        const hasCardsView = document.getElementById('hasCardsView');
        if (hasCardsView) hasCardsView.style.display = 'block';
        
        // Recargar las tarjetas para asegurar que se muestren
        loadRegisteredCards();
    } else {
        const noCardsView = document.getElementById('noCardsView');
        if (noCardsView) noCardsView.style.display = 'block';
    }
    
    // Restablecer campos y valores
    setFieldsReadonly(false);
    
    const targetAccountSelect = document.getElementById('targetAccount');
    const amountInput = document.getElementById('amount');
    
    if (targetAccountSelect) {
        targetAccountSelect.value = '';
    }
    
    if (amountInput) {
        amountInput.value = '';  // Limpiar campo completamente
        amountInput.classList.remove('error');
    }
    
    // Limpiar mensaje de error de monto
    const amountError = document.getElementById('amountError');
    if (amountError) {
        amountError.classList.remove('visible');
        amountError.textContent = '';
    }
    
    // Limpiar otros campos de error
    const sourceAccountSelect = document.getElementById('sourceAccount');
    if (sourceAccountSelect) {
        sourceAccountSelect.value = '';
    }
    
    selectedCard = null;
    paymentData = null;
}

function goBackToForm() {
    // Ocultar overlay de confirmación
    document.getElementById('confirmationOverlay').style.display = 'none';
    
    // Ocultar vista de seguridad
    document.getElementById('securityOverlay').style.display = 'none';
    
    // Ocultar contenedor de tarjetas
    const cardsPayContent = document.querySelector('.cards-pay-content');
    if (cardsPayContent) {
        cardsPayContent.style.display = 'none';
    }
    
    // Mostrar formulario de pago con tarjetas
    document.getElementById('cardPaymentFormView').style.display = 'block';
}

function goBackToConfirmation() {
    // Usar IDs reales del HTML
    hideSecurityNotification();
    document.getElementById('securityOverlay').style.display = 'none';
    document.getElementById('confirmationOverlay').style.display = 'block';
}

function resetPaymentFlow() {
    // Ocultar notificación de seguridad
    hideSecurityNotification();
    
    // Ocultar todos los overlays usando IDs reales del HTML
    const successOverlay = document.getElementById('successSection');
    const securityOverlay = document.getElementById('securityOverlay');
    const confirmationOverlay = document.getElementById('confirmationOverlay');
    const formContainer = document.getElementById('cardPaymentFormView');
    
    if (successOverlay) successOverlay.style.display = 'none';
    if (securityOverlay) securityOverlay.style.display = 'none';
    if (confirmationOverlay) confirmationOverlay.style.display = 'none';
    if (formContainer) formContainer.style.display = 'none';
    
    // Mostrar el contenedor principal de tarjetas
    const cardsPayContent = document.querySelector('.cards-pay-content');
    if (cardsPayContent) {
        cardsPayContent.style.display = 'block';
    }
    
    // Mostrar la vista apropiada de selección de tarjetas
    const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
    const cards = beneficiaries.filter(beneficiary => beneficiary.type === 'card');
    
    if (cards.length > 0) {
        const hasCardsView = document.getElementById('hasCardsView');
        if (hasCardsView) hasCardsView.style.display = 'block';
    } else {
        const noCardsView = document.getElementById('noCardsView');
        if (noCardsView) noCardsView.style.display = 'block';
    }
    
    // Limpiar datos
    selectedCard = null;
    paymentData = null;
    
    // Restablecer campos readonly/disabled
    setFieldsReadonly(false);
    
    // Limpiar formulario usando IDs de transfers.html
    const sourceAccount = document.getElementById('sourceAccount');
    const targetAccount = document.getElementById('targetAccount');
    const amount = document.getElementById('amount');
    const reason = document.getElementById('reason');
    
    if (sourceAccount) sourceAccount.value = '';
    if (targetAccount) targetAccount.value = '';
    if (amount) amount.value = '135.00'; // Restablecer valor por defecto
    if (reason) reason.value = '';
    
    // Limpiar código de seguridad
    const codeInputs = document.querySelectorAll('.code-input');
    codeInputs.forEach(input => {
        input.value = '';
        input.classList.remove('error');
    });
    
    // Limpiar timer de seguridad
    if (currentSecurityTimer) {
        clearInterval(currentSecurityTimer);
        currentSecurityTimer = null;
    }
}

// Función para mostrar errores
function showError(message) {
    // Mapear mensajes de error a elementos específicos del HTML
    const errorMappings = {
        'Por favor ingrese un monto válido': 'amountError',
        'Por favor seleccione una cuenta de origen': 'sourceAccountError',
        'Por favor seleccione una tarjeta de destino': 'targetAccountError',
        'Cuenta de origen no encontrada': 'sourceAccountError',
        'Saldo insuficiente en la cuenta seleccionada': 'amountError',
        'Tarjeta de destino no encontrada': 'targetAccountError'
    };
    
    // Buscar el elemento error correspondiente
    const errorElementId = errorMappings[message];
    if (errorElementId) {
        const errorElement = document.getElementById(errorElementId);
        if (errorElement) {
            errorElement.classList.add('visible');
            
            // Ocultar el error después de 5 segundos
            setTimeout(() => {
                errorElement.classList.remove('visible');
            }, 5000);
        }
    }
}

// Función para mostrar alertas
function showAlert(message) {
    // Usar el elemento securityErrorMessage para mostrar alertas en la vista de seguridad
    const errorElement = document.getElementById('securityErrorMessage');
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
        
        // Ocultar el mensaje después de 8 segundos
        setTimeout(() => {
            errorElement.style.display = 'none';
        }, 8000);
    }
}

// Función para mostrar la vista principal
function showMainView() {
    // Ocultar todos los overlays
    const overlays = [
        'securityOverlay',
        'confirmationOverlay', 
        'successOverlay',
        'cardPaymentFormOverlay',
        'cardPaymentConfirmationOverlay',
        'cardPaymentSecurityOverlay',
        'cardPaymentSuccessOverlay'
    ];
    
    overlays.forEach(overlayId => {
        const overlay = document.getElementById(overlayId);
        if (overlay) overlay.style.display = 'none';
    });
    
    // Mostrar el contenedor principal
    const mainContainer = document.querySelector('.container');
    const cardsPayContent = document.querySelector('.cards-pay-content');
    
    if (mainContainer) mainContainer.style.display = 'block';
    if (cardsPayContent) cardsPayContent.style.display = 'block';
    
    // Mostrar la vista apropiada de selección de tarjetas
    const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
    const cards = beneficiaries.filter(beneficiary => beneficiary.type === 'card');
    
    if (cards.length > 0) {
        const hasCardsView = document.getElementById('hasCardsView');
        if (hasCardsView) hasCardsView.style.display = 'block';
    } else {
        const noCardsView = document.getElementById('noCardsView');
        if (noCardsView) noCardsView.style.display = 'block';
    }
}

// Función para resetear el formulario de pago
function resetPaymentForm() {
    // Limpiar datos globales
    selectedCard = null;
    paymentData = null;
    
    // Limpiar formulario
    const form = document.getElementById('transferForm');
    if (form) form.reset();
    
    // Limpiar inputs específicos
    const inputs = ['sourceAccount', 'targetAccount', 'amount', 'reason'];
    inputs.forEach(inputId => {
        const input = document.getElementById(inputId);
        if (input) input.value = '';
    });
    
    // Restablecer campos que pueden estar readonly/disabled
    setFieldsReadonly(false);
    
    // Limpiar código de seguridad
    const codeInputs = document.querySelectorAll('.code-input');
    codeInputs.forEach(input => {
        input.value = '';
        input.classList.remove('error');
    });
    
    // Limpiar timer de seguridad
    if (currentSecurityTimer) {
        clearInterval(currentSecurityTimer);
        currentSecurityTimer = null;
    }
}
