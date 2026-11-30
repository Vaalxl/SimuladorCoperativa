// Función para generar números de referencia de 7 dígitos
function generateReferenceNumber() {
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

document.addEventListener('DOMContentLoaded', function() {
    // Elementos de las vistas
    const mainView = document.querySelector('.pay-services-main');
    const formView = document.querySelector('.payment-form-view');
    const confirmationView = document.querySelector('.payment-confirmation-view');
    const securityView = document.querySelector('.payment-security-view');
    const successView = document.querySelector('.payment-success-view');

    // Elementos del formulario
    const sourceAccountSelect = document.getElementById('sourceAccount');
    const serviceProviderSelect = document.getElementById('serviceProvider');
    const paymentServiceTitle = document.getElementById('paymentServiceTitle');

    // Botones de servicios
    const serviceButtons = document.querySelectorAll('.service-option');
    
    // Botones de navegación
    const backToMainBtn = document.getElementById('backToMain');
    const backToFormBtn = document.getElementById('backToForm');

    // Elementos del stepper
    const stepper = document.querySelector('.stepper');
    const stepperDots = document.querySelectorAll('.stepper .dot');

    // Función para actualizar el stepper
    function updateStepper(step) {
        if (!stepper || !stepperDots.length) return;
        
        // Resetear todos los dots
        stepperDots.forEach(dot => dot.classList.remove('active'));
        
        // Activar el dot correspondiente al paso actual
        if (step >= 0 && step < stepperDots.length) {
            stepperDots[step].classList.add('active');
        }
    }

    // Función para mostrar/ocultar el stepper
    function toggleStepper(show) {
        if (!stepper) return;
        
        if (show) {
            stepper.style.display = 'flex';
        } else {
            stepper.style.display = 'none';
        }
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

    // Cargar datos de proveedores desde localStorage
    function getServiceProviders() {
        const storedServices = localStorage.getItem('serviceProviders');
        if (storedServices) {
            return JSON.parse(storedServices);
        }
        // Fallback si no hay datos en localStorage
        return {
            'default': [
                { value: 'provider1', text: 'Proveedor 1' },
                { value: 'provider2', text: 'Proveedor 2' },
                { value: 'provider3', text: 'Proveedor 3' }
            ]
        };
    }

    const serviceProviders = getServiceProviders();

    // Nombres de servicios (actualizados según los nuevos data-service)
    const serviceNames = {
        'water': 'Agua',
        'bomberos': 'Bomberos',
        'catalogo': 'Catálogo',
        'consejo-judicatura': 'Consejo Judicatura',
        'consejo-nacional-electoral': 'Consejo Nacional Electoral',
        'entidades-financieras': 'Entidades Financieras',
        'iess': 'Iess',
        'luz': 'Luz',
        'municipio': 'Municipio',
        'peaje': 'Peaje',
        'planes': 'Planes',
        'recargas': 'Recargas',
        'recaudaciones': 'Recaudaciones',
        'registro-propiedad': 'Registro de la Propiedad',
        'registro-mercantil': 'Registro Mercantil',
        'sri': 'Sri',
        'telefono': 'Teléfono',
        'tiendas': 'Tiendas',
        'transito': 'Tránsito',
        'varios': 'Varios'
    };

    // Event listeners para botones de servicios
    serviceButtons.forEach(button => {
        button.addEventListener('click', function() {
            const serviceType = this.getAttribute('data-service');
            showPaymentForm(serviceType);
        });
    });

    // Event listeners para navegación con confirmación de salida
    backToMainBtn.addEventListener('click', (e) => {
        e.preventDefault();
        showExitConfirmationModal(() => {
            showView('main');
        });
    });
    backToFormBtn.addEventListener('click', () => showView('form'));

    // Event listener para mostrar segunda columna cuando se selecciona un servicio
    serviceProviderSelect.addEventListener('change', function() {
        if (this.value) {
            showSecondColumn();
            // Actualizar label de account si estamos en SRI y se selecciona sri-rimpe
            const serviceType = currentServiceType;
            if (serviceType === 'sri') {
                updateAccountFieldLabel(serviceType, this.value);
            }
        } else {
            hideSecondColumn();
        }
    });

    // Función para mostrar vistas
    function showView(viewName) {
        // Ocultar todas las vistas
        mainView.classList.add('hidden');
        formView.classList.add('hidden');
        confirmationView.classList.add('hidden');
        securityView.classList.add('hidden');
        successView.classList.add('hidden');

        // Mostrar la vista solicitada y actualizar stepper
        switch(viewName) {
            case 'main':
                // Limpiar errores de los campos de monto
                const waterAmountInput = document.getElementById('waterAmount');
                const rechargeAmountSelect = document.getElementById('rechargeAmount');
                
                if (waterAmountInput) {
                    waterAmountInput.classList.remove('error');
                    const errorElement = document.getElementById('waterAmountError');
                    if (errorElement) {
                        errorElement.classList.remove('visible');
                        errorElement.textContent = '';
                    }
                }
                
                if (rechargeAmountSelect) {
                    rechargeAmountSelect.classList.remove('error');
                    const errorElement = document.getElementById('rechargeAmountError');
                    if (errorElement) {
                        errorElement.classList.remove('visible');
                        errorElement.textContent = '';
                    }
                }
                
                mainView.classList.remove('hidden');
                toggleStepper(false); // Ocultar stepper en vista principal
                break;
            case 'form':
                formView.classList.remove('hidden');
                toggleStepper(true);
                updateStepper(0); // Paso 1: Formulario
                break;
            case 'confirmation':
                confirmationView.classList.remove('hidden');
                toggleStepper(true);
                updateStepper(1); // Paso 2: Confirmación
                break;
            case 'security':
                securityView.classList.remove('hidden');
                toggleStepper(true);
                updateStepper(2); // Paso 3: Seguridad
                break;
            case 'success':
                successView.classList.remove('hidden');
                toggleStepper(true);
                updateStepper(3); // Paso 4: Éxito
                break;
        }
    }

    // Función para mostrar el formulario de pago
    function showPaymentForm(serviceType) {
        // Almacenar el tipo de servicio actual
        currentServiceType = serviceType;
        
        // Ocultar cuadro de "NO TIENE DEUDA" al cambiar de servicio
        hideNoDebtInfo();
        
        // Reset service states al cambiar de servicio
        waterServiceConsulted = false;
        telefonoServiceConsulted = false;
        luzServiceConsulted = false;
        iessServiceConsulted = false;
        sriServiceConsulted = false;
        
        // Actualizar título
        const serviceName = serviceNames[serviceType] || 'Servicio';
        paymentServiceTitle.textContent = `Pagar servicio - ${serviceName}`;

        // Cargar proveedores
        loadServiceProviders(serviceType);
        
        // Cargar cuentas del usuario
        loadUserAccounts();

        // Resetear formulario a una columna
        hideSecondColumn();

        // Mostrar vista del formulario
        showView('form');
    }

    // Función para mostrar la segunda columna
    function showSecondColumn() {
        const formGrid = document.getElementById('formGrid');
        const secondColumn = document.getElementById('secondColumn');
        
        formGrid.classList.remove('single-column');
        secondColumn.classList.remove('hidden');
    }

    // Función para ocultar la segunda columna
    function hideSecondColumn() {
        const formGrid = document.getElementById('formGrid');
        const secondColumn = document.getElementById('secondColumn');
        
        formGrid.classList.add('single-column');
        secondColumn.classList.add('hidden');
    }

    // Función para actualizar el label del campo de cuenta según el servicio
    function updateAccountFieldLabel(serviceType, providerValue = null) {
        const accountLabel = document.querySelector('label[for="accountNumber"]');
        const accountInput = document.getElementById('accountNumber');
        const amountGroup = document.getElementById('amountGroup');
        const helperText = document.getElementById('accountNumberHelper');
        
        if (!accountLabel || !accountInput) return;
        
        let labelText = 'NÚMERO DE CUENTA';
        let placeholderText = 'Ingrese el número de cuenta';
        let showHelper = false;
        
        switch(serviceType) {
            case 'sri': // SRI
                // Verificar si es sri-rimpe para cambiar el label a RUC
                if (providerValue === 'sri-rimpe') {
                    labelText = 'RUC';
                    placeholderText = 'Ingrese el RUC';
                    showHelper = false;
                } else {
                    labelText = 'PLACA/RAMV';
                    placeholderText = 'Ingrese la placa o RAMV';
                    showHelper = true;
                }
                break;
            case 'iess': // IESS
                labelText = 'NÚMERO DE PLANILLA';
                placeholderText = 'NÚMERO DE PLANILLA';
                showHelper = true;
                break;
            case 'recargas': // Recargas
                labelText = 'NÚMERO DE SERVICIO';
                placeholderText = 'Ingrese el número de servicio';
                showHelper = false;
                break;
            case 'registro-propiedad': // Registro de la Propiedad
                labelText = 'NÚMERO DE PROFORMA';
                placeholderText = 'Ingrese el número de proforma';
                showHelper = true;
                break;
            case 'consejo-judicatura': // Consejo de la Judicatura
                labelText = 'Número de tarjeta';
                placeholderText = 'Número de tarjeta';
                showHelper = true;
                break;
            default:
                labelText = 'NÚMERO DE CUENTA';
                placeholderText = 'Ingrese el número de cuenta';
                showHelper = false;
                break;
        }
        
        accountLabel.textContent = labelText;
        accountInput.placeholder = placeholderText;
        
        // Actualizar texto del helper y mostrar/ocultar
        if (helperText) {
            if (showHelper) {
                // Establecer el texto del helper según el servicio
                if (serviceType === 'sri') {
                    helperText.textContent = 'PLACA/RAMV debe tener almenos 6 caracteres';
                } else if (serviceType === 'registro-propiedad') {
                    helperText.textContent = 'NÚMERO DE PROFORMA debe tener almenos 1 caracteres';
                } else if (serviceType === 'iess') {
                    helperText.textContent = 'NÚMERO DE PLANILLA debe tener almenos 7 caracteres';
                } else if (serviceType === 'consejo-judicatura') {
                    helperText.textContent = 'El número de tarjeta debe tener al menos 7 dígitos numéricos';
                }
                helperText.classList.remove('hidden');
            } else {
                helperText.classList.add('hidden');
            }
        }
        
        // Mostrar/ocultar campo de cuotas solo para Consejo de la Judicatura
        const quotasGroup = document.getElementById('quotasGroup');
        if (quotasGroup) {
            if (serviceType === 'consejo-judicatura') {
                quotasGroup.classList.remove('hidden');
                document.getElementById('quotasNumber').required = true;
            } else {
                quotasGroup.classList.add('hidden');
                document.getElementById('quotasNumber').required = false;
                document.getElementById('quotasNumber').value = ''; // Limpiar valor
            }
        }
        
        // Mostrar/ocultar campo de monto solo para Recargas
        if (amountGroup) {
            if (serviceType === 'recargas') { // Recargas
                amountGroup.classList.remove('hidden');
                document.getElementById('rechargeAmount').required = true;
            } else {
                amountGroup.classList.add('hidden');
                document.getElementById('rechargeAmount').required = false;
                document.getElementById('rechargeAmount').value = ''; // Limpiar selección
            }
        }
        
        // Mostrar/ocultar campos específicos para Agua
        const waterFields = document.getElementById('waterServiceFields');
        if (waterFields) {
            if (serviceType === 'water' || serviceType === 'telefono' || serviceType === 'luz' || serviceType === 'iess' || serviceType === 'sri') {
                waterFields.classList.remove('hidden');
                // Reset service state
                hideWaterInfoBox();
                hideWaterAmountFields(); // Ocultar campos de monto inicialmente
                document.getElementById('waterAmount').value = '';
                const radioButtons = document.querySelectorAll('input[name="waterAmountType"]');
                radioButtons.forEach(radio => radio.checked = false);
                
                // Actualizar valores según el tipo de servicio
                const waterAmountInput = document.getElementById('waterAmount');
                const maxAmountRadio = document.getElementById('maxAmount');
                const maxAmountLabel = document.querySelector('label[for="maxAmount"]');
                
                if (serviceType === 'water') {
                    if (waterAmountInput) {
                        waterAmountInput.max = '10';
                        waterAmountInput.placeholder = 'Ingrese el monto';
                    }
                    if (maxAmountRadio && maxAmountLabel) {
                        maxAmountRadio.value = '10.00';
                        maxAmountLabel.textContent = '$10.00';
                    }
                } else if (serviceType === 'telefono') {
                    if (waterAmountInput) {
                        waterAmountInput.max = '15';
                        waterAmountInput.placeholder = 'Ingrese el monto';
                    }
                    if (maxAmountRadio && maxAmountLabel) {
                        maxAmountRadio.value = '15.00';
                        maxAmountLabel.textContent = '$15.00';
                    }
                } else if (serviceType === 'luz') {
                    if (waterAmountInput) {
                        waterAmountInput.max = '25';
                        waterAmountInput.placeholder = 'Ingrese el monto';
                    }
                    if (maxAmountRadio && maxAmountLabel) {
                        maxAmountRadio.value = '25.00';
                        maxAmountLabel.textContent = '$25.00';
                    }
                } else if (serviceType === 'iess') {
                    if (waterAmountInput) {
                        waterAmountInput.max = '50';
                        waterAmountInput.placeholder = 'Ingrese el monto';
                    }
                    if (maxAmountRadio && maxAmountLabel) {
                        maxAmountRadio.value = '50.00';
                        maxAmountLabel.textContent = '$50.00';
                    }
                } else if (serviceType === 'sri') {
                    if (waterAmountInput) {
                        waterAmountInput.max = '100';
                        waterAmountInput.placeholder = 'Ingrese el monto';
                    }
                    if (maxAmountRadio && maxAmountLabel) {
                        maxAmountRadio.value = '100.00';
                        maxAmountLabel.textContent = '$100.00';
                    }
                }
            } else {
                waterFields.classList.add('hidden');
                hideWaterInfoBox();
                hideWaterAmountFields();
            }
        }
        
        // Actualizar texto del botón según el tipo de servicio
        updateSubmitButtonText(serviceType);
    }

    // Función para cargar proveedores de servicio
    function loadServiceProviders(serviceType) {
        let providers = serviceProviders[serviceType] || serviceProviders['default'];
        
        // Si aún no hay proveedores, usar un array por defecto
        if (!providers || !Array.isArray(providers)) {
            providers = [
                { value: 'provider1', text: 'Proveedor 1' },
                { value: 'provider2', text: 'Proveedor 2' },
                { value: 'provider3', text: 'Proveedor 3' }
            ];
        }
        
        serviceProviderSelect.innerHTML = '<option value="">Seleccione un proveedor</option>';
        
        providers.forEach(provider => {
            const option = document.createElement('option');
            option.value = provider.value;
            option.textContent = provider.text;
            serviceProviderSelect.appendChild(option);
        });
        
        // Actualizar el label del campo de cuenta
        updateAccountFieldLabel(serviceType);
    }

    // Función para cargar cuentas del usuario
    function loadUserAccounts() {
        // Obtener cuentas del localStorage (similar a transferencias)
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        sourceAccountSelect.innerHTML = '<option value="">Seleccione una cuenta</option>';
        
        if (currentUser && currentUser.accounts) {
            currentUser.accounts.forEach(account => {
                const option = document.createElement('option');
                option.value = account.number;
                option.textContent = `${account.name} - ${account.number} ($${account.balance.toFixed(2)})`;
                sourceAccountSelect.appendChild(option);
            });
        }
    }

    // Variables para almacenar datos del pago
    let currentPaymentData = {};
    let currentServiceType = null;
    let currentSecurityTimer = null;

    // Función para calcular la comisión según el tipo de servicio
    function calculateCommission(serviceType) {
        switch(serviceType) {
            case 'water':
            case 'telefono':
            case 'luz':
            case 'iess':
            case 'sri':
                return 0.31;
            default:
                return 0.00;
        }
    }

    // Event listener para el formulario
    document.getElementById('paymentForm').addEventListener('submit', function(e) {
        e.preventDefault();
        processPaymentForm();
    });

    // Función para validar saldo disponible
    function validateAmountWithBalance(amountValue, sourceAccountValue) {
        if (!amountValue || parseFloat(amountValue) <= 0) {
            return true; // No validar si está vacío, solo si hay valor
        }

        if (!sourceAccountValue) {
            return true; // No validar si no hay cuenta origen seleccionada
        }

        const userData = JSON.parse(localStorage.getItem('currentUser'));
        const selectedAccount = userData?.accounts?.find(acc => acc.number === sourceAccountValue);
        const accountBalance = selectedAccount?.balance || 0;
        const transferAmount = parseFloat(amountValue);
        const commission = calculateCommission(currentServiceType);
        const totalRequired = transferAmount + commission;

        return totalRequired <= accountBalance;
    }

    // Función para obtener el mensaje de error
    function getAmountErrorMessage(amountValue, sourceAccountValue) {
        const userData = JSON.parse(localStorage.getItem('currentUser'));
        const selectedAccount = userData?.accounts?.find(acc => acc.number === sourceAccountValue);
        const accountBalance = selectedAccount?.balance || 0;
        const commission = calculateCommission(currentServiceType);

        return `El monto no puede exceder el saldo disponible de $${accountBalance.toFixed(2)} (+ comisión)`;
    }

    // Validación en tiempo real del monto de agua
    const waterAmountInput = document.getElementById('waterAmount');
    if (waterAmountInput) {
        waterAmountInput.addEventListener('input', function() {
            if (!this.value || parseFloat(this.value) <= 0) {
                this.classList.remove('error');
                const errorElement = document.getElementById('waterAmountError');
                if (errorElement) {
                    errorElement.classList.remove('visible');
                }
                return;
            }

            const isValid = validateAmountWithBalance(this.value, sourceAccountSelect.value);
            
            if (!isValid) {
                this.classList.add('error');
                const errorElement = document.getElementById('waterAmountError');
                if (errorElement) {
                    errorElement.textContent = getAmountErrorMessage(this.value, sourceAccountSelect.value);
                    errorElement.classList.add('visible');
                }
            } else {
                this.classList.remove('error');
                const errorElement = document.getElementById('waterAmountError');
                if (errorElement) {
                    errorElement.classList.remove('visible');
                }
            }
        });
    }

    // Validación en tiempo real del monto de recargas
    const rechargeAmountSelect = document.getElementById('rechargeAmount');
    if (rechargeAmountSelect) {
        rechargeAmountSelect.addEventListener('change', function() {
            const isValid = validateAmountWithBalance(this.value, sourceAccountSelect.value);
            
            if (!isValid) {
                this.classList.add('error');
                const errorElement = document.getElementById('rechargeAmountError');
                if (errorElement) {
                    errorElement.textContent = getAmountErrorMessage(this.value, sourceAccountSelect.value);
                    errorElement.classList.add('visible');
                }
            } else {
                this.classList.remove('error');
                const errorElement = document.getElementById('rechargeAmountError');
                if (errorElement) {
                    errorElement.classList.remove('visible');
                }
            }
        });
    }

    // Event listener para confirmar pago
    document.getElementById('confirmPayment').addEventListener('click', function() {
        showView('security');
        setupSecurityForm();
        // Iniciar temporizador inmediatamente
        startSecurityTimer();
        // Mostrar notificación
        showSecurityNotification();
    });

    // Event listeners para la vista de seguridad
    document.getElementById('cancelSecurity').addEventListener('click', function(e) {
        e.preventDefault();
        showExitConfirmationModal(() => {
            if (currentSecurityTimer) {
                clearInterval(currentSecurityTimer);
                currentSecurityTimer = null;
            }
            hideSecurityNotification();
            showView('main');
        });
    });

    document.getElementById('resendSecurityCode').addEventListener('click', function() {
        // Limpiar campos
        document.querySelectorAll('.code-input').forEach(input => {
            input.value = '';
            input.classList.remove('error');
        });
        // Limpiar mensaje de error
        document.getElementById('securityErrorMessage').textContent = '';
        // Reiniciar temporizador inmediatamente
        startSecurityTimer();
        // Mostrar nueva notificación
        showSecurityNotification();
    });

    document.getElementById('securityForm').addEventListener('submit', function(e) {
        e.preventDefault();
        validateSecurityCode();
    });

    // Función para procesar el formulario de pago
    function processPaymentForm() {
        // Obtener datos del formulario
        const sourceAccount = sourceAccountSelect.value;
        const serviceProvider = serviceProviderSelect.value;
        const serviceProviderText = serviceProviderSelect.options[serviceProviderSelect.selectedIndex].text;
        const accountNumber = document.getElementById('accountNumber').value;
        
        // Verificar si es cualquier otro servicio (excepto Agua, Recargas, Teléfono, Luz, IESS y SRI) para mostrar "NO TIENE DEUDA"
        if (currentServiceType !== 'water' && currentServiceType !== 'recargas' && currentServiceType !== 'telefono' && currentServiceType !== 'luz' && currentServiceType !== 'iess' && currentServiceType !== 'sri') {
            showNoDebtInfo();
            return; // No continuar con el flujo normal
        }
        
        // Manejar servicio de Agua
        if (currentServiceType === 'water') { // Agua
            if (!waterServiceConsulted) {
                // Primera vez: mostrar cuadro informativo y cambiar botón a "Pagar"
                showWaterInfoBox();
                return; // No continuar con el flujo normal aún
            }
            // Segunda vez (después de consultar): validar campos y continuar
            const waterAmount = document.getElementById('waterAmount').value;
            if (!waterAmount) {
                alert('Por favor, ingrese el monto a pagar.');
                return;
            }
        }
        
        // Manejar servicio de Teléfono
        if (currentServiceType === 'telefono') { // Teléfono
            if (!telefonoServiceConsulted) {
                // Primera vez: mostrar cuadro informativo y cambiar botón a "Pagar"
                showTelefonoInfoBox();
                return; // No continuar con el flujo normal aún
            }
            // Segunda vez (después de consultar): validar campos y continuar
            const waterAmount = document.getElementById('waterAmount').value; // Reutiliza el campo de agua
            if (!waterAmount) {
                alert('Por favor, ingrese el monto a pagar.');
                return;
            }
        }
        
        // Manejar servicio de Luz
        if (currentServiceType === 'luz') { // Luz
            if (!luzServiceConsulted) {
                // Primera vez: mostrar cuadro informativo y cambiar botón a "Pagar"
                showLuzInfoBox();
                return; // No continuar con el flujo normal aún
            }
            // Segunda vez (después de consultar): validar campos y continuar
            const waterAmount = document.getElementById('waterAmount').value; // Reutiliza el campo de agua
            if (!waterAmount) {
                alert('Por favor, ingrese el monto a pagar.');
                return;
            }
        }
        
        // Manejar servicio de IESS
        if (currentServiceType === 'iess') { // IESS
            if (!iessServiceConsulted) {
                // Primera vez: mostrar cuadro informativo y cambiar botón a "Pagar"
                showIessInfoBox();
                return; // No continuar con el flujo normal aún
            }
            // Segunda vez (después de consultar): validar campos y continuar
            const waterAmount = document.getElementById('waterAmount').value; // Reutiliza el campo de agua
            if (!waterAmount) {
                alert('Por favor, ingrese el monto a pagar.');
                return;
            }
        }
        
        // Manejar servicio de SRI
        if (currentServiceType === 'sri') { // SRI
            if (!sriServiceConsulted) {
                // Primera vez: mostrar cuadro informativo y cambiar botón a "Pagar"
                showSriInfoBox();
                return; // No continuar con el flujo normal aún
            }
            // Segunda vez (después de consultar): validar campos y continuar
            const waterAmount = document.getElementById('waterAmount').value; // Reutiliza el campo de agua
            if (!waterAmount) {
                alert('Por favor, ingrese el monto a pagar.');
                return;
            }
        }
        
        // Obtener el servicio actual del título
        const titleText = paymentServiceTitle.textContent;
        const serviceName = titleText.replace('Pagar servicio - ', '');

        // Obtener el monto
        let amount = 10.00; // Monto por defecto
        
        // Si es servicio de recargas, usar el monto seleccionado
        if (currentServiceType === 'recargas') { // Recargas
            const rechargeAmountSelect = document.getElementById('rechargeAmount');
            if (rechargeAmountSelect && rechargeAmountSelect.value) {
                amount = parseFloat(rechargeAmountSelect.value);
            }
        }
        // Si es servicio de agua, teléfono, luz, iess o sri, usar el monto ingresado del campo de agua
        else if (currentServiceType === 'water' || currentServiceType === 'telefono' || currentServiceType === 'luz' || currentServiceType === 'iess' || currentServiceType === 'sri') {
            const waterAmountInput = document.getElementById('waterAmount');
            if (waterAmountInput && waterAmountInput.value) {
                amount = parseFloat(waterAmountInput.value);
            }
        }
        
        // Calcular comisión según el tipo de servicio
        const commission = calculateCommission(currentServiceType);
        const total = amount + commission;

        // Validar saldo disponible
        const userData = JSON.parse(localStorage.getItem('currentUser'));
        const selectedAccount = userData?.accounts?.find(acc => acc.number === sourceAccount);
        const accountBalance = selectedAccount?.balance || 0;

        if (total > accountBalance) {
            const errorMsg = `El monto no puede exceder el saldo disponible de $${accountBalance.toFixed(2)} (+ comisión)`;
            
            // Mostrar error en el campo de monto correspondiente
            if (currentServiceType === 'recargas') {
                const rechargeAmountSelect = document.getElementById('rechargeAmount');
                if (rechargeAmountSelect) {
                    rechargeAmountSelect.classList.add('error');
                    const errorElement = document.getElementById('rechargeAmountError');
                    if (errorElement) {
                        errorElement.textContent = errorMsg;
                        errorElement.classList.add('visible');
                    }
                }
            } else if (currentServiceType === 'water' || currentServiceType === 'telefono' || currentServiceType === 'luz' || currentServiceType === 'iess' || currentServiceType === 'sri') {
                const waterAmountInput = document.getElementById('waterAmount');
                if (waterAmountInput) {
                    waterAmountInput.classList.add('error');
                    const errorElement = document.getElementById('waterAmountError');
                    if (errorElement) {
                        errorElement.textContent = errorMsg;
                        errorElement.classList.add('visible');
                    }
                }
            }
            
            return;
        }

        // Almacenar datos del pago
        currentPaymentData = {
            serviceType: currentServiceType,
            sourceAccount: sourceAccount,
            serviceProvider: serviceProvider,
            serviceProviderText: serviceProviderText,
            serviceName: serviceName,
            accountNumber: accountNumber,
            amount: amount,
            commission: commission,
            total: total
        };

        // Llenar datos de confirmación
        fillConfirmationData();
        
        // Mostrar vista de confirmación
        showView('confirmation');
    }

    // Función para mostrar el cuadro informativo "NO TIENE DEUDA"
    function showNoDebtInfo() {
        const noDebtBox = document.getElementById('noDebtInfo');
        if (noDebtBox) {
            noDebtBox.style.display = 'flex';
            // El cuadro permanece visible hasta que el usuario cambie de servicio o navegue
        }
    }

    // Función para ocultar el cuadro informativo "NO TIENE DEUDA"
    function hideNoDebtInfo() {
        const noDebtBox = document.getElementById('noDebtInfo');
        if (noDebtBox) {
            noDebtBox.style.display = 'none';
        }
    }

    // Variables para controlar el estado de los servicios de consulta
    let waterServiceConsulted = false;
    let telefonoServiceConsulted = false;
    let luzServiceConsulted = false;
    let iessServiceConsulted = false;
    let sriServiceConsulted = false;

    // Función para actualizar el texto del botón de envío
    function updateSubmitButtonText(serviceType) {
        const submitButton = document.getElementById('submitButton');
        if (submitButton) {
            if (serviceType === 'recargas') { // Recargas
                submitButton.textContent = 'Pagar';
            } else if (serviceType === 'water') { // Agua
                submitButton.textContent = waterServiceConsulted ? 'Pagar' : 'Consultar';
            } else if (serviceType === 'telefono') { // Teléfono
                submitButton.textContent = telefonoServiceConsulted ? 'Pagar' : 'Consultar';
            } else if (serviceType === 'luz') { // Luz
                submitButton.textContent = luzServiceConsulted ? 'Pagar' : 'Consultar';
            } else if (serviceType === 'iess') { // IESS
                submitButton.textContent = iessServiceConsulted ? 'Pagar' : 'Consultar';
            } else if (serviceType === 'sri') { // SRI
                submitButton.textContent = sriServiceConsulted ? 'Pagar' : 'Consultar';
            } else {
                submitButton.textContent = 'Consultar';
            }
        }
    }

    // Función para mostrar el cuadro informativo de agua
    function showWaterInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            // Llenar con datos simulados
            document.getElementById('waterIdentification').textContent = document.getElementById('accountNumber').value || '-';
            document.getElementById('waterDescription').textContent = 'SERVICIO DE AGUA POTABLE';
            document.getElementById('waterMaxValue').textContent = '$10.00'; // Cambiado a $10.00
            document.getElementById('waterCommission').textContent = '$0.31';
            
            waterInfoBox.style.display = 'block';
            
            // Mostrar campos de monto después de consultar
            showWaterAmountFields();
            
            waterServiceConsulted = true;
            updateSubmitButtonText('water');
        }
    }

    // Función para ocultar el cuadro informativo de agua
    function hideWaterInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            waterInfoBox.style.display = 'none';
        }
        waterServiceConsulted = false;
    }

    // Función para mostrar los campos de monto de agua
    function showWaterAmountFields() {
        const waterAmountGroup = document.getElementById('waterAmountGroup');
        const waterRadioGroup = document.getElementById('waterRadioGroup');
        
        if (waterAmountGroup) {
            waterAmountGroup.classList.remove('hidden');
        }
        if (waterRadioGroup) {
            waterRadioGroup.classList.remove('hidden');
        }
    }

    // Función para ocultar los campos de monto de agua
    function hideWaterAmountFields() {
        const waterAmountGroup = document.getElementById('waterAmountGroup');
        const waterRadioGroup = document.getElementById('waterRadioGroup');
        
        if (waterAmountGroup) {
            waterAmountGroup.classList.add('hidden');
        }
        if (waterRadioGroup) {
            waterRadioGroup.classList.add('hidden');
        }
    }

    // Función para mostrar el cuadro informativo de teléfono (reutiliza elementos de agua)
    function showTelefonoInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            // Llenar con datos simulados para teléfono
            document.getElementById('waterIdentification').textContent = document.getElementById('accountNumber').value || '-';
            document.getElementById('waterDescription').textContent = 'SERVICIO DE TELEFONO';
            document.getElementById('waterMaxValue').textContent = '$15.00';
            document.getElementById('waterCommission').textContent = '$0.31';
            
            waterInfoBox.style.display = 'block';
            
            // Mostrar campos de monto después de consultar
            showWaterAmountFields();
            
            telefonoServiceConsulted = true;
            updateSubmitButtonText('telefono');
        }
    }

    // Función para ocultar el cuadro informativo de teléfono (reutiliza elementos de agua)
    function hideTelefonoInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            waterInfoBox.style.display = 'none';
        }
        telefonoServiceConsulted = false;
    }

    // Función para mostrar los campos de monto de teléfono (reutiliza elementos de agua)
    function showTelefonoAmountFields() {
        showWaterAmountFields(); // Reutiliza la función de agua
        // Los valores ya se actualizaron en el cambio de servicio
    }

    // Función para ocultar los campos de monto de teléfono (reutiliza elementos de agua)
    function hideTelefonoAmountFields() {
        hideWaterAmountFields(); // Reutiliza la función de agua
    }

    // Función para mostrar el cuadro informativo de luz (reutiliza elementos de agua)
    function showLuzInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            // Llenar con datos simulados para luz
            document.getElementById('waterIdentification').textContent = document.getElementById('accountNumber').value || '-';
            document.getElementById('waterDescription').textContent = 'SERVICIO DE LUZ ELECTRICA';
            document.getElementById('waterMaxValue').textContent = '$25.00';
            document.getElementById('waterCommission').textContent = '$0.31';
            
            waterInfoBox.style.display = 'block';
            
            // Mostrar campos de monto después de consultar
            showLuzAmountFields();
            
            luzServiceConsulted = true;
            updateSubmitButtonText('luz');
        }
    }

    // Función para ocultar el cuadro informativo de luz (reutiliza elementos de agua)
    function hideLuzInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            waterInfoBox.style.display = 'none';
        }
        luzServiceConsulted = false;
    }

    // Función para mostrar los campos de monto de luz (reutiliza elementos de agua)
    function showLuzAmountFields() {
        showWaterAmountFields(); // Reutiliza la función de agua
        // Los valores ya se actualizaron en el cambio de servicio
    }

    // Función para ocultar los campos de monto de luz (reutiliza elementos de agua)
    function hideLuzAmountFields() {
        hideWaterAmountFields(); // Reutiliza la función de agua
    }

    // Función para mostrar el cuadro informativo de IESS (reutiliza elementos de agua)
    function showIessInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            // Obtener el nombre del usuario actual
            const currentUser = JSON.parse(localStorage.getItem('currentUser'));
            const userName = currentUser ? currentUser.name : 'USUARIO';
            
            // Llenar con datos simulados para IESS
            document.getElementById('waterIdentification').textContent = document.getElementById('accountNumber').value || '-';
            document.getElementById('waterDescription').textContent = userName.toUpperCase();
            document.getElementById('waterMaxValue').textContent = '$50.00';
            document.getElementById('waterCommission').textContent = '$0.31';
            
            waterInfoBox.style.display = 'block';
            
            // Mostrar campos de monto después de consultar
            showIessAmountFields();
            
            iessServiceConsulted = true;
            updateSubmitButtonText('iess');
        }
    }

    // Función para ocultar el cuadro informativo de IESS (reutiliza elementos de agua)
    function hideIessInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            waterInfoBox.style.display = 'none';
        }
        iessServiceConsulted = false;
    }

    // Función para mostrar los campos de monto de IESS (reutiliza elementos de agua)
    function showIessAmountFields() {
        showWaterAmountFields(); // Reutiliza la función de agua
        // Los valores ya se actualizaron en el cambio de servicio
    }

    // Función para ocultar los campos de monto de IESS (reutiliza elementos de agua)
    function hideIessAmountFields() {
        hideWaterAmountFields(); // Reutiliza la función de agua
    }

    // Función para mostrar el cuadro informativo de SRI (reutiliza elementos de agua)
    function showSriInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            // Obtener el nombre del usuario actual
            const currentUser = JSON.parse(localStorage.getItem('currentUser'));
            const userName = currentUser ? currentUser.name : 'USUARIO';
            
            // Llenar con datos simulados para SRI
            document.getElementById('waterIdentification').textContent = document.getElementById('accountNumber').value || '-';
            document.getElementById('waterDescription').textContent = userName.toUpperCase();
            document.getElementById('waterMaxValue').textContent = '$100.00';
            document.getElementById('waterCommission').textContent = '$0.31';
            
            waterInfoBox.style.display = 'block';
            
            // Mostrar campos de monto después de consultar
            showSriAmountFields();
            
            sriServiceConsulted = true;
            updateSubmitButtonText('sri');
        }
    }

    // Función para ocultar el cuadro informativo de SRI (reutiliza elementos de agua)
    function hideSriInfoBox() {
        const waterInfoBox = document.getElementById('waterInfoBox');
        if (waterInfoBox) {
            waterInfoBox.style.display = 'none';
        }
        sriServiceConsulted = false;
    }

    // Función para mostrar los campos de monto de SRI (reutiliza elementos de agua)
    function showSriAmountFields() {
        showWaterAmountFields(); // Reutiliza la función de agua
        // Los valores ya se actualizaron en el cambio de servicio
    }

    // Función para ocultar los campos de monto de SRI (reutiliza elementos de agua)
    function hideSriAmountFields() {
        hideWaterAmountFields(); // Reutiliza la función de agua
    }

    // Función para llenar los datos de confirmación
    function fillConfirmationData() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        // Encontrar la cuenta seleccionada
        const selectedAccount = currentUser.accounts.find(acc => acc.number === currentPaymentData.sourceAccount);
        
        if (selectedAccount) {
            // Llenar datos de la cuenta de origen - mostrar nombre del usuario primero
            const userInitials = currentUser.name.split(' ')
                .map(word => word.charAt(0))
                .join('')
                .substring(0, 2);
            
            document.getElementById('confirmSourceInitials').textContent = userInitials;
            document.getElementById('confirmSourceAccountName').textContent = currentUser.name;
            document.getElementById('confirmSourceAccountType').textContent = selectedAccount.type || 'Cuenta Corriente';
            document.getElementById('confirmSourceAccountNumber').textContent = selectedAccount.number;
        }

        // Llenar datos del servicio
        const serviceInitials = currentPaymentData.serviceName.charAt(0).toUpperCase();
        document.getElementById('confirmServiceInitials').textContent = serviceInitials;
        document.getElementById('confirmServiceName').textContent = currentPaymentData.serviceName;
        document.getElementById('confirmServiceProvider').textContent = currentPaymentData.serviceProviderText;
        document.getElementById('confirmServiceAccountNumber').textContent = currentPaymentData.accountNumber;

        // Llenar detalles del pago y mostrar/ocultar campos según el tipo de servicio
        const userIdRow = document.getElementById('confirmUserId').closest('.detail-item');
        const descriptionRow = document.getElementById('confirmDescription').closest('.detail-item');
        
        if (currentPaymentData.serviceType === 'recargas') { // Recargas
            // Ocultar identificación y descripción para recargas
            if (userIdRow) userIdRow.style.display = 'none';
            if (descriptionRow) descriptionRow.style.display = 'none';
        } else {
            // Mostrar identificación y descripción para otros servicios
            if (userIdRow) userIdRow.style.display = 'flex';
            if (descriptionRow) descriptionRow.style.display = 'flex';
            
            document.getElementById('confirmUserId').textContent = currentPaymentData.accountNumber;
            
            // Generar descripción según el tipo de servicio
            let description;
            if (currentPaymentData.serviceType === 'iess' || currentPaymentData.serviceType === 'sri') {
                // Para IESS y SRI, mostrar solo el nombre del usuario
                description = currentUser.name.toUpperCase();
            } else {
                // Para otros servicios, usar el formato con período y vencimiento
                const currentDate = new Date();
                const currentYear = currentDate.getFullYear();
                const currentMonth = String(currentDate.getMonth() + 1).padStart(2, '0');
                const nextMonth = currentMonth === '12' ? '01' : String(currentDate.getMonth() + 2).padStart(2, '0');
                const nextYear = currentMonth === '12' ? currentYear + 1 : currentYear;

                description = `${currentUser.name.toUpperCase()} - PERIODO: ${currentYear}-${currentMonth} - VENCIMIENTO: ${nextYear}-${nextMonth}`;
            }
            document.getElementById('confirmDescription').textContent = description;
        }
        
        // Llenar montos
        document.getElementById('confirmAmount').textContent = `$${currentPaymentData.amount.toFixed(2)}`;
        document.getElementById('confirmCommission').textContent = `$${currentPaymentData.commission.toFixed(2)}`;
        document.getElementById('confirmTotal').textContent = `$${currentPaymentData.total.toFixed(2)}`;
    }

    // Función para obtener el nombre del mes
    function getMonthName(monthNumber) {
        const months = [
            'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
            'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
        ];
        return months[parseInt(monthNumber) - 1];
    }

    // Función para iniciar el timer de seguridad
    function startSecurityTimer() {
        const timerElement = document.getElementById('securityTimer');
        
        // Limpiar el timer anterior si existe
        if (currentSecurityTimer) {
            clearInterval(currentSecurityTimer);
            currentSecurityTimer = null;
        }
        
        let timeLeft = 5 * 60; // 5 minutos
        
        // Mostrar el tiempo inicial inmediatamente
        timerElement.innerHTML = `Tiempo restante: <strong>5:00</strong>`;
        
        currentSecurityTimer = setInterval(() => {
            timeLeft--;
            
            const minutes = Math.floor(timeLeft / 60);
            const seconds = timeLeft % 60;
            
            timerElement.innerHTML = `Tiempo restante: <strong>${minutes}:${seconds.toString().padStart(2, '0')}</strong>`;
            
            if (timeLeft <= 0) {
                clearInterval(currentSecurityTimer);
                currentSecurityTimer = null;
                showExitModal();
            }
        }, 1000);
    }

    // Función para configurar el formulario de seguridad
    function setupSecurityForm() {
        const codeInputs = document.querySelectorAll('.code-input');
        
        codeInputs.forEach((input, index) => {
            input.addEventListener('input', function(e) {
                const value = e.target.value;
                
                // Solo permitir números
                if (!/^\d*$/.test(value)) {
                    e.target.value = '';
                    return;
                }

                // Mover al siguiente campo automáticamente
                if (value && index < codeInputs.length - 1) {
                    codeInputs[index + 1].focus();
                }

                // Quitar clase de error al escribir
                e.target.classList.remove('error');
                document.getElementById('securityErrorMessage').textContent = '';
            });

            input.addEventListener('keydown', function(e) {
                // Manejar backspace para ir al campo anterior
                if (e.key === 'Backspace' && !e.target.value && index > 0) {
                    codeInputs[index - 1].focus();
                }
            });

            input.addEventListener('paste', function(e) {
                e.preventDefault();
                const pastedData = e.clipboardData.getData('text/plain');
                const digits = pastedData.replace(/\D/g, '').slice(0, 6);
                
                digits.split('').forEach((digit, i) => {
                    if (codeInputs[i]) {
                        codeInputs[i].value = digit;
                    }
                });
                
                if (digits.length > 0) {
                    const lastIndex = Math.min(digits.length - 1, codeInputs.length - 1);
                    codeInputs[lastIndex].focus();
                }
            });
        });
    }

    // Función para validar el código de seguridad
    function validateSecurityCode() {
        const codeInputs = document.querySelectorAll('.code-input');
        const code = Array.from(codeInputs).map(input => input.value).join('');
        const errorMessage = document.getElementById('securityErrorMessage');

        if (code.length !== 6) {
            errorMessage.textContent = 'Por favor, ingrese el código completo de 6 dígitos.';
            codeInputs.forEach(input => input.classList.add('error'));
            return;
        }

        // Simular validación - acepta cualquier código de 6 dígitos (simulador)
        // Código correcto (cualquier número de 6 dígitos)
        if (currentSecurityTimer) {
            clearInterval(currentSecurityTimer);
            currentSecurityTimer = null;
        }
        hideSecurityNotification();
        
        // Actualizar saldo de la cuenta y agregar transacción
        updateAccountBalanceAndTransaction();
        
        fillSuccessData();
        showView('success');
    }

    // Función para mostrar modal de salida (similar a transfers)
    function showExitModal() {
        // Por simplicidad, mostrar alerta (en transfers hay un modal personalizado)
        if (confirm('El tiempo para completar la transacción ha expirado. ¿Desea salir?')) {
            if (currentSecurityTimer) {
                clearInterval(currentSecurityTimer);
                currentSecurityTimer = null;
            }
            hideSecurityNotification();
            showView('main');
        }
    }

    // Función para ocultar la notificación de seguridad
    function hideSecurityNotification() {
        const notification = document.querySelector('.email-notification');
        if (notification) {
            notification.style.display = 'none';
        }
    }

    // Función para actualizar el saldo de la cuenta y agregar la transacción
    function updateAccountBalanceAndTransaction() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        if (!currentUser || !currentUser.accounts) {
            console.error('No se encontraron datos del usuario');
            return;
        }
        
        // Encontrar la cuenta seleccionada
        const accountIndex = currentUser.accounts.findIndex(acc => acc.number === currentPaymentData.sourceAccount);
        
        if (accountIndex === -1) {
            console.error('No se encontró la cuenta seleccionada');
            return;
        }
        
        // Actualizar el saldo de la cuenta
        const totalAmount = parseFloat(currentPaymentData.total);
        currentUser.accounts[accountIndex].balance -= totalAmount;
        
        // Generar número de referencia de 7 dígitos y guardarlo en currentPaymentData
        const referenceNumber = generateReferenceNumber();
        currentPaymentData.reference = referenceNumber;
        
        // Crear la transacción siguiendo la estructura de twofactor.js
        const now = new Date();
        const transaction = {
            id: Date.now().toString(),
            type: 'payment', // Tipo de transacción
            amount: -totalAmount, // Negativo porque es un débito
            date: now.toISOString(), // Formato ISO completo
            description: `Pago servicio ${currentPaymentData.serviceName}`,
            sourceAccount: currentPaymentData.sourceAccount,
            balance: currentUser.accounts[accountIndex].balance, // Balance después de la transacción
            status: 'completed',
            reference: referenceNumber
        };
        
        // Agregar la transacción al array de transacciones del usuario (no de la cuenta)
        if (!currentUser.transactions) {
            currentUser.transactions = [];
        }
        currentUser.transactions.unshift(transaction); // Agregar al inicio (más reciente primero)
        
        // Guardar los cambios en localStorage
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        // También actualizar en users array si existe
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const userIndex = users.findIndex(user => user.id === currentUser.id);
        if (userIndex !== -1) {
            users[userIndex] = currentUser;
            localStorage.setItem('users', JSON.stringify(users));
        }
    }

    // Función para llenar los datos de la vista de éxito
    function fillSuccessData() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        // Encontrar la cuenta seleccionada
        const selectedAccount = currentUser.accounts.find(acc => acc.number === currentPaymentData.sourceAccount);
        
        // Llenar datos del detalle
        document.getElementById('successAmountPaid').textContent = `$${parseFloat(currentPaymentData.amount).toFixed(2)}`;
        document.getElementById('successCommission').textContent = `$${parseFloat(currentPaymentData.commission).toFixed(2)}`;
        document.getElementById('successTotalDebited').textContent = `$${parseFloat(currentPaymentData.total).toFixed(2)}`;
        
        // Llenar fecha actual (capturar segundos para PDF pero no mostrar en vista)
        const currentDate = new Date();
        const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        const day = String(currentDate.getDate()).padStart(2, '0');
        const month = months[currentDate.getMonth()];
        const year = currentDate.getFullYear();
        const hours = String(currentDate.getHours()).padStart(2, '0');
        const minutes = String(currentDate.getMinutes()).padStart(2, '0');
        const seconds = String(currentDate.getSeconds()).padStart(2, '0');
        
        // Formato para mostrar en vista (sin segundos)
        const formattedDate = `${day}/${month}/${year} ${hours}:${minutes}`;
        document.getElementById('successDate').textContent = formattedDate;
        
        // Guardar segundos en atributo data para uso en PDF
        document.getElementById('successDate').setAttribute('data-seconds', seconds);
        
        // Llenar datos de cuenta origen
        if (selectedAccount) {
            document.getElementById('successAccountName').textContent = currentUser.name;
            document.getElementById('successAccountNumber').textContent = `${selectedAccount.name} - ${selectedAccount.number}`;
        }
        
        // Llenar datos del servicio
        // Obtener el nombre de la categoría basado en el tipo de servicio
        const categoryName = serviceNames[currentPaymentData.serviceType] || 'Servicios';
        document.getElementById('successServiceCategory').textContent = categoryName;
        document.getElementById('successServiceCompany').textContent = currentPaymentData.serviceProviderText;
        document.getElementById('successServiceReference').textContent = currentPaymentData.reference || generateReferenceNumber();
        
        // Generar número de comprobante aleatorio de 14 dígitos
        const receiptNumber = Math.floor(Math.random() * (99999999999999 - 10000000000000 + 1)) + 10000000000000;
        document.getElementById('randomReceiptNumber').textContent = receiptNumber.toString();
    }

    // Función para mostrar notificación de seguridad (idéntica a transfers)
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

    // Función para generar PDF del comprobante
    function generateReceiptPDF() {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        // Configurar fuente monospace para mantener formato
        doc.setFont("courier");
        doc.setFontSize(10);
        
        let yPosition = 20;
        const lineHeight = 6;
        const leftMargin = 55; // Aumentar margen lateral izquierdo
        const rightMargin = 55; // Aumentar margen lateral derecho
        const pageWidth = doc.internal.pageSize.width;
        
        // Función auxiliar para agregar línea
        function addLine(text, x = leftMargin) {
            doc.text(text, x, yPosition);
            yPosition += lineHeight;
        }
        
        // Función auxiliar para agregar línea centrada
        function addCenteredLine(text) {
            const textWidth = doc.getTextWidth(text);
            const x = (pageWidth - textWidth) / 2;
            doc.text(text, x, yPosition);
            yPosition += lineHeight;
        }
        
        // Función auxiliar para agregar línea con valor alineado a la derecha
        function addLineWithRightValue(label, value) {
            const fullText = `${label} ${value}`;
            const valueWidth = doc.getTextWidth(value);
            const labelX = leftMargin;
            const valueX = pageWidth - rightMargin - valueWidth;
            
            doc.text(label, labelX, yPosition);
            doc.text(value, valueX, yPosition);
            yPosition += lineHeight;
        }
        
        // Función para extraer el nombre de la empresa del proveedor
        function extractCompanyName(serviceType, providerText) {
            // Para IESS y SRI mantener los nombres originales
            if (serviceType === 'iess') {
                return 'IESS';
            }
            if (serviceType === 'sri') {
                return 'SRI';
            }
            
            // Para otros servicios, extraer el nombre de la empresa
            if (!providerText) return 'EMPRESA';
            
            // Casos especiales conocidos
            const providerUpper = providerText.toUpperCase();
            //AGUA
            if (providerUpper.includes('EPMAPS')) return 'EPMAPS';
            if (providerUpper.includes('EPMAPA')) return 'EPMAPA';
            if (providerUpper.includes('EPAM')) return 'EPAM';
            if (providerUpper.includes('EPAPAR')) return 'EPAPAR';
            if (providerUpper.includes('HUAQUILLAS')) return 'AGUA - HUAQUILLAS';
            if (providerUpper.includes('PORTOAGUAS')) return 'PORTOAGUAS';
            if (providerUpper.includes('EMAPSA')) return 'EMAPSA';
            if (providerUpper.includes('AGUAPEN')) return 'AGUAPEN';
            if (providerUpper.includes('SUCUA')) return 'AGUA - SUCUA';
            if (providerUpper.includes('SANTA ISABEL')) return 'AGUASANTA ISABEL';
            if (providerUpper.includes('EMSABA')) return 'EMSABA';
            if (providerUpper.includes('ALAUSI')) return 'AGUA - ALAUSI';
            if (providerUpper.includes('EMAPA')) return 'EMAPA';
            if (providerUpper.includes('EPAA')) return 'EPAA';
            if (providerUpper.includes('EMAPAL')) return 'EMAPAL';
            if (providerUpper.includes('BAÑOS')) return 'AGUA - BAÑOS';
            if (providerUpper.includes('EMAPAC')) return 'EMAPAC';
            if (providerUpper.includes('CAÑAR')) return 'AGUA - CAÑAR';
            if (providerUpper.includes('EMAPAAC')) return 'EMAPAAC';
            //LUZ
            if (providerUpper.includes('CNEL')) return 'CNEL';
            if (providerUpper.includes('ELECGALAPAGOS')) return 'ELECGALAPAGOS S.A.';
            if (providerUpper.includes('EEASA')) return 'EEASA';
            if (providerUpper.includes('AZOGUES')) return 'AZOGUES C.A.';
            if (providerUpper.includes('CENTROSUR')) return 'CENTROSUR';
            if (providerUpper.includes('EEPC')) return 'EEPC C.A.';
            if (providerUpper.includes('EMELNORTE')) return 'EMELNORTE';
            if (providerUpper.includes('EERSSA')) return 'EERSSA';
            if (providerUpper.includes('EEQ')) return 'EEQ';
            if (providerUpper.includes('RIOBAMBA')) return 'LUZ - RIOBAMBA';
            //TELÉFONO
            if (providerUpper.includes('CNT')) return 'CNT';
            if (providerUpper.includes('ETAPA')) return 'ETAPA';
            //RECARGAS
            if (providerUpper.includes('CNT')) return 'CNT';
            if (providerUpper.includes('CLARO')) return 'CLARO';
            if (providerUpper.includes('DIRECTV')) return 'DIRECTV';
            if (providerUpper.includes('MOVISTAR')) return 'MOVISTAR';
            if (providerUpper.includes('GOLTV')) return 'GOLTV';
            if (providerUpper.includes('AKIMOVIL')) return 'AKIMOVIL';
            if (providerUpper.includes('TUENTI')) return 'TUENTI';
            if (providerUpper.includes('MAXIPLUS')) return 'MAXIPLUS';


            
            // Si no coincide con ningún caso especial, usar la primera palabra
            const firstWord = providerText.split(' ')[0].toUpperCase();
            return firstWord || 'EMPRESA';
        }
        
        // Obtener el nombre de la empresa
        const companyName = extractCompanyName(currentPaymentData.serviceType, currentPaymentData.serviceProviderText);
        
        // Encabezado
        addCenteredLine("RED DE SERVICIOS FACILITO, a Prosegur Company");
        addCenteredLine("COAC POLITECNICA LTDA");
        addCenteredLine("RUC - 1790641392001");
        addCenteredLine(`COMPROBANTE DE RECAUDACION ${companyName}.`);
        
        // Número de comprobante
        const receiptNumber = document.getElementById('randomReceiptNumber').textContent;
        addCenteredLine(`COMPROBANTE - ${receiptNumber}`);
        
        // Línea separadora
        addLine("-----------------------------------------------");
        
        // Datos del servicio
        const serviceCategory = document.getElementById('successServiceCategory').textContent.toUpperCase();
        const serviceReference = document.getElementById('successServiceReference').textContent;
        
        addLine(`TIPO DE RECAUDACION: ${serviceCategory}`);
        addLine(`REFERENCIA: ${serviceReference}`);
        
        // Línea separadora
        addLine("-----------------------------------------------");
        
        // Datos fijos
        addLine("AGENCIA: 400495 APP MOVIL");
        addLine("SEC ADQYSW: 1662/445145");
        addLine("UUID: F982AF35-572D-4BC5-8207-0ADF973ACEIC");
        
        // Fecha y hora (usar la misma de la vista de éxito con segundos capturados)
        const successDateElement = document.getElementById('successDate');
        const successDateTime = successDateElement.textContent;
        const savedSeconds = successDateElement.getAttribute('data-seconds') || '00';
        
        // Convertir formato de la vista (dd/mmm/yyyy hh:mm) a formato PDF (dd/mm/yyyy hh:mm:ss)
        const dateTimeParts = successDateTime.split(' ');
        const datePart = dateTimeParts[0]; // "23/sep/2025"
        const timePart = dateTimeParts[1]; // "15:32"
        
        // Convertir fecha: cambiar nombre del mes por número
        const monthNames = {
            'ene': '01', 'feb': '02', 'mar': '03', 'abr': '04', 'may': '05', 'jun': '06',
            'jul': '07', 'ago': '08', 'sep': '09', 'oct': '10', 'nov': '11', 'dic': '12'
        };
        
        const [day, monthName, year] = datePart.split('/');
        const monthNumber = monthNames[monthName] || '01';
        const dateTimeFormatted = `${day}/${monthNumber}/${year} ${timePart}:${savedSeconds}`;
        
        addLine(`FECHA HORA: ${dateTimeFormatted}`);
        addLine("CIUDAD: QUITO");
        
        // Línea separadora
        addLine("-----------------------------------------------");
        
        // Valores monetarios (alineados a la derecha)
        const amountPaid = `$${parseFloat(currentPaymentData.amount).toFixed(2)}`;
        const commission = `$${parseFloat(currentPaymentData.commission).toFixed(2)}`;
        const total = `$${parseFloat(currentPaymentData.total).toFixed(2)}`;
        
        addLineWithRightValue("VALOR TRANSACCION", amountPaid);
        addLineWithRightValue("COMISION", commission);
        addLineWithRightValue("TOTAL", total);
        addLine("MENSAJE: TRANSACCION OK");
        addLine("OPERADO POR: RED DE SERVICIOS FACILITO");
        addLine("FACTURA: 001-800-000002971");
        
        // Línea separadora final
        addLine("-----------------------------------------------");
        
        // Mensaje final
        addCenteredLine("CONSULTE SU DOCUMENTO EN");
        addCenteredLine("documentoselectronicos.facilito.com.ec");
        
        // Crear blob y URL del PDF para vista previa
        const pdfBlob = doc.output('blob');
        const pdfUrl = URL.createObjectURL(pdfBlob);
        
        // Mostrar vista previa
        const modal = document.getElementById('pdfPreviewModal');
        const iframe = document.getElementById('pdfPreviewFrame');
        
        if (!modal || !iframe) {
            // Fallback: descargar directamente si no hay elementos de vista previa
            const fileName = `Comprobante_${receiptNumber}.pdf`;
            doc.save(fileName);
            return;
        }

        // Limpiar URL anterior si existe
        if (iframe.src) {
            URL.revokeObjectURL(iframe.src);
        }

        iframe.src = pdfUrl;
        modal.style.display = 'block';
        
        // Limpiar URL cuando se cierre el modal
        const handleModalClose = function() {
            modal.style.display = 'none';
            URL.revokeObjectURL(pdfUrl);
        };

        // Manejar cierre de vista previa
        const closeBtn = document.querySelector('.pdf-preview-close');
        if (closeBtn) {
            closeBtn.onclick = handleModalClose;
        }

        // Cerrar al hacer clic fuera del contenido
        modal.onclick = function(e) {
            if (e.target === modal) {
                handleModalClose();
            }
        };

        // Agregar opción de descarga con tecla 'D'
        const handleKeyPress = function(e) {
            if (e.key === 'd' || e.key === 'D') {
                const fileName = `Comprobante_${receiptNumber}.pdf`;
                doc.save(fileName);
            }
            if (e.key === 'Escape') {
                handleModalClose();
                document.removeEventListener('keydown', handleKeyPress);
            }
        };
        
        document.addEventListener('keydown', handleKeyPress);
    }

    // Event listener para el botón de imprimir
    const printBtn = document.getElementById('printReceiptBtn');
    if (printBtn) {
        printBtn.addEventListener('click', generateReceiptPDF);
    }

    // Event listeners para los radio buttons de agua
    document.addEventListener('change', function(e) {
        if (e.target.name === 'waterAmountType') {
            const waterAmountInput = document.getElementById('waterAmount');
            if (waterAmountInput) {
                waterAmountInput.value = e.target.value;
            }
        }
    });

    // ===== HISTORIAL DE PAGOS =====
    const paymentHistoryBtn = document.getElementById('paymentHistoryBtn');
    const paymentHistoryView = document.getElementById('paymentHistoryView');
    const backFromHistoryBtn = document.getElementById('backFromHistoryBtn');
    const paymentHistoryBody = document.getElementById('paymentHistoryBody');

    // Función para generar el HTML de una transacción de pago (copiada de transactions.js)
    function generatePaymentTransactionHtml(transaction) {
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

        let transactionType = 'Pago de Servicio';
        let description = transaction.description;

        return `
            <td>${transaction.reference || `PAY-${transaction.id}`}</td>
            <td>${dateTimeStr}</td>
            <td>${transactionType}</td>
            <td>${description}</td>
            <td style="text-align: center">
                <span style="font-size: 1.5em; color: #e74c3c">
                    ↓
                </span>
            </td>
            <td style="color: #e74c3c; font-weight: bold;">
                -$${Math.abs(transaction.amount).toFixed(2)}
            </td>
            <td class="${isDebit ? 'negative' : 'positive'}">
                $${transaction.balance ? transaction.balance.toFixed(2) : '0.00'}
            </td>
        `;
    }

    // Función para cargar el historial de pagos
    function loadPaymentHistory() {
        // Obtener el usuario actual y filtrar solo transacciones de tipo "payment"
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser || !currentUser.transactions) {
            paymentHistoryBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center;">No hay pagos registrados</td>
                </tr>
            `;
            return;
        }

        // Filtrar transacciones de pago
        const paymentTransactions = currentUser.transactions.filter(t => 
            t.type === 'payment' || t.description.toLowerCase().includes('pago')
        );

        // Si no hay transacciones de pago, mostrar simulated data
        const transactionsToDisplay = paymentTransactions.length > 0 ? paymentTransactions : [
            { id: '001', date: new Date('2024-10-20T10:30:00'), reference: 'PAY-001', type: 'payment', description: 'Agua - Acueducto Municipal', amount: -45.50, balance: 5254.50, status: 'Completado' },
            { id: '002', date: new Date('2024-10-15T14:15:00'), reference: 'PAY-002', type: 'payment', description: 'Electricidad - ELE Corp', amount: -120.00, balance: 5300.00, status: 'Completado' },
            { id: '003', date: new Date('2024-10-10T09:45:00'), reference: 'PAY-003', type: 'payment', description: 'Internet - NetFast', amount: -65.00, balance: 5420.00, status: 'Completado' },
            { id: '004', date: new Date('2024-10-05T11:20:00'), reference: 'PAY-004', type: 'payment', description: 'Gas - GasServ', amount: -35.75, balance: 5485.00, status: 'Completado' },
            { id: '005', date: new Date('2024-09-30T16:00:00'), reference: 'PAY-005', type: 'payment', description: 'Teléfono - TeleComm', amount: -55.00, balance: 5520.75, status: 'Completado' },
            { id: '006', date: new Date('2024-09-25T10:30:00'), reference: 'PAY-006', type: 'payment', description: 'Agua - Acueducto Municipal', amount: -45.50, balance: 5575.75, status: 'Completado' },
            { id: '007', date: new Date('2024-09-20T13:45:00'), reference: 'PAY-007', type: 'payment', description: 'Electricidad - ELE Corp', amount: -125.00, balance: 5621.25, status: 'Completado' },
        ];

        // Ordenar por fecha, más recientes primero
        transactionsToDisplay.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Limpiar la tabla
        paymentHistoryBody.innerHTML = '';

        // Llenar la tabla con los datos
        transactionsToDisplay.forEach(transaction => {
            const row = document.createElement('tr');
            row.innerHTML = generatePaymentTransactionHtml(transaction);
            paymentHistoryBody.appendChild(row);
        });
    }

    // Evento del botón de historial de pagos
    if (paymentHistoryBtn) {
        paymentHistoryBtn.addEventListener('click', function() {
            // Ocultar la vista principal
            if (mainView) mainView.style.display = 'none';
            // Mostrar la vista de historial
            if (paymentHistoryView) paymentHistoryView.style.display = 'block';
            // Cargar los datos
            loadPaymentHistory();
        });
    }

    // Evento del botón de regreso desde el historial
    if (backFromHistoryBtn) {
        backFromHistoryBtn.addEventListener('click', function() {
            // Ocultar la vista de historial
            if (paymentHistoryView) paymentHistoryView.style.display = 'none';
            // Mostrar la vista principal
            if (mainView) mainView.style.display = 'block';
        });
    }

});