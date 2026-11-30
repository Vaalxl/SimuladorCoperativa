/**
 * Mobile Menu Handler
 * Maneja el menú hamburguesa y la navegación móvil
 */

document.addEventListener('DOMContentLoaded', function() {
    // Buscar o crear botón de menú móvil
    let mobileMenuBtn = document.getElementById('mobileMenuBtn');
    
    if (!mobileMenuBtn) {
        // Si no existe en el header, crearlo y agregarlo al header
        const header = document.querySelector('.header');
        if (header) {
            const menuBtn = document.createElement('button');
            menuBtn.id = 'mobileMenuBtn';
            menuBtn.className = 'mobile-menu-btn';
            menuBtn.innerHTML = '☰';
            menuBtn.style.display = 'none'; // Se muestra solo en móvil con CSS
            header.insertBefore(menuBtn, header.firstChild);
            mobileMenuBtn = menuBtn;
        } else {
            // Fallback: agregar al body si no hay header
            const menuBtn = document.createElement('button');
            menuBtn.id = 'mobileMenuBtn';
            menuBtn.className = 'mobile-menu-btn';
            menuBtn.innerHTML = '☰';
            menuBtn.style.display = 'none';
            document.body.insertBefore(menuBtn, document.body.firstChild);
            mobileMenuBtn = menuBtn;
        }
    }
    
    // Crear overlay si no existe
    if (!document.getElementById('mobileOverlay')) {
        const overlay = document.createElement('div');
        overlay.id = 'mobileOverlay';
        overlay.className = 'mobile-overlay';
        document.body.insertBefore(overlay, document.body.firstChild);
    }
    
    // Obtener elementos (mobileMenuBtn ya está definido arriba)
    const mobileOverlay = document.getElementById('mobileOverlay');
    const sidebar = document.querySelector('.sidebar');
    
    if (!sidebar) {
        console.warn('No se encontró sidebar en esta página');
        return;
    }
    
    // Función para abrir el menú
    function openMenu() {
        sidebar.classList.add('mobile-open');
        mobileOverlay.classList.add('active');
        document.body.style.overflow = 'hidden'; // Prevenir scroll del body
        mobileMenuBtn.innerHTML = '✕'; // Cambiar a X
    }
    
    // Función para cerrar el menú
    function closeMenu() {
        sidebar.classList.remove('mobile-open');
        mobileOverlay.classList.remove('active');
        document.body.style.overflow = ''; // Restaurar scroll
        mobileMenuBtn.innerHTML = '☰'; // Cambiar a hamburguesa
    }
    
    // Toggle del menú al hacer clic en el botón
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            if (sidebar.classList.contains('mobile-open')) {
                closeMenu();
            } else {
                openMenu();
            }
        });
    }
    
    // Cerrar menú al hacer clic en el overlay
    if (mobileOverlay) {
        mobileOverlay.addEventListener('click', closeMenu);
    }
    
    // Cerrar menú al hacer clic en un link del sidebar
    const sidebarLinks = sidebar.querySelectorAll('.sidebar-menu a');
    sidebarLinks.forEach(link => {
        link.addEventListener('click', function() {
            // Pequeño delay para que se vea la animación antes de cambiar de página
            setTimeout(closeMenu, 100);
        });
    });
    
    // Cerrar menú con la tecla Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && sidebar.classList.contains('mobile-open')) {
            closeMenu();
        }
    });
    
    // Cerrar menú al cambiar de orientación del dispositivo
    window.addEventListener('orientationchange', function() {
        closeMenu();
    });
    
    // Cerrar menú al redimensionar si se pasa a desktop
    let resizeTimer;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function() {
            if (window.innerWidth > 768 && sidebar.classList.contains('mobile-open')) {
                closeMenu();
            }
        }, 250);
    });
    
    console.log('✅ Mobile menu initialized');
});
