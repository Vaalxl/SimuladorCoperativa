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
    // Obtener la ruta actual
    const currentPath = window.location.pathname;
    const currentPage = currentPath.split('/').pop();
    const isTwoFactorPage = currentPage === 'twofactor.html';
    
    // Verificar si es una página pública (two-factor o si está marcada como pública)
    const isPublicPage = isTwoFactorPage || window.isPublicPage;
    
    // Si no es una página pública, verificar autenticación
    if (!isPublicPage && !localStorage.getItem('isAuthenticated')) {
        window.location.replace('../index.html');
        return;
    }

    // Si estamos en la página de two-factor, verificar pendingAuth
    if (isTwoFactorPage && !localStorage.getItem('pendingAuth')) {
        window.location.replace('../index.html');
        return;
    }

    // Obtener datos del usuario
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    // En páginas públicas no requerimos los datos del usuario aún
    if (!isPublicPage && !currentUser) {
        console.error('No se encontraron datos del usuario');
        localStorage.clear();
        window.location.replace('../index.html');
        return;
    }

    // Actualizar el perfil de usuario en todas las páginas
    const usernameElement = document.getElementById('username');
    const userInitialsElement = document.getElementById('userInitials');
    
    if (usernameElement && userInitialsElement) {
        // En two-factor, usar datos temporales
        const fullName = isTwoFactorPage ? 
            localStorage.getItem('username') || 'Usuario' : 
            currentUser.name;
            
        usernameElement.textContent = fullName;
        
        // Obtener las iniciales del nombre completo
        const parts = fullName.trim().split(/\s+/); // divide por espacios múltiples también
        let initials = '';

        if (parts.length > 0) {
            initials += parts[0].charAt(0); // primera letra del primer nombre
        }

        if (parts.length > 1) {
            initials += parts[1].charAt(0); // primera letra del primer apellido
        }

        initials = initials.toUpperCase();
        userInitialsElement.textContent = initials;
    }

    // Obtener todos los enlaces del menú
    const menuLinks = document.querySelectorAll('.sidebar-menu a');

    // Remover la clase active de todos los enlaces
    menuLinks.forEach(link => {
        link.classList.remove('active');
        
        // Si el href del enlace coincide con la página actual, agregar la clase active
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // Configurar el botón de cerrar sesión
    const logoutButton = document.getElementById('logout');
    if (logoutButton) {
        logoutButton.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation(); // Detener la propagación del evento
            
            // Limpiar todos los datos de la sesión (conserva la preferencia de la guía)
            limpiarStorageConservandoGuia();
            
            // Redirigir al login
            window.location.replace('../index.html');
        });
    }

    // Configurar los eventos de las tarjetas de cuenta
    if (typeof setupAccountCards === 'function') {
        setupAccountCards();
    }

    // Actualizar información de conexión si los elementos existen
    function updateConnectionInfo() {
        const ultimaConexionElement = document.getElementById("ultimaConexion");
        const dispositivoElement = document.getElementById("dispositivo");

        // Solo proceder si los elementos existen
        if (ultimaConexionElement || dispositivoElement) {
            // Obtener fecha y hora actual
            const fecha = new Date();
            const opciones = { 
                day: "2-digit", 
                month: "short", 
                year: "numeric", 
                hour: "2-digit", 
                minute: "2-digit",
                hour12: true 
            };
            const fechaFormateada = fecha.toLocaleDateString("es-ES", opciones);

            // Detectar navegador
            let navegador = "Navegador desconocido";
            if (navigator.userAgent.includes("Chrome")) {
                navegador = "Google Chrome";
            } else if (navigator.userAgent.includes("Firefox")) {
                navegador = "Firefox";
            } else if (navigator.userAgent.includes("Safari")) {
                navegador = "Safari";
            } else if (navigator.userAgent.includes("Edge")) {
                navegador = "Microsoft Edge";
            }

            // Obtener sistema operativo
            const plataforma = navigator.platform;

            // Actualizar última conexión
            if (ultimaConexionElement) {
                ultimaConexionElement.textContent = "Última conexión: " + fechaFormateada;
            }

            // Actualizar información del dispositivo
            if (dispositivoElement) {
                dispositivoElement.textContent = "Dispositivo: " + navegador + " - " + plataforma + " - (Obteniendo IP...)";

                // Obtener IP pública
                fetch("https://api.ipify.org?format=json")
                    .then(res => res.json())
                    .then(data => {
                        dispositivoElement.textContent = "Dispositivo: " + navegador + " - " + plataforma + " - " + data.ip;
                    })
                    .catch(() => {
                        dispositivoElement.textContent = "Dispositivo: " + navegador + " - " + plataforma + " - (No se pudo obtener la IP)";
                    });
            }
        }
    }

    // Ejecutar actualización de información de conexión
    updateConnectionInfo();

    // Actualizar la información cada minuto
    setInterval(updateConnectionInfo, 60000);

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
