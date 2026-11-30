document.addEventListener('DOMContentLoaded', function() {
    // Verificar si viene del login
    if (!localStorage.getItem('pendingAuth')) {
        window.location.href = '../index.html';
        return;
    }

    const twoFactorForm = document.getElementById('twoFactorForm');
    const errorMessage = document.getElementById('errorMessage');
    const timerElement = document.getElementById('timer');
    const codeInputs = document.querySelectorAll('.code-input');
    const hiddenInput = document.getElementById('code');

    // Generar y mostrar código inicial
    const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
    document.getElementById('notificationCode').textContent = randomCode;
    
    // Configurar el timeout para ocultar la notificación inicial
    const initialNotification = document.querySelector('.email-notification');
    if (initialNotification) {
        setTimeout(() => {
            initialNotification.style.opacity = '0';
            initialNotification.style.transform = 'translateY(-100%)';
            
            // Remover la notificación después de que termine la animación
            setTimeout(() => {
                initialNotification.style.display = 'none';
            }, 500);
        }, 10000);
    }
    
    // Variable global para el timer
    let currentTimer = null;

    // Función para iniciar/resetear el timer
    function startTimer() {
        // Limpiar timer anterior si existe
        if (currentTimer) {
            clearInterval(currentTimer);
        }

        let timeLeft = 5 * 60; // 5 minutos
        
        // Mostrar tiempo inicial
        timerElement.innerHTML = `Tiempo restante: <strong>5:00</strong>`;
        
        currentTimer = setInterval(() => {
            timeLeft--;
            
            const minutes = Math.floor(timeLeft / 60);
            const seconds = timeLeft % 60;
            
            timerElement.innerHTML = `Tiempo restante: <strong>${minutes}:${seconds.toString().padStart(2, '0')}</strong>`;
            
            if (timeLeft <= 0) {
                clearInterval(currentTimer);
                sessionStorage.clear();
                window.location.href = '../index.html';
            }
        }, 1000);
    }

    // Iniciar el timer por primera vez
    startTimer();

    // Función para actualizar el input oculto con el código completo
    function updateHiddenInput() {
        const code = Array.from(codeInputs).map(input => input.value).join('');
        hiddenInput.value = code;
    }

    // Validación en tiempo real
    codeInputs.forEach(input => {
        input.addEventListener('input', function() {
            if (this.value.trim()) {
                this.classList.remove('error');
                // Verificar si todos los campos están llenos
                const allFilled = Array.from(codeInputs).every(input => input.value.trim());
                if (allFilled) {
                    document.getElementById('errorMessage').style.display = 'none';
                }
            }
        });
    });

    // Configurar los inputs del código
    codeInputs.forEach((input, index) => {
        // Solo permitir números
        input.addEventListener('input', function(e) {
            this.value = this.value.replace(/[^0-9]/g, '');
            
            if (this.value) {
                // Si se ingresó un número, mover al siguiente input
                if (index < codeInputs.length - 1) {
                    codeInputs[index + 1].focus();
                }
            }
            updateHiddenInput();
        });

        // Manejar la tecla de retroceso
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Backspace' && !this.value && index > 0) {
                // Si está vacío y se presiona backspace, mover al input anterior
                codeInputs[index - 1].focus();
                e.preventDefault();
            }
        });

        // Prevenir entrada de caracteres no numéricos
        input.addEventListener('keypress', function(e) {
            if (e.key < '0' || e.key > '9') {
                e.preventDefault();
            }
        });

        // Seleccionar todo el contenido al recibir el foco
        input.addEventListener('focus', function() {
            this.select();
        });
    });

    // Manejar el pegado de código
    codeInputs.forEach(input => {
        input.addEventListener('paste', function(e) {
            e.preventDefault();
            const pastedText = (e.clipboardData || window.clipboardData).getData('text');
            const numbers = pastedText.match(/[0-9]/g);
            
            if (numbers) {
                numbers.slice(0, codeInputs.length).forEach((num, i) => {
                    if (codeInputs[i]) {
                        codeInputs[i].value = num;
                        if (i < codeInputs.length - 1) {
                            codeInputs[i + 1].focus();
                        }
                    }
                });
                updateHiddenInput();
            }
        });
    });

    // Función para mostrar la notificación
    function showNotification() {
        const notification = document.querySelector('.email-notification');
        const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
        document.getElementById('notificationCode').textContent = randomCode;
        
        // Reiniciar el timer
        startTimer();
        
        // Reiniciar la animación eliminando y volviendo a agregar la notificación
        notification.remove();
        setTimeout(() => {
            document.body.appendChild(notification);
            notification.style.display = 'block';
            notification.style.opacity = '0';
            notification.style.transform = 'translateY(-100%)';
            
            // Forzar un reflow para asegurar que la animación se ejecute
            notification.offsetHeight;
            
            notification.style.transition = 'all 0.5s ease-out';
            notification.style.opacity = '1';
            notification.style.transform = 'translateY(0)';
            
            // Configurar el timeout para ocultar
            setTimeout(() => {
                notification.style.opacity = '0';
                notification.style.transform = 'translateY(-100%)';
                
                // Remover la notificación después de que termine la animación
                setTimeout(() => {
                    notification.style.display = 'none';
                    notification.style.transition = '';
                }, 500);
            }, 10000);
        }, 100);
    }

    // Manejar el reenvío de código
    document.getElementById('resendCode').addEventListener('click', function() {
        showNotification();
    });

    // Manejar la validación del formulario
    twoFactorForm.addEventListener('submit', function(e) {
        e.preventDefault();
        let isValid = true;

        // Validar cada campo
        codeInputs.forEach(input => {
            if (!input.value.trim()) {
                input.classList.add('error');
                isValid = false;
            } else {
                input.classList.remove('error');
            }
        });

        if (!isValid) {
            errorMessage.textContent = 'Por favor, complete el código de verificación';
            errorMessage.style.display = 'block';
            return;
        }

        errorMessage.style.display = 'none';
        const code = hiddenInput.value = Array.from(codeInputs).map(input => input.value).join('');

        if (code.length !== 6) {
            errorMessage.textContent = 'Por favor, ingrese los 6 dígitos del código';
            errorMessage.style.display = 'block';
            return;
        }

        // En modo simulador, cualquier código es válido
        clearInterval(timer);
        
        try {
            // Marcar como autenticado
            localStorage.removeItem('pendingAuth');
            localStorage.setItem('isAuthenticated', 'true');
            
            // Inicializar datos bancarios
            initializeUserData(localStorage.getItem('username'));
            
            // Redireccionar al dashboard
            window.location.href = 'dashboard.html';
        } catch (error) {
            console.error('Error en la autenticación:', error);
            errorMessage.textContent = 'Error al procesar la verificación. Intente nuevamente.';
        }
    });

    // Función para inicializar los datos del usuario
    function initializeUserData(username) {
        const currentDate = new Date();
        
        // Crear objeto de usuario con sus cuentas y transacciones
        const currentUser = {
            name: username,
            accounts: [
                {
                    id: '1',
                    number: '1234-5678-9012-3456',
                    name: 'Cuenta Corriente',
                    type: 'Cuenta Corriente',
                    balance: 15000.00
                },
                {
                    id: '2',
                    number: '9876-5432-1098-7654',
                    name: 'Cuenta de Ahorros',
                    type: 'Cuenta de Ahorros',
                    balance: 25000.00
                }
            ],
            transactions: [
                {
                    id: '001',
                    type: 'transfer',
                    amount: 2500.00,
                    date: '2025-08-15T10:30:00Z',
                    description: 'Depósito inicial',
                    sourceAccount: '9876-5432-1098-7654',
                    balance: 25000.00,
                    status: 'completed',
                    reference: '2312001'
                },
                {
                    id: 2,
                    type: 'deposit',
                    amount: 1000.00,
                    date: '2025-11-05T14:30:00Z',
                    description: 'Depósito de nómina',
                    sourceAccount: '1234-5678-9012-3456',
                    balance: 15000.00,
                    status: 'completed',
                    reference: '1312002'
                },
                {
                    id: 3,
                    type: 'transfer',
                    amount: -200.00,
                    date: '2024-01-03T10:15:00Z',
                    description: 'Transferencia a María González',
                    sourceAccount: '9876-5432-1098-7654',
                    targetAccount: '3333-4444-5555-6666',
                    balance: 24800.00,
                    status: 'completed',
                    reference: '3123003',
                    beneficiaryName: 'María González'
                },
                {
                    id: 4,
                    type: 'deposit',
                    amount: 500.00,
                    date: '2024-01-02T16:45:00Z',
                    description: 'Reembolso',
                    sourceAccount: '9876-5432-1098-7654',
                    balance: 25300.00,
                    status: 'completed',
                    reference: '1235004'
                }
            ]
        };

        // Guardar datos del usuario
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        // Inicializar beneficiarios
        const defaultBeneficiaries = [
            
            {
                id: 1,
                name: 'Juan Pérez',
                accountNumber: '2222-3333-4444-5555',
                type: 'internal',
                bank: 'Mi Banco',
                mail: 'juan.perez@mibanco.com',
                accountName: 'ahorros-familia',
                accountCategory: 'ahorros',
                identificationType: 'cedula',
                identificationNumber: '0102345678'
            },
            {
                id: 2,
                name: 'María González',
                accountNumber: '3333-4444-5555-6666',
                type: 'internal',
                bank: 'Mi Banco',
                mail: 'maria.gonzalez@mibanco.com',
                accountName: 'nomina',
                accountCategory: 'corriente',
                identificationType: 'RUC',
                identificationNumber: '1790012345001'
            },
            {
                id: 3,
                name: 'Carlos Rodríguez',
                accountNumber: '4444-5555-6666-7777',
                type: 'internal',
                bank: 'Mi Banco',
                mail: 'carlos.rodriguez@mibanco.com',
                accountName: 'inversiones',
                accountCategory: 'ahorros',
                identificationType: 'pasaporte',
                identificationNumber: 'PA1234567'
            },
            {
                id: 4,
                name: 'Miguel Fernandez',
                accountNumber: '4441-5551-6661-7771',
                type: 'external',
                bank: 'Banco Pichincha',
                mail: 'miguel.fernandez@pichincha.com',
                accountName: 'gastos-hogar',
                accountCategory: 'corriente',
                identificationType: 'cedula',
                identificationNumber: '0923456789'
            },
            {
                id: 5,
                name: 'Pedro Castillo',
                accountNumber: '4111 1111 1111 1111',
                type: 'card',
                bank: 'Produbanco',
                mail: 'pedro.castillo@gmail.com',
                accountName: 'tarjeta de credito',
                identificationType: 'pasaporte',
                identificationNumber: 'PA23456789'
            },
        ];
        localStorage.setItem('beneficiaries', JSON.stringify(defaultBeneficiaries));

        // Inicializar cuotas por defecto
        const defaultQuotas = {
            internal: {
                daily: 500.00,
                weekly: 3000.00,
                monthly: 10000.00
            },
            external: {
                daily: 250.00,
                weekly: 1500.00,
                monthly: 5000.00
            }
        };
        
        // Solo inicializar si no existen previamente
        if (!localStorage.getItem('userQuotas')) {
            localStorage.setItem('userQuotas', JSON.stringify(defaultQuotas));
        }

        // Inicializar servicios disponibles para pago
        const defaultServices = {
            'water': [
                { value: 'aguaquito', text: 'AGUA EPMAPS - QUITO' },
                { value: 'aguapedernales', text: 'AGUA EPMAPA PEDERNALES' },
                { value: 'aguamanta', text: 'AGUA EPAM - MANTA - CUPON' },
                { value: 'aguarocafuerte', text: 'ROCAFUERTE EPAPAR - AGUA' },
                { value: 'aguahuaquillas', text: 'AGUA HUAQUILLAS' },
                { value: 'aguaportoviejo', text: 'AGUA PORTOVIEJO - PORTOAGUAS' },
                { value: 'aguabuenafe', text: 'AGUA BUENA FE - EMAPSA BF' },
                { value: 'aguastaelena', text: 'AGUAPEN - STA.ELENA' },
                { value: 'aguasucua', text: 'SUCUA - AGUA' },
                { value: 'aguasantaisabel', text: 'SANTA ISABEL - AGUA' },
                { value: 'aguababahoyo', text: 'AGUA EMSABA E.P - BABAHOYO' },
                { value: 'aguaalausi', text: 'AGUA ALAUSI' },
                { value: 'aguaambato', text: 'AGUA EMAPA- AMBATO' },
                { value: 'aguaantonioante', text: 'AGUA EPAA - ANTONIO ANTE' },
                { value: 'aguaazogues', text: 'AGUA EMAPAL - AZOGUES' },
                { value: 'aguabanos', text: 'AGUA BAÑOS' },
                { value: 'aguacalvas', text: 'AGUA EP EMAPAC - CALVAS' },
                { value: 'aguacanar', text: 'AGUA CAÑAR' },
                { value: 'aguacayambe', text: 'AGUA EMAPAAC-EP - CAYAMBE' },
            ],
            'bomberos': [
                { value: 'bomberos-quito', text: 'BOMBEROS QUITO' },
                { value: 'bomberos-guayaquil', text: 'BOMBEROS GUAYAQUIL' },
                { value: 'bomberos-cuenca', text: 'BOMBEROS CUENCA' }
            ],
            'catalogo': [
                { value: 'catalogo-general', text: 'CATÁLOGO GENERAL DE SERVICIOS' },
                { value: 'catalogo-municipal', text: 'CATÁLOGO MUNICIPAL' }
            ],
            'consejo-judicatura': [
                { value: 'judicatura-pension-persona', text: 'CONSEJO JUDICATURA PENSION ALIMENTICIA - PERSONA' },
                { value: 'judicatura-pension-empresa', text: 'CONSEJO JUDICATURA PENSION ALIMENTICIA - EMPRESA' }
            ],
            'consejo-nacional-electoral': [
                { value: 'cne-cedulas', text: 'CNE - CÉDULAS DE IDENTIDAD' },
                { value: 'cne-pasaportes', text: 'CNE - PASAPORTES' }
            ],
            'entidades-financieras': [
                { value: 'banco-pichincha', text: 'BANCO PICHINCHA' },
                { value: 'banco-guayaquil', text: 'BANCO GUAYAQUIL' },
                { value: 'banco-pacifico', text: 'BANCO PACÍFICO' }
            ],
            'iess': [
                { value: 'iess-creditos', text: 'OBLIGACIONES PATRONALES IESS (DIVPREHI)-PAGO CREDITOS HIPOTECARIOS (Empleador)' },
                { value: 'iess-planillas', text: 'OBLIGACIONES PATRONALES IESS (PLANI)-PAGO DE PLANILLAS (Empleadores/Afiliados)' },
                { value: 'iess-voluntarios', text: 'OBLIGACIONES PATRONALES IESS (TODOS)' }
            ],
            'luz': [
                { value: 'cnel', text: 'CNEL' },
                { value: 'cnel-prepago', text: 'CNEL prepago' },
                { value: 'luz-galapagos', text: 'ELECGALAPAGOS S.A. - GALÁPAGOS' },
                { value: 'luz-ambato', text: 'EEASA - AMBATO' },
                { value: 'luz-azogues', text: 'AZOGUES C.A. - AZOGUES' },
                { value: 'luz-centroSur', text: 'CENTROSUR - CENTRO SUR' },
                { value: 'luz-cotopaxi', text: 'EEPC S.A. - COTOPAXI' },
                { value: 'luz-ibarra', text: 'EMELNORTE - IBARRA' },
                { value: 'luz-loja', text: 'EERSSA - LOJA' },
                { value: 'luz-quito', text: 'EEQ - QUITO' },
                { value: 'luz-riobamba', text: 'LUZ - RIOMBAMBA' }
            ],
            'municipio': [
                { value: 'municipio-quito', text: 'MUNICIPIO DE QUITO' },
                { value: 'municipio-guayaquil', text: 'MUNICIPIO DE GUAYAQUIL' },
                { value: 'municipio-cuenca', text: 'MUNICIPIO DE CUENCA' }
            ],
            'peaje': [
                { value: 'peaje-autopista', text: 'PEAJE AUTOPISTA GENERAL RUMIÑAHUI' },
                { value: 'peaje-ruta-del-sol', text: 'PEAJE RUTA DEL SOL' }
            ],
            'planes': [
                { value: 'plan-todo-incluido', text: 'PLAN TODO INCLUIDO' },
                { value: 'plan-familiar', text: 'PLAN FAMILIAR' }
            ],
            'recargas': [
                { value: 'cnt', text: 'RECARGAS CNT PAQUETE' },
                { value: 'claro', text: 'RECARGAS CLARO' },
                { value: 'directv', text: 'RECARGAS DIRECTV' },
                { value: 'cntrc', text: 'RECARGAS CNT - RC' },
                { value: 'movistarpq', text: 'RECARGAS MOVISTAR PAQUETE' },
                { value: 'goltv', text: 'RECARGAS GOLTV' },
                { value: 'cntdth', text: 'RECARGAS CNT - DTH' },
                { value: 'movistar', text: 'RECARGAS MOVISTAR' },
                { value: 'akimovil', text: 'RECARGAS AKIMOVIL' },
                { value: 'movistaryt', text: 'RECARGAS MOVISTAR PAQUETE YOUTUBE' },
                { value: 'clarotv', text: 'RECARGAS RECARGA CLARO - PAQUETE TV' },
                { value: 'akimovilpq', text: 'RECARGAS AKIMOVIL PAQUETE' },
                { value: 'tuenti', text: 'RECARGAS TUENTI' },
                { value: 'maxiplus', text: 'RECARGAS MAXIPLUS' },
                { value: 'maxipluspq', text: 'RECARGAS MAXIPLUS PAQUETE' }           
            ],
            'recaudaciones': [
                { value: 'recaudaciones-sri', text: 'RECAUDACIONES SRI' },
                { value: 'recaudaciones-municipales', text: 'RECAUDACIONES MUNICIPALES' }
            ],
            'registro-propiedad': [
                { value: 'registro-propiedad-otavalo', text: 'REGISTRO PROPIEDAD REG. PROP. OTAVALO' }
            ],
            'registro-mercantil': [
                { value: 'registro-mercantil-quito', text: 'REGISTRO MERCANTIL - QUITO' },
                { value: 'registro-mercantil-guayaquil', text: 'REGISTRO MERCANTIL - GUAYAQUIL' }
            ],
            'sri': [
                { value: 'sri-vehicular', text: 'SRI MATRICULACION - VEHICULAR' },
                { value: 'sri-ajuste', text: 'SRI MATRICULACION - AJUSTE' },
                { value: 'sri-transfdom', text: 'SRI MATRICULACION - TRANSFERENCIA DOMINIO' },
                { value: 'sri-rimpe', text: 'SRI CEP - RIMPE' }
            ],
            'telefono': [
                { value: 'cnt-fijo', text: 'CNT TELÉFONO FIJO' },
                { value: 'etapa-telefono', text: 'ETAPA TELÉFONO' }
            ],
            'tiendas': [
                { value: 'tienda-general', text: 'TIENDAS GENERALES' },
                { value: 'supermercados', text: 'SUPERMERCADOS' }
            ],
            'transito': [
                { value: 'transito-quito', text: 'TRÁNSITO QUITO - MULTAS' },
                { value: 'transito-guayaquil', text: 'TRÁNSITO GUAYAQUIL - MULTAS' },
                { value: 'transito-cuenca', text: 'TRÁNSITO CUENCA - MULTAS' }
            ],
            'varios': [
                { value: 'servicios-varios', text: 'SERVICIOS VARIOS' },
                { value: 'pagos-diversos', text: 'PAGOS DIVERSOS' }
            ]
        };

        if (!localStorage.getItem('serviceProviders')) {
            localStorage.setItem('serviceProviders', JSON.stringify(defaultServices));
        }

    }
});
