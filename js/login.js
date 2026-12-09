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
    // Limpiar localStorage al iniciar
    limpiarStorageConservandoGuia();
    
    const loginForm = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const errorMessage = document.getElementById('errorMessage');
    const toggleButton = document.querySelector('.password-toggle');
    const toggleIcon = document.getElementById('password-toggle-icon');

    // Función para validar un campo
    function validateField(input) {
        const isEmpty = !input.value.trim();
        input.classList.toggle('error', isEmpty);
        return !isEmpty;
    }

    // Validar campos al perder el foco
    usernameInput.addEventListener('blur', function() {
        validateField(this);
    });

    passwordInput.addEventListener('blur', function() {
        validateField(this);
    });

    // Remover clase de error cuando el usuario empiece a escribir
    usernameInput.addEventListener('input', function() {
        this.classList.remove('error');
    });

    passwordInput.addEventListener('input', function() {
        this.classList.remove('error');
    });
    
    // Funcionalidad para mostrar/ocultar contraseña
    toggleButton.addEventListener('click', function() {
        const isPasswordVisible = passwordInput.type === 'text';
        passwordInput.type = isPasswordVisible ? 'password' : 'text';
        toggleIcon.src = isPasswordVisible ? 'assets/hide-pass.svg' : 'assets/show-pass.svg';
        toggleButton.setAttribute('aria-label', isPasswordVisible ? 'Mostrar contraseña' : 'Ocultar contraseña');
    });

    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const usernameValid = validateField(usernameInput);
        const passwordValid = validateField(passwordInput);

        if (!usernameValid || !passwordValid) {
            return;
        }

        // En modo simulador, guardamos el nombre de usuario y marcamos como pendiente de 2FA
        localStorage.setItem('pendingAuth', 'true');
        localStorage.setItem('username', usernameInput.value.trim());
        
        // Redireccionar a la página de verificación
        window.location.href = 'pages/twofactor.html';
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

        // Configurar opciones del panel
        const sections = document.querySelectorAll('.config-section .options');
        sections.forEach(optionsContainer => {
            const buttons = optionsContainer.querySelectorAll('.option');
            
            buttons.forEach(button => {
                button.addEventListener('click', () => {
                    // Deselecciona todas las opciones en este grupo
                    buttons.forEach(btn => btn.classList.remove('selected'));
                    // Selecciona la opción clickeada
                    button.classList.add('selected');
                });
            });
        });
    }
});
