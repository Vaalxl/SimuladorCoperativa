document.addEventListener('DOMContentLoaded', function() {
    // Notificar a navigation.js que esta es una página pública
    window.isPublicPage = true;

    const recoveryForm = document.getElementById('recoveryForm');
    const identificationInput = document.getElementById('identification');
    const usernameInput = document.getElementById('username');

    // Verificar que los elementos existan
    if (!recoveryForm || !identificationInput || !usernameInput) {
        console.error('Elementos del formulario no encontrados');
        return;
    }

    // Función para validar un campo
    function validateField(input) {
        const isEmpty = !input.value.trim();
        input.classList.toggle('error', isEmpty);
        const errorSpan = input.nextElementSibling;
        if (errorSpan && errorSpan.classList.contains('field-error')) {
            errorSpan.classList.toggle('field-error-hidden', isEmpty);
        }
        return !isEmpty;
    }

    // Variable para el temporizador
    let timerInterval = null;

    // Función para iniciar el temporizador de seguridad
    function startSecurityTimer() {
        // Cancelar temporizador anterior si existe
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }

        let timeRemaining = 300; // 5 minutos en segundos
        const timerDisplay = document.getElementById('securityTimer');
        const codeInputs = document.querySelectorAll('#securityOverlay .code-input');
        const confirmSecurityBtn = document.getElementById('confirmSecurity');

        // El stepper se controla mediante style inline desde JavaScript */
        /* Cuando está oculto tiene style="display: none;" */
        /* Cuando está visible tiene style="display: flex;" */

        const updateTimer = () => {
            const minutes = Math.floor(timeRemaining / 60);
            const seconds = timeRemaining % 60;
            timerDisplay.innerHTML = `Tiempo restante: <strong>${minutes}:${seconds.toString().padStart(2, '0')}</strong>`;

            if (timeRemaining <= 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                timerDisplay.innerHTML = 'El código ha expirado. Solicita uno nuevo.';
                codeInputs.forEach(input => input.disabled = true);
                confirmSecurityBtn.disabled = true;
            } else {
                timeRemaining--;
            }
        };

        // Actualizar inmediatamente la primera vez
        updateTimer();

        timerInterval = setInterval(updateTimer, 1000);
    }

    // Validar campos al perder el foco
    identificationInput.addEventListener('blur', function() {
        validateField(this);
    });

    identificationInput.addEventListener('input', function() {
        this.classList.remove('error');
        const errorSpan = this.nextElementSibling;
        if (errorSpan && errorSpan.classList.contains('field-error')) {
            errorSpan.classList.add('field-error-hidden');
        }
    });

    usernameInput.addEventListener('blur', function() {
        validateField(this);
    });

    usernameInput.addEventListener('input', function() {
        this.classList.remove('error');
        const errorSpan = this.nextElementSibling;
        if (errorSpan && errorSpan.classList.contains('field-error')) {
            errorSpan.classList.add('field-error-hidden');
        }
    });

    recoveryForm.addEventListener('submit', function(e) {
        e.preventDefault();
        console.log('Formulario de recuperación enviado');
        
        const identificationValid = validateField(identificationInput);
        const usernameValid = validateField(usernameInput);

        console.log('Identificación válida:', identificationValid);
        console.log('Usuario válido:', usernameValid);

        if (!identificationValid || !usernameValid) {
            console.log('Validación fallida');
            return;
        }

        console.log('Validación exitosa, avanzando al paso 2');

        // Simulación del proceso de recuperación
        // Aquí puedes agregar la lógica real de validación con el backend
        const validationSuccessful = true; // Simular validación exitosa

        if (validationSuccessful) {
            // Actualizar el stepper
            const dots = document.querySelectorAll('.stepper .dot');
            console.log('Dots encontrados:', dots.length);
            dots[0].classList.remove('active');
            dots[1].classList.add('active');

            // Ocultar formulario de paso 1 y mostrar paso 2
            const loginBox = document.querySelector('.login-box');
            loginBox.classList.add('hidden');
            
            const securityOverlay = document.getElementById('securityOverlay');
            securityOverlay.classList.add('active');

            // Iniciar temporizador
            startSecurityTimer();

            console.log('Procesando recuperación para:', {
                identification: identificationInput.value,
                username: usernameInput.value
            });
        }
    });

    // --- Configuración botón flotante y panel lateral ---
    const openBtn = document.getElementById("openConfig");
    const closeBtn = document.getElementById("closeConfig");
    const panel = document.getElementById("configPanel");
    const overlay = document.getElementById("overlay");

    if (openBtn && closeBtn && panel) {
        // Abrir panel
        openBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            panel.classList.add("active");
            overlay.classList.add("active");
        });

        // Cerrar con botón
        closeBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            panel.classList.remove("active");
            overlay.classList.remove("active");
        });

        // Cerrar si se hace clic fuera del panel
        document.addEventListener("click", (event) => {
            if (
                panel.classList.contains("active") &&
                !panel.contains(event.target) &&
                !openBtn.contains(event.target)
            ) {
                panel.classList.remove("active");
                overlay.classList.remove("active");
            }
        });

        // Cerrar con tecla ESC
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && panel.classList.contains("active")) {
                panel.classList.remove("active");
                overlay.classList.remove("active");
            }
        });
    }

    // --- Manejo de la vista de seguridad ---
    const securityForm = document.getElementById('securityForm');
    const codeInputs = document.querySelectorAll('#securityOverlay .code-input');
    const verificationCodeInput = document.getElementById('verificationCode');
    const cancelSecurityBtn = document.getElementById('cancelSecurity');
    const confirmSecurityBtn = document.getElementById('confirmSecurity');
    const resendSecurityCodeBtn = document.getElementById('resendSecurityCode');

    // Manejo de inputs de código de seguridad
    codeInputs.forEach((input, index) => {
        input.addEventListener('input', (e) => {
            if (e.target.value.length === 1 && index < codeInputs.length - 1) {
                codeInputs[index + 1].focus();
            }
            // Actualizar el campo oculto con el código completo
            updateVerificationCode();
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && e.target.value.length === 0 && index > 0) {
                codeInputs[index - 1].focus();
            }
        });
    });

    function updateVerificationCode() {
        const code = Array.from(codeInputs).map(input => input.value).join('');
        verificationCodeInput.value = code;
    }

    // Cancelar seguridad (volver al paso 1)
    if (cancelSecurityBtn) {
        cancelSecurityBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const dots = document.querySelectorAll('.stepper .dot');
            dots[1].classList.remove('active');
            dots[0].classList.add('active');

            const loginBox = document.querySelector('.login-box');
            loginBox.classList.remove('hidden');
            
            const securityOverlay = document.getElementById('securityOverlay');
            securityOverlay.classList.remove('active');

            // Limpiar campos
            codeInputs.forEach(input => input.value = '');
        });
    }

    // Confirmar seguridad
    if (confirmSecurityBtn && securityForm) {
        securityForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const code = verificationCodeInput.value;

            if (code.length !== 6) {
                const errorMsg = document.getElementById('securityErrorMessage');
                errorMsg.textContent = 'Ingresa todos los dígitos del código';
                
                // Agregar clase error a todos los campos
                codeInputs.forEach(input => input.classList.add('error'));
                
                setTimeout(() => {
                    codeInputs.forEach(input => input.classList.remove('error'));
                    errorMsg.textContent = '';
                }, 2000);
                return;
            }

            // Validar código (aquí iría la lógica real)
            console.log('Código de seguridad ingresado:', code);
            
            // Avanzar al paso 3 (nueva contraseña)
            const dots = document.querySelectorAll('.stepper .dot');
            dots[1].classList.remove('active');
            dots[2].classList.add('active');

            // Ocultar seguridad y mostrar paso 3
            const securityOverlay = document.getElementById('securityOverlay');
            securityOverlay.classList.remove('active');
            
            const newPasswordOverlay = document.getElementById('newPasswordOverlay');
            newPasswordOverlay.classList.add('active');
        });
    }

    // Reenviar código
    if (resendSecurityCodeBtn) {
        resendSecurityCodeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            console.log('Reenviando código de seguridad...');
            // Limpiar campos
            codeInputs.forEach(input => {
                input.value = '';
                input.disabled = false;
            });
            codeInputs[0].focus();
            // Reiniciar temporizador
            startSecurityTimer();
            // Limpiar mensaje de error
            const errorMsg = document.getElementById('securityErrorMessage');
            errorMsg.textContent = '';
        });
    }

    // --- Manejo de la vista de nueva contraseña (Paso 3) ---
    const newPasswordForm = document.getElementById('newPasswordForm');
    const newPasswordInput = document.getElementById('newPassword');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const cancelPasswordBtn = document.getElementById('cancelPassword');
    const submitNewPasswordBtn = document.getElementById('submitNewPassword');

    function validatePasswordFields() {
        let isValid = true;

        // Validar primer campo
        if (!newPasswordInput.value.trim()) {
            newPasswordInput.classList.add('error');
            newPasswordInput.nextElementSibling.textContent = 'Este campo es requerido';
            newPasswordInput.nextElementSibling.classList.remove('field-error-hidden');
            isValid = false;
        } else {
            newPasswordInput.classList.remove('error');
            newPasswordInput.nextElementSibling.classList.add('field-error-hidden');
        }

        // Validar segundo campo y que coincidan
        if (!confirmPasswordInput.value.trim()) {
            confirmPasswordInput.classList.add('error');
            confirmPasswordInput.nextElementSibling.textContent = 'Este campo es requerido';
            confirmPasswordInput.nextElementSibling.classList.remove('field-error-hidden');
            isValid = false;
        } else if (newPasswordInput.value !== confirmPasswordInput.value) {
            confirmPasswordInput.classList.add('error');
            confirmPasswordInput.nextElementSibling.textContent = 'Las contraseñas no coinciden';
            confirmPasswordInput.nextElementSibling.classList.remove('field-error-hidden');
            isValid = false;
        } else {
            confirmPasswordInput.classList.remove('error');
            confirmPasswordInput.nextElementSibling.classList.add('field-error-hidden');
        }

        return isValid;
    }

    // Remover error cuando el usuario empieza a escribir
    [newPasswordInput, confirmPasswordInput].forEach(input => {
        input.addEventListener('input', function() {
            this.classList.remove('error');
            if (this.nextElementSibling) {
                this.nextElementSibling.classList.add('field-error-hidden');
            }
        });
    });

    // Confirmar nueva contraseña
    if (newPasswordForm) {
        newPasswordForm.addEventListener('submit', (e) => {
            e.preventDefault();

            if (!validatePasswordFields()) {
                return;
            }

            // Si las validaciones pasan, mostrar modal de éxito
            const successModal = document.getElementById('successModal');
            successModal.classList.add('active');

            console.log('Contraseña actualizada correctamente');

            // Redirigir al login después de 3 segundos
            setTimeout(() => {
                window.location.replace('../index.html');
            }, 3000);
        });
    }
});