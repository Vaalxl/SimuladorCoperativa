// Función para generar números de referencia de 7 dígitos
function generateReferenceNumber() {
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

// Definición global del mapeo de nombres de bancos
const bankNames = {
    'pichincha': 'Banco Pichincha',
    'pacifico': 'Banco del Pacífico',
    'produbanco': 'Produbanco',
    'guayaquil': 'Banco Guayaquil',
    'dinners': 'Banco Diners Club'
};

document.addEventListener('DOMContentLoaded', function() {
    // Referencias DOM
    const transferOptions = document.querySelectorAll('.transfer-option');
    const tabContents = document.querySelectorAll('.tab-content');
    const stepper = document.querySelector('.stepper');
    const stepperDots = document.querySelectorAll('.stepper .dot');
    
    // El stepper ya viene oculto por defecto desde el HTML

    // Vista de confirmación
    const cancelTransferBtn = document.getElementById('cancelTransfer');
    const confirmTransferBtn = document.getElementById('confirmTransfer');

    // Verificar si hay datos pre-cargados para la transferencia
    const transferTarget = sessionStorage.getItem('transferTarget');
    if (transferTarget) {
        const targetData = JSON.parse(transferTarget);
        const isInternal = targetData.type === 'internal';

        // Ocultar el selector de tipo de transferencia
        const transferTypeSelector = document.querySelector('.transfer-type-selector');
        transferTypeSelector.classList.add('hidden');
        
        // Mostrar stepper y establecer paso 1 (formulario)
        toggleStepper(true);
        updateStepper(0);

        // Mostrar el formulario correspondiente
        const formId = isInternal ? 'internal' : 'external';
        tabContents.forEach(content => {
            if (content.id === formId) {
                content.style.display = 'block';
                content.classList.add('active');
            } else {
                content.style.display = 'none';
                content.classList.remove('active');
            }
        });

        // Pre-cargar los datos
        setTimeout(() => {
            if (isInternal) {
                targetAccountSelect.value = targetData.accountNumber;
                const emailField = document.getElementById('emailFieldInternal');
                const emailInput = document.getElementById('beneficiaryEmail');
                if (targetData.mail && emailField && emailInput) {
                    emailField.style.display = 'block';
                    emailInput.value = targetData.mail;
                }
            } else {
                externalTargetAccountSelect.value = targetData.accountNumber;
                const emailField = document.getElementById('emailFieldExternal');
                const emailInput = document.getElementById('beneficiaryEmailExternal');
                if (targetData.mail && emailField && emailInput) {
                    emailField.style.display = 'block';
                    emailInput.value = targetData.mail;
                }
            }
        }, 100);

        // Limpiar los datos almacenados
        sessionStorage.removeItem('transferTarget');
    }

    // Formulario transferencias internas
    const internalTransferForm = document.getElementById('internalTransferForm');
    const sourceAccountSelect = document.getElementById('sourceAccount');
    const targetAccountSelect = document.getElementById('targetAccount');
    const amountInput = document.getElementById('amount');
    const reasonTextarea = document.getElementById('reason');
    const wordCountSpan = document.getElementById('wordCount');
    const registerBeneficiaryLink = document.getElementById('registerBeneficiary');

    // Formulario transferencias externas
    const externalTransferForm = document.getElementById('externalTransferForm');
    const externalSourceAccountSelect = document.getElementById('externalSourceAccount');
    const externalTargetAccountSelect = document.getElementById('externalTargetAccount');
    const registerExternalBeneficiaryLink = document.getElementById('registerExternalBeneficiary');
    
    // Cargar las cuentas y beneficiarios iniciales
    loadUserAccounts(sourceAccountSelect);
    loadUserAccounts(externalSourceAccountSelect);
    loadBeneficiaries(targetAccountSelect, 'internal');
    loadBeneficiaries(externalTargetAccountSelect, 'external');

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

    // Función para volver a la selección de tipo de transferencia
    function showTransferTypeSelection() {
        const transferTypeSelector = document.querySelector('.transfer-type-selector');
        const tabContents = document.querySelectorAll('.tab-content');
        
        // Ocultar stepper en la vista de selección
        toggleStepper(false);
        
        // Limpiar errores de los campos de monto
        const amountInput = document.getElementById('amount');
        const externalAmount = document.getElementById('externalAmount');
        
        if (amountInput) {
            amountInput.classList.remove('error');
            const errorElement = document.getElementById('amountError');
            if (errorElement) {
                errorElement.classList.remove('visible');
                errorElement.textContent = '';
            }
        }
        
        if (externalAmount) {
            externalAmount.classList.remove('error');
            const errorElement = document.getElementById('externalAmountError');
            if (errorElement) {
                errorElement.classList.remove('visible');
                errorElement.textContent = '';
            }
        }
        
        // Mostrar selector de tipo de transferencia
        transferTypeSelector.classList.remove('hidden');
        
        // Ocultar todos los formularios
        tabContents.forEach(content => {
            content.style.display = 'none';
            content.classList.remove('active');
        });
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

    // Event listener para los botones de regresar en los formularios
    const returnButtons = document.querySelectorAll('.btn-danger');
    returnButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault(); // Prevenir el envío del formulario
            
            // Solo mostrar modal si estamos en un formulario de transferencia
            const currentForm = this.closest('form');
            if (currentForm && (currentForm.id === 'internalTransferForm' || currentForm.id === 'externalTransferForm')) {
                showExitConfirmationModal(() => {
                    if (currentForm) {
                        currentForm.reset();
                    }
                    showTransferTypeSelection();
                });
            } else {
                // Si no es un formulario de transferencia (es la vista de confirmación), salir directamente
                showTransferTypeSelection();
            }
        });
    });

    // Event listener para el botón de cancelar en two factor
    document.getElementById('cancelSecurity')?.addEventListener('click', function(e) {
        e.preventDefault();
        showExitConfirmationModal(() => {
            showTransferTypeSelection();
        });
    });

    // El selector de cuenta destino externa ya no depende del banco

    // Manejar el campo de correo para transferencias internas
    targetAccountSelect.addEventListener('change', function() {
        const selectedAccount = this.value;
        const emailField = document.getElementById('emailFieldInternal');
        const emailInput = document.getElementById('beneficiaryEmail');

        if (selectedAccount) {
            const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
            const selectedBeneficiary = beneficiaries.find(b => b.accountNumber === selectedAccount);
            
            if (selectedBeneficiary && selectedBeneficiary.mail) {
                emailField.style.display = 'block';
                emailInput.value = selectedBeneficiary.mail;
            } else {
                emailField.style.display = 'none';
                emailInput.value = '';
            }
        } else {
            emailField.style.display = 'none';
            emailInput.value = '';
        }
    });

    // Manejar el campo de correo para transferencias externas
    externalTargetAccountSelect.addEventListener('change', function() {
        const selectedAccount = this.value;
        const emailField = document.getElementById('emailFieldExternal');
        const emailInput = document.getElementById('beneficiaryEmailExternal');
        const transactionCostInfo = document.getElementById('transactionCostInfo');

        if (selectedAccount) {
            const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
            const selectedBeneficiary = beneficiaries.find(b => b.accountNumber === selectedAccount);
            
            // Mostrar cuadro informativo de costo
            if (transactionCostInfo) {
                transactionCostInfo.style.display = 'flex';
            }
            
            if (selectedBeneficiary && selectedBeneficiary.mail) {
                emailField.style.display = 'block';
                emailInput.value = selectedBeneficiary.mail;
            } else {
                emailField.style.display = 'none';
                emailInput.value = '';
            }
        } else {
            // Ocultar cuadro informativo cuando no hay beneficiario seleccionado
            if (transactionCostInfo) {
                transactionCostInfo.style.display = 'none';
            }
            emailField.style.display = 'none';
            emailInput.value = '';
        }
    });

    // Manejar selección de tipo de transferencia
    const transferTypeSelector = document.querySelector('.transfer-type-selector');
    
    transferOptions.forEach(option => {
        option.addEventListener('click', function() {
            const tabId = this.dataset.tab;
            
            // Ocultar los botones de selección
            transferTypeSelector.classList.add('hidden');
            
            // Mostrar stepper y establecer paso 1 (formulario)
            toggleStepper(true);
            updateStepper(0); // Paso 1: Formulario
            
            // Actualizar contenido
            tabContents.forEach(content => {
                content.style.display = 'none';
                content.classList.remove('active');
                if (content.id === tabId) {
                    content.style.display = 'block';
                    // Agregar la animación después de un pequeño retraso
                    setTimeout(() => {
                        content.classList.add('active');
                    }, 10);
                }
            });

            // Ocultar campos de correo
            document.getElementById('emailFieldInternal').style.display = 'none';
            document.getElementById('emailFieldExternal').style.display = 'none';

            // Recargar datos según la pestaña
            if (tabId === 'internal') {
                loadUserAccounts(sourceAccountSelect);
                loadBeneficiaries(targetAccountSelect, 'internal');
                // Limpiar el valor del correo interno
                document.getElementById('beneficiaryEmail').value = '';
            } else {
                loadUserAccounts(externalSourceAccountSelect);
                loadBeneficiaries(externalTargetAccountSelect, 'external');
                // Limpiar el valor del correo externo
                document.getElementById('beneficiaryEmailExternal').value = '';
            }
        });
    });

    // Cargar cuentas del usuario
    function loadUserAccounts(selectElement) {
        selectElement.innerHTML = '<option value="">Seleccione una cuenta</option>';
        const userData = JSON.parse(localStorage.getItem('currentUser'));
        
        if (userData && userData.accounts) {
            userData.accounts.forEach(account => {
                const option = document.createElement('option');
                option.value = account.number;
                option.textContent = `${account.name} - ${account.number} (Saldo: $${account.balance})`;
                selectElement.appendChild(option);
            });
        }
    }

    // Cargar beneficiarios
    function loadBeneficiaries(selectElement, type = 'internal', selectedBank = '') {
        selectElement.innerHTML = '<option value="">Seleccione un beneficiario</option>';
        
        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
        let filteredBeneficiaries = beneficiaries.filter(b => b.type === type);
        
        // Para transferencias externas, mostrar todos los beneficiarios externos (sin filtrar por banco)
        if (type === 'external') {
            filteredBeneficiaries = beneficiaries.filter(b => b.type === 'external');
        }
        
        filteredBeneficiaries.forEach(beneficiary => {
            const option = document.createElement('option');
            option.value = beneficiary.accountNumber;
            
            if (type === 'external') {
                // Formato: "MIGUEL FERNANDEZ - BANCO PICHINCHA - No Cta Ahorros <numero_cuenta>"
                const accountTypeText = beneficiary.accountCategory === 'tarjeta' ? 'Tarjeta' : 
                                       beneficiary.accountCategory === 'ahorros' ? 'No Cta Ahorros' : 'No Cta Corriente';
                option.textContent = `${beneficiary.name.toUpperCase()} - ${beneficiary.bank.toUpperCase()} - ${accountTypeText} ${beneficiary.accountNumber}`;
            } else {
                // Formato interno: mantener el formato original
                option.textContent = `${beneficiary.name} - ${beneficiary.accountNumber}`;
            }
            
            selectElement.appendChild(option);
        });
    }

    // Contador de palabras
    reasonTextarea.addEventListener('input', function() {
        const text = this.value.trim();
        const words = text ? text.split(/\s+/) : [];
        const wordCount = words.length;
        
        // Actualizar contador
        wordCountSpan.textContent = `${wordCount}/20 palabras`;
        
        // Validar límite de palabras
        if (wordCount > 20) {
            this.classList.add('error');
            document.getElementById('reasonError').classList.add('visible');
            // Truncar a 20 palabras
            this.value = words.slice(0, 20).join(' ');
        } else {
            this.classList.remove('error');
            document.getElementById('reasonError').classList.remove('visible');
        }
    });

    // Validación en tiempo real del monto de transferencia interna
    amountInput.addEventListener('input', function() {
        if (!this.value || parseFloat(this.value) <= 0) {
            return; // No validar si está vacío
        }

        // Solo validar si hay una cuenta origen seleccionada
        if (!sourceAccountSelect.value) {
            return; // No validar si no hay cuenta origen seleccionada
        }

        const userData = JSON.parse(localStorage.getItem('currentUser'));
        const selectedAccount = userData?.accounts?.find(acc => acc.number === sourceAccountSelect.value);
        const accountBalance = selectedAccount?.balance || 0;
        const transferAmount = parseFloat(this.value);

        if (transferAmount > accountBalance) {
            this.classList.add('error');
            const errorElement = document.getElementById('amountError');
            errorElement.textContent = `El monto no puede exceder el saldo disponible de $${accountBalance.toFixed(2)}`;
            errorElement.classList.add('visible');
        } else {
            this.classList.remove('error');
            document.getElementById('amountError').classList.remove('visible');
        }
    });

    // Validación en tiempo real del monto de transferencia externa
    const externalAmount = document.getElementById('externalAmount');
    if (externalAmount) {
        externalAmount.addEventListener('input', function() {
            if (!this.value || parseFloat(this.value) <= 0) {
                return; // No validar si está vacío
            }

            // Solo validar si hay una cuenta origen seleccionada
            if (!externalSourceAccountSelect.value) {
                return; // No validar si no hay cuenta origen seleccionada
            }

            const userData = JSON.parse(localStorage.getItem('currentUser'));
            const selectedAccount = userData?.accounts?.find(acc => acc.number === externalSourceAccountSelect.value);
            const accountBalance = selectedAccount?.balance || 0;
            const transferAmount = parseFloat(this.value);
            const commission = 0.36;
            const totalRequired = transferAmount + commission;

            if (totalRequired > accountBalance) {
                this.classList.add('error');
                const errorElement = document.getElementById('externalAmountError');
                errorElement.textContent = `El monto no puede exceder el saldo disponible de $${accountBalance.toFixed(2)} (+ $0.36 comisión)`;
                errorElement.classList.add('visible');
            } else {
                this.classList.remove('error');
                document.getElementById('externalAmountError').classList.remove('visible');
            }
        });
    }

    // Validar formulario interno
    function validateInternalForm() {
        let isValid = true;
        
        // Validar cuenta origen
        if (!sourceAccountSelect.value) {
            sourceAccountSelect.classList.add('error');
            document.getElementById('sourceAccountError').classList.add('visible');
            isValid = false;
        } else {
            sourceAccountSelect.classList.remove('error');
            document.getElementById('sourceAccountError').classList.remove('visible');
        }

        // Validar cuenta destino
        if (!targetAccountSelect.value) {
            targetAccountSelect.classList.add('error');
            document.getElementById('targetAccountError').classList.add('visible');
            isValid = false;
        } else {
            targetAccountSelect.classList.remove('error');
            document.getElementById('targetAccountError').classList.remove('visible');
        }

        // Validar monto
        if (!amountInput.value || parseFloat(amountInput.value) <= 0) {
            amountInput.classList.add('error');
            document.getElementById('amountError').classList.add('visible');
            isValid = false;
        } else {
            // Obtener saldo disponible de la cuenta origen
            const userData = JSON.parse(localStorage.getItem('currentUser'));
            const selectedAccount = userData?.accounts?.find(acc => acc.number === sourceAccountSelect.value);
            const accountBalance = selectedAccount?.balance || 0;
            const transferAmount = parseFloat(amountInput.value);

            // Validar que el monto no exceda el saldo disponible
            if (transferAmount > accountBalance) {
                amountInput.classList.add('error');
                const errorElement = document.getElementById('amountError');
                errorElement.textContent = `El monto no puede exceder el saldo disponible de $${accountBalance.toFixed(2)}`;
                errorElement.classList.add('visible');
                isValid = false;
            } else {
                amountInput.classList.remove('error');
                document.getElementById('amountError').classList.remove('visible');
            }
        }

        return isValid;
    }

    // Procesar transferencia interna
    // Función para mostrar vista de transferencia exitosa
    function showTransferSuccess(transferData) {
        // Actualizar stepper al paso 4 (éxito)
        updateStepper(3);
        
        // Detener el timer de seguridad si está activo
        if (currentSecurityTimer) {
            clearInterval(currentSecurityTimer);
            currentSecurityTimer = null;
        }

        // Guardar el tipo de transferencia en sessionStorage para el PDF
        sessionStorage.setItem('currentTransferType', transferData.type || 'internal');

        // Actualizar el título según el tipo de transferencia
        const transferTypeTitle = document.getElementById('successTransferType');
        if (transferTypeTitle) {
            transferTypeTitle.textContent = transferData.type === 'external' ? 'Transferencia Interbancaria' : 'Transferencia Interna';
        }

        // Obtener referencias a todos los elementos necesarios
        const elements = {
            securityOverlay: document.getElementById('securityOverlay'),
            sourceInitials: document.getElementById('successSourceInitials'),
            sourceAccountName: document.getElementById('successSourceAccountName'),
            sourceAccountType: document.getElementById('successSourceAccountType'),
            sourceAccountNumber: document.getElementById('successSourceAccountNumber')
        };

        // Verificar que existan los elementos críticos
        if (!elements.securityOverlay || !elements.sourceInitials || !elements.sourceAccountName || 
            !elements.sourceAccountType || !elements.sourceAccountNumber) {
            console.error('No se encontraron elementos críticos para mostrar la vista de éxito');
            return;
        }

        // Ocultar vista de seguridad
        elements.securityOverlay.style.display = 'none';
        
        // Obtener los datos de la cuenta origen
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const sourceAccount = currentUser.accounts.find(acc => acc.number === transferData.sourceAccount);
        
        // Datos de la cuenta origen
        elements.sourceInitials.textContent = getInitials(currentUser.name);
        elements.sourceAccountName.textContent = currentUser.name;
        elements.sourceAccountType.textContent = sourceAccount ? sourceAccount.type : 'Cuenta';
        elements.sourceAccountNumber.textContent = transferData.sourceAccount;

        // Obtener referencias para la cuenta destino
        const targetElements = {
            beneficiaryName: document.getElementById('successBeneficiaryName'),
            targetInitials: document.getElementById('successTargetInitials'),
            targetAccountType: document.getElementById('successTargetAccountType'),
            targetAccount: document.getElementById('successTargetAccount')
        };

        // Verificar elementos de la cuenta destino
        if (!targetElements.beneficiaryName || !targetElements.targetInitials || 
            !targetElements.targetAccountType || !targetElements.targetAccount) {
            console.error('No se encontraron elementos para mostrar la cuenta destino');
            return;
        }

        // Datos de la cuenta destino
        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
        const beneficiary = beneficiaries.find(b => b.accountNumber === transferData.targetAccount);
        const accountType = beneficiary ? beneficiary.accountName : (transferData.type === 'external' ? 'Cuenta Externa' : 'Cuenta Interna');
        
        targetElements.beneficiaryName.textContent = transferData.beneficiaryName;
        targetElements.targetInitials.textContent = getInitials(transferData.beneficiaryName);
        targetElements.targetAccountType.textContent = accountType;
        targetElements.targetAccount.textContent = transferData.targetAccount;

        // Obtener referencias para montos y detalles
        const amountElements = {
            amount: document.getElementById('successAmount'),
            commission: document.getElementById('successCommission'),
            total: document.getElementById('successTotal'),
            reason: document.getElementById('successReason')
        };

        // Verificar elementos de montos
        if (!amountElements.amount || !amountElements.commission || 
            !amountElements.total || !amountElements.reason) {
            console.error('No se encontraron elementos para mostrar los montos');
            return;
        }

        // Montos y detalles
        const commission = transferData.type === 'external' ? 0.36 : 0.00;
        const total = parseFloat(transferData.amount) + commission;
        
        amountElements.amount.textContent = `$ ${parseFloat(transferData.amount).toFixed(2)}`;
        
        if (transferData.type === 'external') {
            amountElements.commission.textContent = `$ 0.36`;
        } else {
            amountElements.commission.textContent = `$ 0.00`;
        }
        amountElements.total.textContent = `$ ${total.toFixed(2)}`;
        amountElements.reason.textContent = transferData.reason || '-';

        // Ocultar otras vistas y mostrar la vista de éxito
        document.querySelectorAll('.tab-content').forEach(content => {
            content.style.display = 'none';
            content.classList.remove('active');
        });
        
        const successSection = document.getElementById('successSection');
        successSection.style.display = 'block';
        successSection.classList.add('active');
    }

    // Función para mostrar la vista de confirmación
    // Función para obtener iniciales
    function getInitials(name) {
        return name.split(' ')
            .map(word => word[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
    }

    function showConfirmationModal(type, data) {
        // Actualizar stepper al paso 2 (confirmación)
        updateStepper(1);
        
        const { sourceAccount, targetAccount, amount, reason, bank } = data;
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const sourceAcc = currentUser.accounts.find(acc => acc.number === sourceAccount);
        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
        const beneficiary = beneficiaries.find(b => b.accountNumber === targetAccount);
        
        // Obtener referencias a los elementos
        const modalTransferType = document.getElementById('modalTransferType');
        const sourceAccountName = document.getElementById('summarySourceAccountName');
        const sourceAccountType = document.getElementById('summarySourceAccountType');
        const sourceAccountNumber = document.getElementById('summarySourceAccountNumber');
        const sourceInitials = document.getElementById('summarySourceInitials');
        const beneficiaryNameElement = document.getElementById('summaryBeneficiaryName');
        const targetAccountType = document.getElementById('summaryTargetAccountType');
        const targetInitials = document.getElementById('summaryTargetInitials');

        // Actualizar tipo de transferencia
        if (modalTransferType) {
            modalTransferType.textContent = type === 'external' ? 'Transferencia Interbancaria' : 'Transferencia Interna';
        }

        // Cuenta origen - Usar el nombre del usuario actual
        if (sourceAccountName) sourceAccountName.textContent = currentUser.name;
        if (sourceAccountType) sourceAccountType.textContent = sourceAcc.type;
        if (sourceAccountNumber) sourceAccountNumber.textContent = sourceAcc.number;
        if (sourceInitials) sourceInitials.textContent = getInitials(currentUser.name);

        // Cuenta destino
        const beneficiaryNameText = beneficiary ? beneficiary.name : 'No especificado';
        const accountType = beneficiary ? beneficiary.accountName : (type === 'external' ? 'Cuenta Externa' : 'Cuenta Interna');
        if (beneficiaryNameElement) beneficiaryNameElement.textContent = beneficiaryNameText;
        if (targetAccountType) targetAccountType.textContent = accountType;
        if (targetInitials) targetInitials.textContent = getInitials(beneficiaryNameText);
        
        const targetAccountElement = document.getElementById('summaryTargetAccount');
        if (targetAccountElement) {
            if (type === 'external' && bank) {
                targetAccountElement.textContent = `${targetAccount} (${bankNames[bank] || bank})`;
            } else {
                targetAccountElement.textContent = targetAccount;
            }
        }

        // Monto y detalles
        const transferAmount = parseFloat(amount);
        const commission = type === 'external' ? 0.36 : 0.00;
        const total = transferAmount + commission;

        // Obtener referencias a los elementos
        const amountElement = document.getElementById('summaryAmount');
        const reasonElement = document.getElementById('summaryReason');
        const commissionElement = document.getElementById('summaryCommission');
        const totalElement = document.getElementById('summaryTotal');

        // Verificar y actualizar los elementos si existen
        if (amountElement) amountElement.textContent = `$ ${transferAmount.toFixed(2)}`;
        if (reasonElement) reasonElement.textContent = reason || '-';
        
        // Mostrar/ocultar y actualizar campos de comisión
        if (type === 'external') {
            if (commissionElement) commissionElement.textContent = `$ 0.36`;
        } else {
            if (commissionElement) commissionElement.textContent = `$ 0.00`;
        }
        
        if (totalElement) totalElement.textContent = `$ ${total.toFixed(2)}`;

        // Ocultar el formulario actual y mostrar la vista de confirmación
        document.querySelector(`#${type}`).style.display = 'none';
        const confirmationOverlay = document.getElementById('confirmationOverlay');
        confirmationOverlay.style.display = 'block';
        confirmationOverlay.classList.add('active');

        // Mostrar/ocultar mensaje informativo para transferencias externas
        const externalTransferInfo = document.getElementById('externalTransferInfo');
        if (externalTransferInfo) {
            if (type === 'external') {
                externalTransferInfo.style.display = 'block';
            } else {
                externalTransferInfo.style.display = 'none';
            }
        }

        // Retornar una promesa que se resolverá cuando el usuario tome una decisión
        return new Promise((resolve, reject) => {
            confirmTransferBtn.onclick = () => {
                // Limpiar mensaje de error previo
                const quotaErrorMsg = document.getElementById('transferQuotaError');
                if (quotaErrorMsg) {
                    quotaErrorMsg.style.display = 'none';
                }

                // Validar límite diario de cuotas antes de proceder
                const transferType = type === 'external' ? 'external' : 'internal';
                if (!validateTransferQuota(transferType, transferAmount)) {
                    // Obtener detalles del límite para mostrar información específica
                    const quotaDetails = getQuotaLimitDetails(transferType, transferAmount);
                    const transferTypeText = transferType === 'external' ? 'interbancarias' : 'internas';
                    
                    // Mostrar modal de límite excedido
                    showQuotaExceededModal(transferTypeText, quotaDetails.remaining);
                    return; // No proceder con la transferencia
                }
                
                // Actualizar stepper al paso 3 (seguridad)
                updateStepper(2);
                
                // Ocultar vista de confirmación y mostrar vista de seguridad
                document.getElementById('confirmationOverlay').style.display = 'none';
                document.getElementById('confirmationOverlay').classList.remove('active');
                
                // Mostrar vista de seguridad
                const securityOverlay = document.getElementById('securityOverlay');
                const securityTransferType = document.getElementById('securityTransferType');
                securityTransferType.textContent = type === 'external' ? 'Transferencia Interbancaria' : 'Transferencia Interna';
                
                securityOverlay.style.display = 'block';
                securityOverlay.classList.add('active');
                
                // Generar y mostrar código
                const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
                document.getElementById('notificationCode').textContent = randomCode;
                
                // Mostrar notificación
                showSecurityNotification();
                
                // Iniciar temporizador
                startSecurityTimer();
                
                // Configurar los inputs del código y la función de transferencia
                setupSecurityInputs({
                    sourceAccount,
                    targetAccount,
                    amount: transferAmount,
                    reason,
                    type,
                    bank
                });
                
                resolve(true);
            };

            cancelTransferBtn.onclick = () => {
                // Limpiar mensaje de error de cuota al regresar
                const quotaErrorMsg = document.getElementById('transferQuotaError');
                if (quotaErrorMsg) {
                    quotaErrorMsg.style.display = 'none';
                }
                
                // Regresar al paso 1 (formulario)
                updateStepper(0);
                
                const formType = type === 'external' ? 'external' : 'internal';
                
                // Mantener el selector de tipo oculto
                document.querySelector('.transfer-type-selector').classList.add('hidden');
                
                // Ocultar confirmación y mostrar formulario
                document.getElementById('confirmationOverlay').style.display = 'none';
                document.getElementById('confirmationOverlay').classList.remove('active');
                document.getElementById(formType).style.display = 'block';
                document.getElementById(formType).classList.add('active');
                resolve(false);
            };
        });
    }

    async function processInternalTransfer(sourceAccount, targetAccount, amount, reason) {
        try {
            // Obtener datos actuales
            const currentUser = JSON.parse(localStorage.getItem('currentUser'));
            const sourceAcc = currentUser.accounts.find(acc => acc.number === sourceAccount);
            const parsedAmount = parseFloat(amount);
            
            // Validar fondos suficientes
            if (parseFloat(sourceAcc.balance) < parsedAmount) {
                showSuccessModal('Saldo insuficiente para realizar la transferencia');
                return false;
            }

            // Mostrar modal de confirmación sin realizar la transferencia aún
            const confirmed = await showConfirmationModal('internal', {
                sourceAccount,
                targetAccount,
                amount: parsedAmount,
                reason
            });

            // Solo retornar si la confirmación fue exitosa
            return confirmed;

        } catch (error) {
            console.error('Error en processInternalTransfer:', error);
            showSuccessModal('Error al procesar la transferencia');
            return false;
        }

        return true;
    }

    // Manejar envío del formulario interno
    internalTransferForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        if (!validateInternalForm()) {
            return;
        }

        const submitButton = document.getElementById('submitTransfer');
        submitButton.disabled = true;

        try {
            const success = await processInternalTransfer(
                sourceAccountSelect.value,
                targetAccountSelect.value,
                amountInput.value,
                reasonTextarea.value.trim()
            );
            
            if (success) {
                this.reset();
                // Recargar datos actualizados
                loadUserAccounts(sourceAccountSelect);
                loadUserAccounts(externalSourceAccountSelect);
                
                // Actualizar el dashboard si está visible
                const dashboardElement = document.getElementById('dashboard');
                if (dashboardElement) {
                    const event = new CustomEvent('transactionCompleted');
                    document.dispatchEvent(event);
                }
            }
        } finally {
            submitButton.disabled = false;
        }
    });

    // Función para añadir una nueva transacción
    function addNewTransaction(sourceAccount, targetAccount, amount, description, beneficiaryName) {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) return false;

        // Asegurarse de que existe el array de transacciones
        if (!currentUser.transactions) {
            currentUser.transactions = [];
        }

        // Encontrar la cuenta origen y actualizar su balance
        const account = currentUser.accounts.find(acc => acc.number === sourceAccount);
        if (!account) return false;

        // Actualizar el balance de la cuenta
        account.balance = parseFloat((parseFloat(account.balance) - parseFloat(amount)).toFixed(2));

        // Crear la nueva transacción
        const newTransaction = {
            id: Date.now(),
            type: 'transfer',
            amount: -Math.abs(parseFloat(amount)), // Siempre negativo para transferencias salientes
            date: new Date().toISOString(),
            description: description,
            sourceAccount: sourceAccount,
            targetAccount: targetAccount,
            balance: account.balance,
            status: 'completed',
            beneficiaryName: beneficiaryName,
            reference: generateReferenceNumber()
        };

        // Agregar la transacción al inicio del array
        currentUser.transactions.unshift(newTransaction);

        // Guardar los cambios en el localStorage
        try {
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Disparar evento de actualización
            const event = new CustomEvent('transactionUpdated', {
                detail: { transaction: newTransaction }
            });
            document.dispatchEvent(event);
            
            return true;
        } catch (error) {
            console.error('Error al guardar la transacción:', error);
            return false;
        }
    }

    // Enlaces para registrar beneficiarios
    registerBeneficiaryLink.addEventListener('click', function(e) {
        e.preventDefault();
        window.location.href = '../pages/add-beneficiary.html?type=internal';
    });

    registerExternalBeneficiaryLink.addEventListener('click', function(e) {
        e.preventDefault();
        window.location.href = '../pages/add-beneficiary.html?type=external';
    });



    // Validar formulario externo
    function validateExternalForm() {
        let isValid = true;
        
        // Validar cuenta origen
        if (!externalSourceAccountSelect.value) {
            externalSourceAccountSelect.classList.add('error');
            document.getElementById('externalSourceAccountError').classList.add('visible');
            isValid = false;
        } else {
            externalSourceAccountSelect.classList.remove('error');
            document.getElementById('externalSourceAccountError').classList.remove('visible');
        }

        // Validar cuenta destino
        if (!externalTargetAccountSelect.value) {
            externalTargetAccountSelect.classList.add('error');
            document.getElementById('externalTargetAccountError').classList.add('visible');
            isValid = false;
        } else {
            externalTargetAccountSelect.classList.remove('error');
            document.getElementById('externalTargetAccountError').classList.remove('visible');
        }

        // Validar monto
        const externalAmount = document.getElementById('externalAmount');
        if (!externalAmount.value || parseFloat(externalAmount.value) <= 0) {
            externalAmount.classList.add('error');
            document.getElementById('externalAmountError').classList.add('visible');
            isValid = false;
        } else {
            // Obtener saldo disponible de la cuenta origen
            const userData = JSON.parse(localStorage.getItem('currentUser'));
            const selectedAccount = userData?.accounts?.find(acc => acc.number === externalSourceAccountSelect.value);
            const accountBalance = selectedAccount?.balance || 0;
            const transferAmount = parseFloat(externalAmount.value);
            const commission = 0.36; // Comisión por transferencia interbancaria
            const totalRequired = transferAmount + commission;

            // Validar que el monto + comisión no exceda el saldo disponible
            if (totalRequired > accountBalance) {
                externalAmount.classList.add('error');
                const errorElement = document.getElementById('externalAmountError');
                errorElement.textContent = `El monto no puede exceder el saldo disponible de $${accountBalance.toFixed(2)} (+ $0.36 comisión)`;
                errorElement.classList.add('visible');
                isValid = false;
            } else {
                externalAmount.classList.remove('error');
                document.getElementById('externalAmountError').classList.remove('visible');
            }
        }

        return isValid;
    }

    // Procesar transferencia externa
    async function processExternalTransfer(sourceAccount, bank, targetAccount, amount, reason) {
        try {
            // Obtener datos actuales
            const currentUser = JSON.parse(localStorage.getItem('currentUser'));
            const sourceAcc = currentUser.accounts.find(acc => acc.number === sourceAccount);
            const parsedAmount = parseFloat(amount);
            const commission = 0.36; // Comisión por transferencia interbancaria
            const totalAmount = parsedAmount + commission;
            
            // Validar fondos suficientes (incluyendo comisión)
            if (parseFloat(sourceAcc.balance) < totalAmount) {
                showAlert('Saldo insuficiente para realizar la transferencia (incluye comisión de $0.36)');
                return false;
            }

            // Mostrar modal de confirmación y esperar respuesta
            const confirmed = await showConfirmationModal('external', {
                sourceAccount,
                targetAccount,
                amount: parsedAmount,
                bank,
                reason
            });

            if (!confirmed) {
                return false;
            }

            return true;

        
        } catch (error) {
            console.error('Error en processExternalTransfer:', error);
            showAlert('Error al procesar la transferencia');
            return false;
        }
    }

    // Manejar envío del formulario externo
    externalTransferForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        if (!validateExternalForm()) {
            return;
        }

        const submitButton = document.getElementById('submitExternalTransfer');
        submitButton.disabled = true;

        try {
            const reason = document.getElementById('externalReason').value.trim();
            
            // Obtener banco del beneficiario seleccionado
            const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
            const selectedBeneficiary = beneficiaries.find(b => b.accountNumber === externalTargetAccountSelect.value && b.type === 'external');
            const bankName = selectedBeneficiary ? selectedBeneficiary.bank : '';
            
            const success = await processExternalTransfer(
                externalSourceAccountSelect.value,
                bankName,
                externalTargetAccountSelect.value,
                document.getElementById('externalAmount').value,
                reason
            );
            
            if (success) {
                // Ocultar vista de confirmación y mostrar vista de seguridad
                document.getElementById('confirmationOverlay').style.display = 'none';
                document.getElementById('confirmationOverlay').classList.remove('active');
                
                // Mostrar vista de seguridad
                const securityOverlay = document.getElementById('securityOverlay');
                const securityTransferType = document.getElementById('securityTransferType');
                securityTransferType.textContent = 'Transferencia Interbancaria';
                
                securityOverlay.style.display = 'block';
                securityOverlay.classList.add('active');
                
                // Obtener información del banco desde el beneficiario seleccionado
                const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
                const selectedBeneficiary = beneficiaries.find(b => b.accountNumber === externalTargetAccountSelect.value);
                
                // Mostrar notificación y configurar la seguridad
                setupSecurityInputs({
                    type: 'external',
                    sourceAccount: externalSourceAccountSelect.value,
                    targetAccount: externalTargetAccountSelect.value,
                    amount: parseFloat(document.getElementById('externalAmount').value),
                    bank: selectedBeneficiary ? selectedBeneficiary.bank : 'Banco Externo',
                    reason: document.getElementById('externalReason').value.trim()
                });
                
                // Mostrar notificación con el código
                showSecurityNotification();
                
                // Iniciar temporizador
                startSecurityTimer();
            }
        } finally {
            submitButton.disabled = false;
        }
    });

    // Funciones para la verificación de seguridad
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

    // Manejar el reenvío de código
    document.getElementById('resendSecurityCode').addEventListener('click', function() {
        showSecurityNotification();
    });

    // Variable global para mantener referencia al timer actual
    let currentSecurityTimer = null;

    function startSecurityTimer() {
        const timerElement = document.getElementById('securityTimer');
        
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
                const notification = document.querySelector('.email-notification');
                if (notification) {
                    notification.style.animation = 'slideOut 0.5s ease-out forwards';
                    setTimeout(() => {
                        notification.style.display = 'none';
                        notification.remove();
                    }, 500);
                }

                // Ocultar overlay de seguridad
                document.getElementById('securityOverlay').style.display = 'none';

                // Mostrar mensaje de expiración
                showAlert('El código de seguridad ha expirado. Por favor, intente la transferencia nuevamente.');

                // Volver a la vista de tipo de transferencia y resetear el formulario
                showTransferTypeSelection();
                resetTransferForm();
            }
        }, 1000);

        return currentSecurityTimer;
    }

    // Función para configurar los inputs de seguridad y manejar la transferencia
    function setupSecurityInputs(transferData) {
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
                hiddenInput.value = Array.from(newCodeInputs).map(input => input.value).join('');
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
                
                if (code.length !== 6) {
                    errorMessage.textContent = 'Por favor, ingrese el código completo';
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

                // En modo simulación, cualquier código es válido
                // Procesar la transferencia real aquí
                let success = false;
                if (transferData.type === 'external') {
                    // Obtener beneficiario
                    const beneficiary = JSON.parse(localStorage.getItem('beneficiaries')).find(b => b.accountNumber === transferData.targetAccount);
                    const beneficiaryName = beneficiary ? beneficiary.name : transferData.targetAccount;
                    
                    // Obtener el nombre completo del banco
                    const bankName = bankNames[transferData.bank] || transferData.bank;
                    
                    // Generar descripción
                    const description = `Transferencia interbancaria a ${beneficiaryName} - ${bankName}`;
                    
                    // Agregar la transacción
                    success = addNewTransaction(
                        transferData.sourceAccount,
                        transferData.targetAccount,
                        transferData.amount + 0.36, // Incluir comisión
                        description,
                        beneficiaryName
                    );

                    if (success) {
                        transferData.beneficiaryName = beneficiaryName;
                    }
                } else {
                    // Obtener beneficiario
                    const beneficiary = JSON.parse(localStorage.getItem('beneficiaries')).find(b => b.accountNumber === transferData.targetAccount);
                    const beneficiaryName = beneficiary ? beneficiary.name : transferData.targetAccount;
                    
                    // Generar descripción
                    const description = transferData.reason ? 
                        `Transferencia a ${beneficiaryName} - ${transferData.reason}` : 
                        `Transferencia a ${beneficiaryName}`;
                    
                    // Agregar la transacción
                    success = addNewTransaction(
                        transferData.sourceAccount,
                        transferData.targetAccount,
                        transferData.amount,
                        description,
                        beneficiaryName
                    );

                    if (success) {
                        transferData.beneficiaryName = beneficiaryName;
                    }
                }

                if (success) {
                    // Actualizar cuotas diarias después de transferencia exitosa
                    const transferType = transferData.type || 'internal';
                    updateTransferQuotaAfterSuccess(transferType, transferData.amount);
                    
                    // Recargar datos
                    loadUserAccounts(sourceAccountSelect);
                    loadUserAccounts(externalSourceAccountSelect);
                    
                    // Actualizar dashboard si está visible
                    const dashboardElement = document.getElementById('dashboard');
                    if (dashboardElement) {
                        document.dispatchEvent(new CustomEvent('transactionCompleted'));
                    }

                    // Ocultar la notificación del código
                    const notification = document.querySelector('.email-notification');
                    if (notification) {
                        notification.style.animation = 'slideOut 0.5s ease-out forwards';
                        setTimeout(() => {
                            notification.style.display = 'none';
                        }, 500);
                    }

                    // Mostrar vista de transferencia exitosa con los datos
                    showTransferSuccess({
                        sourceAccount: transferData.sourceAccount,
                        beneficiaryName: transferData.beneficiaryName,
                        targetAccount: transferData.targetAccount,
                        type: transferData.type,
                        bank: transferData.type === 'external' ? 
                            bankNames[transferData.bank] : 'Banco propio',
                        amount: transferData.amount,
                        reason: transferData.reason
                    });
                } else {
                    errorMessage.textContent = 'Error al procesar la transferencia';
                    errorMessage.style.display = 'block';
                }
            } finally {
                // Asegurarse de volver a habilitar el botón
                if (submitButton) submitButton.disabled = false;
            }
        };

        // Registrar el nuevo handler
        securityForm.addEventListener('submit', securityForm._submitHandler);

        // Remover listeners antiguos del botón de reenvío
        const resendButton = document.getElementById('resendSecurityCode');
        const newResendButton = resendButton.cloneNode(true);
        resendButton.parentNode.replaceChild(newResendButton, resendButton);

        // Configurar nuevo listener para reenvío de código
        newResendButton.addEventListener('click', function(e) {
            e.preventDefault();
            const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
            document.getElementById('notificationCode').textContent = randomCode;
            showSecurityNotification();
        });

        // Remover listeners antiguos del botón de cerrar
        const cancelButton = document.getElementById('cancelSecurity');
        const newCancelButton = cancelButton.cloneNode(true);
        cancelButton.parentNode.replaceChild(newCancelButton, cancelButton);

        // Configurar nuevo listener para cerrar
        newCancelButton.addEventListener('click', function() {
            showExitConfirmationModal(() => {
                // Ocultar la notificación del código
                const notification = document.querySelector('.email-notification');
                if (notification) {
                    notification.style.animation = 'slideOut 0.5s ease-out forwards';
                    setTimeout(() => {
                        notification.style.display = 'none';
                        notification.remove(); // Remover completamente la notificación
                    }, 500);
                }
                showTransferTypeSelection();
            });
        });
    }

    // Cargar datos iniciales
    loadUserAccounts(sourceAccountSelect);
    loadBeneficiaries(targetAccountSelect, 'internal');
    loadUserAccounts(externalSourceAccountSelect);
    loadBeneficiaries(externalTargetAccountSelect, 'external');
});

// Funciones para verificar límites diarios de cuotas
function validateTransferQuota(transferType, amount) {
    // Usar las funciones del módulo services.js
    if (typeof checkDailyQuotaLimit === 'function') {
        const quotaCheck = checkDailyQuotaLimit(transferType, amount);
        return quotaCheck.allowed;
    }
    
    // Si no están disponibles las funciones de cuotas, permitir la transferencia
    return true;
}

// Función para obtener detalles del límite de cuota (para mensajes informativos)
function getQuotaLimitDetails(transferType, amount) {
    if (typeof checkDailyQuotaLimit === 'function') {
        const quotaCheck = checkDailyQuotaLimit(transferType, amount);
        const formatCurrency = (amt) => new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amt);
        
        return {
            allowed: quotaCheck.allowed,
            limit: formatCurrency(quotaCheck.limit),
            used: formatCurrency(quotaCheck.currentTotal),
            remaining: formatCurrency(quotaCheck.remaining),
            attempted: formatCurrency(quotaCheck.attempted)
        };
    }
    
    return { allowed: true };
}

function updateTransferQuotaAfterSuccess(transferType, amount) {
    // Actualizar el total diario después de una transferencia exitosa
    if (typeof updateDailyTransferTotal === 'function') {
        updateDailyTransferTotal(transferType, amount);
    }
}

function showQuotaInfo(transferType) {
    // Mostrar información actual de cuotas al usuario
    if (typeof getDailyQuotaLimits === 'function' && typeof getDailyTransferTotal === 'function') {
        const limits = getDailyQuotaLimits();
        const currentTotal = getDailyTransferTotal(transferType);
        const remaining = limits[transferType].daily - currentTotal;
        
        const formatCurrency = (amt) => new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amt);
        
        return {
            limit: formatCurrency(limits[transferType].daily),
            used: formatCurrency(currentTotal),
            remaining: formatCurrency(Math.max(0, remaining))
        };
    }
    
    return null;
}

// Función para mostrar el modal de límite excedido
function showQuotaExceededModal(transferType, availableAmount) {
    const modal = document.getElementById('quotaExceededModal');
    const errorTitle = document.getElementById('quotaErrorTitle');
    const availableText = document.getElementById('quotaAvailableAmount');
    const acceptBtn = document.getElementById('quotaModalAccept');
    
    if (modal && errorTitle && availableText && acceptBtn) {
        // Configurar textos del modal
        errorTitle.textContent = `Ha excedido el límite de cupo diario para transferencias ${transferType}`;
        availableText.textContent = `Usted tiene un monto disponible de ${availableAmount}`;
        
        // Mostrar modal
        modal.classList.add('active');
        
        // Configurar botón de aceptar
        acceptBtn.onclick = () => {
            modal.classList.remove('active');
        };
        
        // Cerrar modal al hacer clic fuera del contenido
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
        
        // Cerrar modal con tecla ESC
        const handleEscKey = (e) => {
            if (e.key === 'Escape' && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.removeEventListener('keydown', handleEscKey);
            }
        };
        document.addEventListener('keydown', handleEscKey);
    }
}

// Función para generar PDF del comprobante de transferencia
function generateTransferReceiptPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Configurar fuente monospace para mantener formato
    doc.setFont("courier");
    doc.setFontSize(10);
    
    let yPosition = 20;
    const lineHeight = 6;
    const leftMargin = 55;
    const rightMargin = 55;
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
    
    // Función para censurar número de cuenta
    function censorAccountNumber(accountNumber) {
        if (!accountNumber) return "**** XXXX";
        const accountStr = accountNumber.toString();
        if (accountStr.length < 4) return "**** XXXX";
        const lastFour = accountStr.slice(-4);
        return `**** ${lastFour}`;
    }
    
    // Generar número de comprobante de 14 dígitos
    const receiptNumber = Math.floor(10000000000000 + Math.random() * 90000000000000).toString();
    
    // Encabezado
    addCenteredLine("TRANSFERENCIA EXITOSA");
    addCenteredLine("COAC POLITECNICA LTDA");
    addCenteredLine("RUC - 1790641392001");
    addCenteredLine("COMPROBANTE DE TRANSFERENCIA");
    addCenteredLine(`COMPROBANTE - ${receiptNumber}`);
    
    // Línea separadora
    addLine("----------------------------------------------");
    
    // Datos fijos
    addLine("AGENCIA: 400495 APP MOVIL");
    addLine("SEC ADQYSW: 1662/445145");
    addLine("UUID: F982AF35-572D-4BC5-8207-0ADF973ACEIC");
    
    // Obtener datos de la transferencia exitosa
    const successAmountElement = document.getElementById('successAmount');
    const successFeeElement = document.getElementById('successFee');
    const successTotalElement = document.getElementById('successTotal');
    
    console.log('Elementos de montos encontrados:');
    console.log('successAmountElement:', successAmountElement);
    console.log('successFeeElement:', successFeeElement);
    console.log('successTotalElement:', successTotalElement);
    
    const successAmount = successAmountElement ? successAmountElement.textContent : '$0.00';
    const successTotal = successTotalElement ? successTotalElement.textContent : '$0.00';
    
    // Determinar el tipo de transferencia para la comisión
    const currentTransferType = sessionStorage.getItem('currentTransferType') || 'internal';
    const isInternal = currentTransferType === 'internal';
    
    console.log('DEBUG - Información de transferencia:');
    console.log('currentTransferType desde sessionStorage:', currentTransferType);
    console.log('isInternal:', isInternal);
    console.log('successFeeElement existe:', !!successFeeElement);
    
    // Para la comisión, usar el elemento si existe, sino calcular basado en el tipo
    let successFee;
    if (successFeeElement) {
        successFee = successFeeElement.textContent;
        console.log('Usando comisión del elemento:', successFee);
    } else {
        // Si no existe el elemento, calcular según el tipo de transferencia
        successFee = isInternal ? '$0.00' : '$ 0.36';
        console.log('Comisión calculada:', successFee, '(isInternal:', isInternal, ')');
    }
    
    console.log('Valores obtenidos:');
    console.log('Monto:', successAmount);
    console.log('Comisión:', successFee);
    console.log('Total:', successTotal);
    console.log('Tipo de transferencia:', currentTransferType);
    
    // Valores monetarios (alineados a la derecha)
    addLineWithRightValue("MONTO:", successAmount);
    addLineWithRightValue("COMISION:", successFee);
    addLineWithRightValue("TOTAL:", successTotal);
    
    // Fecha y hora actual
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const dateTimeFormatted = `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
    
    addLine(`FECHA HORA: ${dateTimeFormatted}`);
    
    // Línea separadora
    addLine("--------------------------------------------------");
    
    // Obtener datos de la segunda fila de la vista de éxito
    
    // Cuenta origen (segunda fila - primera caja)
    const sourceAccountNumber = document.getElementById('successSourceAccountNumber')?.textContent || '';
    const sourceName = document.getElementById('successSourceAccountName')?.textContent || '';
    
    addLine("CUENTA ORIGEN");
    addLine(`NOMBRE: ${sourceName}`);
    addLine(`NUMERO CUENTA: ${censorAccountNumber(sourceAccountNumber)}`);
    
    // Línea separadora
    addLine("--------------------------------------------------");
    
    // Cuenta destino (segunda fila - segunda caja)
    const targetAccountNumber = document.getElementById('successTargetAccount')?.textContent || '';
    const targetName = document.getElementById('successBeneficiaryName')?.textContent || '';
    
    addLine("CUENTA DESTINO");
    addLine(`NOMBRE: ${targetName}`);
    addLine(`NUMERO CUENTA: ${censorAccountNumber(targetAccountNumber)}`);
    
    // Banco
    if (isInternal) {
        addLine("BANCO: COAC POLITECNICA LTDA");
    } else {
        // Para transferencias externas, obtener el banco del beneficiario desde localStorage
        let beneficiaryBank = 'BANCO EXTERNO';
        if (targetAccountNumber) {
            const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
            const beneficiary = beneficiaries.find(b => 
                b.accountNumber === targetAccountNumber && b.type === 'external'
            );
            console.log('Buscando banco para cuenta:', targetAccountNumber);
            console.log('Beneficiario encontrado para banco:', beneficiary);
            if (beneficiary && beneficiary.bank) {
                beneficiaryBank = beneficiary.bank;
                console.log('Banco encontrado:', beneficiaryBank);
            }
        }
        addLine(`BANCO: ${beneficiaryBank.toUpperCase()}`);
    }
    
    // Correo electrónico y motivo
    const reasonElement = document.getElementById('summaryReason');
    const reason = reasonElement ? reasonElement.textContent.trim() : '';
    
    // Obtener correo electrónico del localStorage
    let email = '';
    
    if (targetAccountNumber) {
        // Buscar en beneficiarios (tanto internos como externos)
        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries') || '[]');
        console.log('Beneficiarios disponibles:', beneficiaries);
        console.log('Buscando cuenta:', targetAccountNumber);
        
        const beneficiary = beneficiaries.find(b => 
            b.accountNumber === targetAccountNumber && 
            (b.type === 'internal' || b.type === 'external')
        );
        
        console.log('Beneficiario encontrado:', beneficiary);
        
        if (beneficiary && beneficiary.mail) {
            email = beneficiary.mail;
            console.log('Email encontrado:', email);
        }
    }
    
    addLine(`CORREO ELECTRONICO: ${email || '-'}`);
    addLine(`MOTIVO: ${reason || '-'}`);
    
    // Crear blob y URL del PDF para vista previa
    const pdfBlob = doc.output('blob');
    const pdfUrl = URL.createObjectURL(pdfBlob);
    
    // Mostrar vista previa
    const modal = document.getElementById('pdfPreviewModal');
    const iframe = document.getElementById('pdfPreviewFrame');
    
    if (!modal || !iframe) {
        // Fallback: descargar directamente si no hay elementos de vista previa
        const fileName = `Comprobante_Transferencia_${receiptNumber}.pdf`;
        doc.save(fileName);
        return;
    }

    // Limpiar URL anterior si existe
    if (iframe.src) {
        URL.revokeObjectURL(iframe.src);
    }

    // Configuration para mejor visualización del PDF
    iframe.onload = function() {
        console.log('PDF cargado correctamente');
    };
    
    iframe.onerror = function() {
        console.error('Error cargando PDF');
        // Fallback: abrir en nueva ventana
        window.open(pdfUrl, '_blank');
        modal.style.display = 'none';
    };
    
    // Establecer src con tipo MIME específico
    iframe.src = pdfUrl + '#toolbar=1&navpanes=0&scrollbar=1&view=FitH';
    modal.style.display = 'block';
    
    // Limpiar URL cuando se cierre el modal
    const handleModalClose = function() {
        modal.style.display = 'none';
        iframe.src = '';
        // Limpiar el blob URL también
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
            const fileName = `Comprobante_Transferencia_${receiptNumber}.pdf`;
            doc.save(fileName);
        }
        if (e.key === 'Escape') {
            handleModalClose();
            document.removeEventListener('keydown', handleKeyPress);
        }
    };
    
    document.addEventListener('keydown', handleKeyPress);
}

// Event listener para el botón de imprimir transferencias
document.addEventListener('DOMContentLoaded', function() {
    const printBtn = document.getElementById('printTransferReceipt');
    if (printBtn) {
        printBtn.addEventListener('click', generateTransferReceiptPDF);
    }
});