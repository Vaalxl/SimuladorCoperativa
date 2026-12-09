function limpiarStorageConservandoGuia() {
    // Limpia el localStorage pero conserva SOLO las preferencias válidas de la guía de bienvenida:
    // claves con la forma guiaBuho:v1:<id>[:<16 hex>] cuyo valor sea un JSON {estado, fecha} válido.
    // Todo lo demás (incluida cualquier otra clave guiaBuho:*) se descarta. (Hallazgo B-01.)
    var conservar = {};
    try {
        var formaClave = /^guiaBuho:v1:[a-z0-9-]{1,30}(?::[0-9a-f]{16})?$/;
        var formaFecha = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
        Object.keys(localStorage).forEach(function (k) {
            if (!formaClave.test(k)) { return; }
            var v = localStorage.getItem(k);
            if (typeof v !== 'string' || v.length > 100) { return; }
            var dato;
            try { dato = JSON.parse(v); } catch (e) { return; }
            if (!dato || typeof dato !== 'object' || Array.isArray(dato)) { return; }
            var llaves = Object.keys(dato);
            if (llaves.length !== 2 || llaves.indexOf('estado') < 0 || llaves.indexOf('fecha') < 0) { return; }
            if (['completada', 'saltada', 'declinada'].indexOf(dato.estado) < 0) { return; }
            if (typeof dato.fecha !== 'string' || !formaFecha.test(dato.fecha)) { return; }
            conservar[k] = v;
        });
    } catch (e) { /* sin localStorage */ }
    localStorage.clear();
    Object.keys(conservar).forEach(function (k) { localStorage.setItem(k, conservar[k]); });
}

document.addEventListener('DOMContentLoaded', function() {
    // Verificar autenticación
    if (localStorage.getItem('isAuthenticated') !== 'true') {
        window.location.href = '../index.html';
        return;
    }

    // Marcar opción de transferencias en el menú
    const menuItems = document.querySelectorAll('.sidebar-menu li a');
    menuItems.forEach(item => {
        if (item.getAttribute('href') === 'transfers.html') {
            item.parentElement.classList.add('active');
        }
    });

    // Elementos del DOM
    const usernameElement = document.getElementById('username');
    const beneficiaryForm = document.getElementById('beneficiaryForm');
    const bankSection = document.getElementById('bankSection');
    const accountNumber = document.getElementById('accountNumber');
    const errorMessage = document.getElementById('errorMessage');
    const logoutButton = document.getElementById('logout');
    const formTitle = document.getElementById('initialFormTitle');
    const bankSelect = document.querySelector('#bank');
    const stepper = document.querySelector('.stepper');
    const stepperDots = document.querySelectorAll('.stepper .dot');
    
    // Verificar si hay datos de edición y aplicarlos después de la carga inicial
    function loadEditData() {
        const editData = sessionStorage.getItem('editBeneficiary');
        if (!editData) return;

        const editBeneficiary = JSON.parse(editData);
        
        // Función auxiliar para establecer valor de forma segura
        function setFieldValue(fieldId, value) {
            const field = document.getElementById(fieldId);
            if (field) {
                field.value = value || '';
                // Disparar evento de cambio para activar cualquier listener
                const event = new Event('change', { bubbles: true });
                field.dispatchEvent(event);
            }
        }

        // Actualizar título si es edición
        if (editBeneficiary.isEdit) {
            const type = editBeneficiary.type;
            let editTitle;
            switch(type) {
                case 'internal':
                    editTitle = 'Editar cuenta interna';
                    break;
                case 'card':
                    editTitle = 'Editar tarjeta';
                    break;
                default:
                    editTitle = 'Editar cuenta interbancaria';
            }
            
            // Actualizar todos los títulos en las diferentes vistas
            const initialTitle = document.getElementById('initialFormTitle');
            const confirmTitle = document.getElementById('confirmFormTitle');
            const securityTitle = document.getElementById('securityFormTitle');
            const successTitle = document.getElementById('successFormTitle');
            
            [initialTitle, confirmTitle, securityTitle, successTitle].forEach(title => {
                if (title) {
                    title.textContent = editTitle;
                }
            });

            // Actualizar secciones visibles según el tipo
            if (bankSection) {
                bankSection.style.display = type === 'internal' ? 'none' : 'block';
            }
            
            const accountTypeSection = document.getElementById('accountTypeSection');
            if (accountTypeSection) {
                accountTypeSection.style.display = type === 'card' ? 'none' : 'block';
            }

            const accountLabel = document.querySelector('label[for="accountNumber"]');
            if (accountLabel) {
                accountLabel.textContent = type === 'card' ? 'Número de Tarjeta' : 'Número de Cuenta';
            }
        }
        
            // Pre-cargar los campos del formulario
        try {
            console.log('Datos de edición:', editBeneficiary); // Para debug

            // Guardar el ID del beneficiario original que se está editando
            if (editBeneficiary.isEdit) {
                const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
                const originalBeneficiary = beneficiaries.find(b => 
                    b.accountNumber === editBeneficiary.accountNumber &&
                    b.name === editBeneficiary.name
                );
                if (originalBeneficiary) {
                    originalBeneficiaryId = originalBeneficiary.id;
                    console.log('ID del beneficiario a editar:', originalBeneficiaryId); // Debug
                }
            }

            // Datos básicos
            setFieldValue('beneficiaryName', editBeneficiary.name);
            setFieldValue('identificationNumber', editBeneficiary.identificationNumber);
            setFieldValue('accountNumber', editBeneficiary.accountNumber);
            setFieldValue('alias', editBeneficiary.accountName); // Cargar el alias
            
            // Tipo de identificación
            const idTypeRadios = document.querySelectorAll('input[name="idType"]');
            if (editBeneficiary.identificationType) {
                let identTypeValue = editBeneficiary.identificationType.toLowerCase();
                // Normalizar el valor para coincidir con los radio buttons
                console.log('Tipo de identificación:', identTypeValue); // Debug
                
                // Asegurarse de que coincida con uno de los tres valores permitidos
                if (identTypeValue === 'cedula' || identTypeValue === 'cédula') {
                    document.getElementById('cedula').checked = true;
                } else if (identTypeValue === 'ruc' || identTypeValue === 'RUC') {
                    document.getElementById('ruc').checked = true;
                } else if (identTypeValue === 'pasaporte') {
                    document.getElementById('passport').checked = true;
                } else {
                    // Por defecto, seleccionar cédula
                    document.getElementById('cedula').checked = true;
                }
                console.log('Radio button seleccionado:', document.querySelector('input[name="idType"]:checked')?.value); // Debug
            }
            
            // Tipo de cuenta
            if (editBeneficiary.accountCategory) {
                const accountTypeRadios = document.querySelectorAll('input[name="accountType"]');
                accountTypeRadios.forEach(radio => {
                    if (radio.value.toLowerCase() === editBeneficiary.accountCategory.toLowerCase()) {
                        radio.checked = true;
                    }
                });
            }
            
            // Banco (para cuentas externas y tarjetas)
            if ((editBeneficiary.type === 'external' || editBeneficiary.type === 'card') && bankSelect) {
                console.log('Seleccionando banco:', editBeneficiary.bank); // Para debug
                if (editBeneficiary.bank) {
                    bankSelect.value = editBeneficiary.bank;
                    // Disparar evento change para actualizar dependencias
                    bankSelect.dispatchEvent(new Event('change'));
                }
            }
            
            // Datos de contacto
            setFieldValue('email', editBeneficiary.mail);            console.log('Datos pre-cargados exitosamente');
        } catch (error) {
            console.error('Error al pre-cargar los datos:', error);
        }
        
        // Limpiar datos de sessionStorage
        sessionStorage.removeItem('editBeneficiary');
    }
    
    // Llamar a loadEditData después de que el formulario esté completamente cargado
    if (document.readyState === 'complete') {
        loadEditData();
    } else {
        window.addEventListener('load', loadEditData);
    }

    // Función para actualizar el título según el tipo de cuenta
    function updateFormTitle(type) {
        // Actualizar todos los títulos en las diferentes vistas
        const initialTitle = document.getElementById('initialFormTitle');
        const confirmTitle = document.getElementById('confirmFormTitle');
        const securityTitle = document.getElementById('securityFormTitle');
        const successTitle = document.getElementById('successFormTitle');
        
        let newTitle;
        switch(type) {
            case 'internal':
                newTitle = 'Registrar cuenta interna';
                break;
            case 'card':
                newTitle = 'Registrar tarjeta';
                break;
            default:
                newTitle = 'Registrar cuenta interbancaria';
        }
        
        [initialTitle, confirmTitle, securityTitle, successTitle].forEach(title => {
            if (title) {
                title.textContent = newTitle;
            }
        });
    }

    // Determinar el tipo de cuenta desde la URL actual
    const currentUrlParams = new URLSearchParams(window.location.search);
    const isInternalAccount = currentUrlParams.get('type') === 'internal';

    // Obtener el tipo de la URL
    const urlType = currentUrlParams.get('type') || 'external';
    
    // Actualizar título inicial y visibilidad de la sección del banco
    updateFormTitle(urlType);
    if (bankSection) {
        bankSection.style.display = urlType === 'internal' ? 'none' : 'block';
    }

    // Actualizar label del número de cuenta para tarjetas
    const accountLabel = document.querySelector('label[for="accountNumber"]');
    if (accountLabel) {
        accountLabel.textContent = urlType === 'card' ? 'Número de Tarjeta' : 'Número de Cuenta';
    }

    // Ocultar selector de tipo de cuenta para tarjetas
    const accountTypeSection = document.getElementById('accountTypeSection');
    if (accountTypeSection) {
        accountTypeSection.style.display = urlType === 'card' ? 'none' : 'block';
    }

    // Cargar datos del usuario
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        console.error('No se encontraron datos del usuario');
        localStorage.clear();
        window.location.replace('../index.html');
        return;
    }

    // Actualizar nombre de usuario
    if (usernameElement) {
        usernameElement.textContent = `${currentUser.name}`;
    }

    // Actualizar iniciales del usuario
    const userInitialsElement = document.getElementById('userInitials');
    if (userInitialsElement && currentUser.name) {
        const initials = currentUser.name.split(' ')
            .map(name => name.charAt(0))
            .join('')
            .toUpperCase()
            .slice(0, 2);
        userInitialsElement.textContent = initials;
    }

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

    // Inicializar stepper en paso 1 (formulario)
    updateStepper(0);

    // Elementos del modal de confirmación de salida
    const exitModal = document.getElementById('exitConfirmationModal');
    const exitModalClose = document.getElementById('exitModalClose');
    const exitModalConfirm = document.getElementById('exitModalConfirm');

    // Obtener la página de origen desde los parámetros de la URL
    const originPage = new URLSearchParams(window.location.search).get('from') || 'transfers';

    // Función para mostrar el modal de confirmación de salida
    function showExitModal() {
        if (exitModal) {
            exitModal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
    }

    // Función para ocultar el modal de confirmación de salida
    function hideExitModal() {
        if (exitModal) {
            exitModal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }

    // Función para redirigir a la página de origen
    function redirectToOrigin() {
        const redirectMap = {
            'transfers': 'transfers.html',
            'accounts': 'accounts.html',
            'cards-pay': 'cards-pay.html'
        };
        window.location.href = redirectMap[originPage] || 'transfers.html';
    }

    // Manejar clic en botón cancelar/regresar
    const cancelButton = document.getElementById('cancelButton');
    if (cancelButton) {
        cancelButton.addEventListener('click', function(e) {
            e.preventDefault();
            showExitModal();
        });
    }

    // Manejar clic en "No, cerrar" del modal
    if (exitModalClose) {
        exitModalClose.addEventListener('click', hideExitModal);
    }

    // Manejar clic en "Sí, cancelar" del modal
    if (exitModalConfirm) {
        exitModalConfirm.addEventListener('click', redirectToOrigin);
    }

    // Cerrar modal al hacer clic fuera de él
    if (exitModal) {
        exitModal.addEventListener('click', function(e) {
            if (e.target === exitModal) {
                hideExitModal();
            }
        });
    }

    // Determinar tipo de beneficiario
    const urlParams = new URLSearchParams(window.location.search);
    const type = urlParams.get('type');

    if ((type === 'external' || type === 'card') && bankSection && bankSelect) {
        bankSection.style.display = 'block';
        bankSelect.required = true;
    } else if (bankSection && bankSelect) {
        bankSection.style.display = 'none';
        bankSelect.required = false;
    }

    // Función para formatear número de cuenta
    function formatAccountNumber(value) {
        const numbers = value.replace(/[^0-9]/g, '');
        const limited = numbers.slice(0, 16);
        const groups = limited.match(/.{1,4}/g) || [];
        return groups.join('-');
    }

    // Validar y formatear número de cuenta
    if (accountNumber) {
        accountNumber.addEventListener('input', function() {
            const formatted = formatAccountNumber(this.value);
            this.value = formatted;
            
            // Mostrar icono del banco si es una tarjeta y se han completado 16 dígitos
            updateBankIcon();
        });
    }

    // Función para actualizar el icono del banco
    function updateBankIcon() {
        const urlParams = new URLSearchParams(window.location.search);
        const type = urlParams.get('type');
        const bankSelect = document.getElementById('bank');
        const bankIconContainer = document.getElementById('bankIconContainer');
        const bankIcon = document.getElementById('bankIcon');
        const accountNumberField = document.getElementById('accountNumber');

        // Solo mostrar icono para tarjetas
        if (type !== 'card' || !bankIconContainer || !bankIcon || !accountNumberField) {
            return;
        }

        // Verificar si el número de tarjeta tiene 16 dígitos (sin contar guiones)
        const cardNumber = accountNumberField.value.replace(/-/g, '');
        const hasCompleteCardNumber = cardNumber.length === 16;
        
        // Verificar si hay un banco seleccionado
        const selectedBank = bankSelect ? bankSelect.value : '';

        if (hasCompleteCardNumber && selectedBank) {
            // Mapeo de bancos a archivos de logo
            const bankLogos = {
                'pichincha': '../assets/banco_pichincha.png',
                'pacifico': '../assets/banco_pacifico.png', 
                'produbanco': '../assets/produbanco.png',
                'guayaquil': '../assets/banco_guayaquil.png',
                'dinners': '../assets/dinners.png'
            };

            const logoPath = bankLogos[selectedBank];
            if (logoPath) {
                bankIcon.src = logoPath;
                bankIcon.alt = `Logo ${selectedBank}`;
                
                if (bankIconContainer.style.display === 'none') {
                    bankIconContainer.style.display = 'flex';
                    bankIconContainer.classList.add('show');
                    
                    // Remover la clase de animación después de que termine
                    setTimeout(() => {
                        bankIconContainer.classList.remove('show');
                    }, 300);
                }
            }
        } else {
            // Ocultar el icono si no se cumplen las condiciones
            bankIconContainer.style.display = 'none';
        }
    }

    // Event listener para cambios en el banco seleccionado
    if (bankSelect) {
        bankSelect.addEventListener('change', function() {
            updateBankIcon();
        });
    }

    // Función para actualizar validación del campo de identificación según el tipo seleccionado
    function updateIdentificationValidation() {
        const idTypeRadios = document.querySelectorAll('input[name="idType"]');
        const identificationInput = document.getElementById('identificationNumber');
        
        if (!identificationInput) return;
        
        // Obtener el tipo de identificación seleccionado
        const selectedType = Array.from(idTypeRadios).find(radio => radio.checked)?.value;
        
        // Actualizar atributos según el tipo
        if (selectedType === 'pasaporte') {
            // Pasaporte: letras y números hasta 25 caracteres
            identificationInput.maxLength = 25;
            identificationInput.placeholder = 'Ej: ABC123456 (hasta 25 caracteres)';
            identificationInput.pattern = '[A-Za-z0-9]*';
        } else {
            // Cédula y RUC: solo números
            identificationInput.maxLength = 13;
            identificationInput.placeholder = 'Ej: 1130131211';
            identificationInput.pattern = '[0-9]*';
        }
        
        // Limpiar el campo y aplicar validación de entrada
        identificationInput.value = '';
    }
    
    // Event listeners para cambios en el tipo de identificación
    const idTypeRadios = document.querySelectorAll('input[name="idType"]');
    idTypeRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            updateIdentificationValidation();
        });
    });
    
    // Validación en tiempo real del campo de identificación
    const identificationInput = document.getElementById('identificationNumber');
    if (identificationInput) {
        identificationInput.addEventListener('input', function(e) {
            const selectedType = Array.from(idTypeRadios).find(radio => radio.checked)?.value;
            
            if (selectedType === 'pasaporte') {
                // Pasaporte: permitir letras y números, máximo 25 caracteres
                this.value = this.value.replace(/[^A-Za-z0-9]/g, '').substring(0, 25);
            } else {
                // Cédula y RUC: permitir solo números, máximo 13 dígitos
                this.value = this.value.replace(/[^0-9]/g, '').substring(0, 13);
            }
        });
        
        // Inicializar la validación
        updateIdentificationValidation();
    }

    // Variables para mantener los datos del beneficiario
    let beneficiaryData = null;
    let originalBeneficiaryId = null; // ID del beneficiario original que se está editando

    // Elementos de las diferentes vistas
    const formSection = document.getElementById('formSection');
    const confirmationSection = document.getElementById('confirmationSection');
    const securitySection = document.getElementById('securitySection');

    // Elementos de la vista de confirmación
    const confirmName = document.getElementById('confirm-name');
    const confirmIdentification = document.getElementById('confirm-identification');
    const confirmAccount = document.getElementById('confirm-account');
    const confirmType = document.getElementById('confirm-type');
    const confirmBank = document.getElementById('confirm-bank');
    const confirmBankRow = document.getElementById('confirm-bank-row');

    // Función para validar el formulario
    function validateForm() {
        const name = document.getElementById('beneficiaryName').value.trim();
        const account = accountNumber.value.trim();
        const bank = type === 'external' ? document.getElementById('bank').value : null;
        const accountType = document.querySelector('input[name="accountType"]:checked')?.value;
        const idType = document.querySelector('input[name="idType"]:checked')?.value;
        const identificationNumber = document.getElementById('identificationNumber').value.trim();
        const email = document.getElementById('email').value.trim();
        let alias = document.getElementById('alias').value.trim();

        if (!alias) alias = name;

        errorMessage.textContent = '';

        if (!name) {
            errorMessage.textContent = 'Por favor, ingrese el nombre del beneficiario';
            return;
        }

        if (!identificationNumber) {
            errorMessage.textContent = 'Por favor, ingrese el número de identificación';
            return;
        }

        // Validar formato del número de identificación según el tipo
        const selectedIdType = document.querySelector('input[name="idType"]:checked')?.value;
        if (selectedIdType === 'pasaporte') {
            // Pasaporte: máximo 25 caracteres, letras y números
            if (identificationNumber.length > 25 || !/^[A-Za-z0-9]+$/.test(identificationNumber)) {
                errorMessage.textContent = 'El pasaporte debe contener solo letras y números (máximo 25 caracteres)';
                return;
            }
        } else {
            // Cédula y RUC: solo números
            if (!/^[0-9]+$/.test(identificationNumber)) {
                errorMessage.textContent = 'La cédula/RUC debe contener solo números';
                return;
            }
            if (identificationNumber.length > 13) {
                errorMessage.textContent = 'La cédula/RUC no puede exceder 13 dígitos';
                return;
            }
        }

        if (!account) {
            errorMessage.textContent = 'Por favor, ingrese el número de cuenta';
            return;
        }

        if ((type === 'external' || type === 'card') && (!bankSelect || !bankSelect.value)) {
            errorMessage.textContent = 'Por favor, seleccione un banco';
            return;
        }

        const accountDigits = account.replace(/-/g, '');
        if (accountDigits.length !== 16) {
            errorMessage.textContent = type === 'card' 
                ? 'El número de tarjeta debe tener exactamente 16 dígitos'
                : 'El número de cuenta debe tener exactamente 16 dígitos';
            return;
        }

        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
        
        // Filtrar el beneficiario original si estamos en modo edición
        let beneficiariesToCheck = beneficiaries;
        if (originalBeneficiaryId) {
            beneficiariesToCheck = beneficiaries.filter(b => b.id !== originalBeneficiaryId);
            console.log('Excluyendo beneficiario con ID:', originalBeneficiaryId, 'de la validación'); // Debug
        }
        
        const existingBeneficiary = beneficiariesToCheck.find(b => 
            b.accountNumber.replace(/-/g, '') === accountDigits && 
            (type === 'internal' || (type === 'external' && b.bank === bank))
        );

        if (existingBeneficiary) {
            errorMessage.textContent = 'Este beneficiario ya está registrado';
            return;
        }

        // Guardar los datos del beneficiario para usar en la confirmación
        beneficiaryData = {
            name: name,
            accountNumber: accountDigits.replace(/(.{4})/g, '$1-').slice(0, 19),
            type: type || 'internal',
            accountCategory: type === 'card' ? 'tarjeta' : accountType,
            accountName: alias,
            identificationType: (() => {
                console.log('Valor del radio button seleccionado:', idType); // Debug
                const idTypeElement = document.querySelector('input[name="idType"]:checked');
                console.log('Elemento radio seleccionado:', idTypeElement?.id); // Debug
                switch(idTypeElement?.id) {
                    case 'cedula':
                        return 'cedula';
                    case 'ruc':
                        return 'RUC';
                    case 'passport':
                        return 'pasaporte';
                    default:
                        return 'cedula';
                }
            })(),
            identificationNumber: identificationNumber,
            mail: email || undefined,
            bank: type === 'external' && bankSelect
                ? bankSelect.options[bankSelect.selectedIndex].text
                : (type === 'card' && bankSelect
                    ? bankSelect.options[bankSelect.selectedIndex].text
                    : 'Mi Banco')
        };

        // Mostrar vista de confirmación
        showConfirmationView();
    }

    // Función para mostrar la vista de confirmación
    function showConfirmationView() {
        // Actualizar stepper al paso 2 (confirmación)
        updateStepper(1);
        
        // Actualizar datos en la vista de confirmación
        confirmName.textContent = beneficiaryData.name;
        confirmIdentification.textContent = `${beneficiaryData.identificationNumber}`;
        confirmAccount.textContent = beneficiaryData.accountNumber;
        
        // Elementos específicos para configurar según el tipo
        const confirmBoxTitle = document.getElementById('confirm-box-title');
        const confirmAccountLabel = document.getElementById('confirm-account-label');
        const confirmEmailRow = document.getElementById('confirm-email-row'); 
        const confirmCardTypeRow = document.getElementById('confirm-card-type-row');
        const confirmAccountTypeRow = document.getElementById('confirm-account-type-row');
        const confirmAliasRow = document.getElementById('confirm-alias-row');
        const confirmEmail = document.getElementById('confirm-email');
        const confirmAlias = document.getElementById('confirm-alias');
        const confirmBankIcon = document.getElementById('confirm-bank-icon');
        const confirmBankName = document.getElementById('confirm-bank-name');

        if (type === 'card') {
            // Configuración específica para tarjetas
            confirmBoxTitle.textContent = 'Tarjeta a registrar';
            confirmAccountLabel.textContent = 'No. Tarjeta';
            
            // Mostrar campos específicos de tarjeta
            confirmEmailRow.style.display = beneficiaryData.mail ? 'flex' : 'none';
            confirmCardTypeRow.style.display = 'flex';
            confirmAccountTypeRow.style.display = 'none'; // Ocultar tipo de cuenta para tarjetas
            confirmAliasRow.style.display = beneficiaryData.accountName ? 'flex' : 'none';
            confirmBankRow.style.display = 'flex';
            
            // Llenar datos específicos de tarjeta
            if (beneficiaryData.mail) {
                confirmEmail.textContent = beneficiaryData.mail;
            }
            if (beneficiaryData.accountName) {
                confirmAlias.textContent = beneficiaryData.accountName;
            }
            
            // Mostrar solo el icono del banco (sin nombre)
            const bankLogos = {
                'Banco Pichincha': '../assets/banco_pichincha.png',
                'Banco del Pacífico': '../assets/banco_pacifico.png', 
                'Produbanco': '../assets/produbanco.png',
                'Banco Guayaquil': '../assets/banco_guayaquil.png',
                'Banco Dinners Club': '../assets/dinners.png'
            };
            
            const logoPath = bankLogos[beneficiaryData.bank];
            if (logoPath) {
                confirmBankIcon.src = logoPath;
                confirmBankIcon.alt = `Logo ${beneficiaryData.bank}`;
                confirmBankIcon.style.display = 'inline';
            } else {
                confirmBankIcon.style.display = 'none';
            }
            
            // Solo mostrar el icono, no el nombre en "Tipo de tarjeta"
            confirmBankName.textContent = '';
            confirmBank.textContent = beneficiaryData.bank;
            
        } else {
            // Configuración para cuentas (interno/externo)
            confirmBoxTitle.textContent = 'Cuenta a registrar';
            confirmAccountLabel.textContent = 'No. Cta';
            
            // Ocultar campos específicos de tarjeta
            confirmEmailRow.style.display = 'none';
            confirmCardTypeRow.style.display = 'none';
            confirmAccountTypeRow.style.display = 'flex';
            confirmAliasRow.style.display = 'none';
            
            confirmType.textContent = beneficiaryData.accountCategory;
            
            if (type === 'external') {
                confirmBank.textContent = beneficiaryData.bank;
                confirmBankRow.style.display = 'flex';
            } else {
                confirmBankRow.style.display = 'none';
            }
        }

        // Ocultar vista del formulario y mostrar vista de confirmación
        formSection.style.display = 'none';
        confirmationSection.style.display = 'block';
        securitySection.style.display = 'none';
    }

    // Función para mostrar la vista de seguridad
    function showSecurityView() {
        // Actualizar stepper al paso 3 (seguridad)
        updateStepper(2);
        
        formSection.style.display = 'none';
        confirmationSection.style.display = 'none';
        securitySection.style.display = 'block';

        // Iniciar temporizador y configurar inputs del código
        setupSecurityInputs();
    }

    // Función para guardar el beneficiario
    function saveBeneficiary() {
        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
        
        if (originalBeneficiaryId) {
            // Modo edición: actualizar beneficiario existente
            const beneficiaryIndex = beneficiaries.findIndex(b => b.id === originalBeneficiaryId);
            if (beneficiaryIndex !== -1) {
                beneficiaryData.id = originalBeneficiaryId; // Mantener el ID original
                beneficiaries[beneficiaryIndex] = beneficiaryData;
                console.log('Beneficiario actualizado con ID:', originalBeneficiaryId); // Debug
            }
        } else {
            // Modo creación: agregar nuevo beneficiario
            const lastId = beneficiaries.reduce((max, b) => Math.max(max, b.id), 0);
            beneficiaryData.id = lastId + 1;
            beneficiaries.push(beneficiaryData);
            console.log('Nuevo beneficiario creado con ID:', beneficiaryData.id); // Debug
        }
        
        localStorage.setItem('beneficiaries', JSON.stringify(beneficiaries));

        // Actualizar stepper al paso 4 (éxito)
        updateStepper(3);
        
        // Ocultar vista de seguridad y mostrar vista de éxito
        document.getElementById('securitySection').style.display = 'none';
        const successSection = document.getElementById('successSection');
        
        // Actualizar datos en la vista de éxito
        successSection.querySelector('#success-name').textContent = beneficiaryData.name;
        successSection.querySelector('#success-identification').textContent =  `${beneficiaryData.identificationNumber}`;
        successSection.querySelector('#success-account').textContent = beneficiaryData.accountNumber;
        
        // Elementos específicos para configurar según el tipo
        const successSubtitle = successSection.querySelector('#success-subtitle');
        const successAccountLabel = successSection.querySelector('#success-account-label');
        const successEmailRow = successSection.querySelector('#success-email-row'); 
        const successCardTypeRow = successSection.querySelector('#success-card-type-row');
        const successAccountTypeRow = successSection.querySelector('#success-account-type-row');
        const successAliasRow = successSection.querySelector('#success-alias-row');
        const successEmail = successSection.querySelector('#success-email');
        const successAlias = successSection.querySelector('#success-alias');
        const successBankIcon = successSection.querySelector('#success-bank-icon');
        const successBankName = successSection.querySelector('#success-bank-name');
        const successBankRow = successSection.querySelector('#success-bank-row');
        const successBank = successSection.querySelector('#success-bank');
        const successType = successSection.querySelector('#success-type');

        if (beneficiaryData.type === 'card') {
            // Configuración específica para tarjetas
            successSubtitle.textContent = 'Tarjeta registrada';
            successAccountLabel.textContent = 'No. Tarjeta';
            
            // Mostrar campos específicos de tarjeta
            successEmailRow.style.display = beneficiaryData.mail ? 'flex' : 'none';
            successCardTypeRow.style.display = 'flex';
            successAccountTypeRow.style.display = 'none'; // Ocultar tipo de cuenta para tarjetas
            successAliasRow.style.display = beneficiaryData.accountName ? 'flex' : 'none';
            successBankRow.style.display = 'flex';
            
            // Llenar datos específicos de tarjeta
            if (beneficiaryData.mail) {
                successEmail.textContent = beneficiaryData.mail;
            }
            if (beneficiaryData.accountName) {
                successAlias.textContent = beneficiaryData.accountName;
            }
            
            // Mostrar solo el icono del banco (sin nombre)
            const bankLogos = {
                'Banco Pichincha': '../assets/banco_pichincha.png',
                'Banco del Pacífico': '../assets/banco_pacifico.png', 
                'Produbanco': '../assets/produbanco.png',
                'Banco Guayaquil': '../assets/banco_guayaquil.png',
                'Banco Dinners Club': '../assets/dinners.png'
            };
            
            const logoPath = bankLogos[beneficiaryData.bank];
            if (logoPath) {
                successBankIcon.src = logoPath;
                successBankIcon.alt = `Logo ${beneficiaryData.bank}`;
                successBankIcon.style.display = 'inline';
            } else {
                successBankIcon.style.display = 'none';
            }
            
            // Solo mostrar el icono, no el nombre en "Tipo de tarjeta"
            successBankName.textContent = '';
            successBank.textContent = beneficiaryData.bank;
            
        } else {
            // Configuración para cuentas (interno/externo)
            successSubtitle.textContent = 'Cuenta registrada';
            successAccountLabel.textContent = 'No. Cta';
            
            // Ocultar campos específicos de tarjeta
            successEmailRow.style.display = 'none';
            successCardTypeRow.style.display = 'none';
            successAccountTypeRow.style.display = 'flex';
            successAliasRow.style.display = 'none';
            
            successType.textContent = beneficiaryData.accountCategory;
            
            if (beneficiaryData.type === 'external') {
                successBank.textContent = beneficiaryData.bank;
                successBankRow.style.display = 'flex';
            } else {
                successBankRow.style.display = 'none';
            }
        }

        successSection.style.display = 'block';

        // Agregar evento al botón regresar
        const backButton = successSection.querySelector('.btn-secondary');
        backButton.onclick = () => {
            // Obtener la página de origen desde los parámetros de la URL
            const originPage = new URLSearchParams(window.location.search).get('from') || 'transfers';
            window.location.href = `${originPage}.html`;
        };

        // Disparar evento de actualización
        const event = new CustomEvent('beneficiaryUpdated', {
            detail: { beneficiary: beneficiaryData }
        });
        document.dispatchEvent(event);
    }

    // Event Listeners
    if (beneficiaryForm) {
        beneficiaryForm.addEventListener('submit', function(e) {
            e.preventDefault();
            validateForm();
        });
    }

    // Eventos de la vista de confirmación
    const backButton = document.getElementById('backButton');
    const confirmButton = document.getElementById('confirmButton');

    if (backButton) {
        backButton.addEventListener('click', function() {
            // Regresar al paso 1 (formulario)
            updateStepper(0);
            
            formSection.style.display = 'block';
            confirmationSection.style.display = 'none';
            securitySection.style.display = 'none';
        });
    }

    if (confirmButton) {
        confirmButton.addEventListener('click', function() {
            showSecurityView();
        });
    }

    // Eventos de la vista de seguridad
    const securityForm = document.getElementById('securityForm');
    const cancelSecurity = document.getElementById('cancelSecurity');
    const confirmSecurity = document.getElementById('confirmSecurity');

    if (securityForm) {
        securityForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const code = document.getElementById('verificationCode').value;
            if (code.length !== 6) {
                const errorMessage = document.getElementById('securityErrorMessage');
                errorMessage.textContent = 'Por favor, ingrese el código completo';
                errorMessage.style.display = 'block';
                // Aplicar clase de error a inputs vacíos
                const inputs = document.querySelectorAll('.code-input');
                inputs.forEach(input => {
                    if (!input.value) {
                        input.classList.add('error');
                    } else {
                        input.classList.remove('error');
                    }
                });
                return;
            }
            
            // En modo simulación, cualquier código es válido
            // Ocultar la notificación del código
            const notification = document.querySelector('.email-notification');
            if (notification) {
                notification.style.animation = 'slideOut 0.5s ease-out forwards';
                setTimeout(() => {
                    notification.style.display = 'none';
                    notification.remove();
                }, 500);
            }

            // Guardar beneficiario y mostrar éxito
            saveBeneficiary();
        });
    }

    if (cancelSecurity) {
        cancelSecurity.addEventListener('click', function() {
            showExitModal();
        });
    }

    // Función para mostrar la notificación de seguridad
    function showSecurityNotification() {
        const notification = document.querySelector('.email-notification');
        
        // Generar y mostrar nuevo código
        const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
        document.getElementById('notificationCode').textContent = randomCode;
        
        // Reiniciar la animación eliminando y volviendo a agregar la notificación
        notification.remove();
        setTimeout(() => {
            document.body.appendChild(notification);
            notification.style.display = 'block';
            notification.style.animation = 'slideInNotification 0.5s ease-out';
            
            // Ocultar después de 30 segundos
            setTimeout(() => {
                notification.style.animation = 'slideOut 0.5s ease-out forwards';
                setTimeout(() => {
                    notification.style.display = 'none';
                }, 500);
            }, 30000);
        }, 100);
    }

    // Variable global para mantener referencia al timer actual
    let currentSecurityTimer = null;

    function startSecurityTimer() {
        const timerElement = document.getElementById('securityTimer');
        
        // Limpiar timer anterior si existe
        if (currentSecurityTimer) {
            clearInterval(currentSecurityTimer);
            currentSecurityTimer = null;
        }
        
        let timeLeft = 5 * 60; // 5 minutos
        
        // Mostrar tiempo inicial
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

        return currentSecurityTimer;
    }

    // Función para configurar los inputs del código de seguridad
    function setupSecurityInputs() {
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

        // Configurar reenvío de código
        const resendButton = document.getElementById('resendSecurityCode');
        if (resendButton) {
            resendButton.addEventListener('click', function(e) {
                e.preventDefault();
                showSecurityNotification();
                startSecurityTimer(); // Reiniciar el timer al reenviar el código
            });
        }

        // Mostrar notificación inicial y empezar timer
        showSecurityNotification();
        startSecurityTimer();
    }

    // Cerrar sesión
    if (logoutButton) {
        logoutButton.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            limpiarStorageConservandoGuia();
            sessionStorage.clear();
            window.location.replace('../index.html');
        });
    }
});
