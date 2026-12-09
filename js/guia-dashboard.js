/**
 * Guía de bienvenida de la pantalla principal (Posición consolidada).
 * Usa el componente GuiaBuho (js/guia-buho.js). Para cambiar la guía basta editar PASOS.
 * Todos los textos son fijos y ficticios; no se interpreta ningún dato del usuario como HTML.
 */
(function () {
    'use strict';

    if (!window.GuiaBuho) { return; }

    var PASOS = [
        {
            titulo: '¡Te damos la bienvenida!',
            texto: 'Soy el búho de LudoLab y te acompaño en un recorrido corto por esta pantalla. ' +
                'Avanza a tu ritmo y sal cuando quieras. Recuerda: esto es un simulador, ' +
                'los datos y el dinero no son reales.',
            posicion: 'centro'
        },
        {
            selector: '.sidebar-menu',
            titulo: 'Menú principal',
            texto: 'Aquí están las operaciones: transferencias, pago de servicios, pago de tarjetas, ' +
                'cuentas y servicios. Haz clic en una para entrar.',
            posicion: 'derecha'
        },
        {
            selector: '#accountsContainer',
            titulo: 'Tus cuentas',
            texto: 'Cada recuadro es una de tus cuentas, con su saldo. ' +
                'Haz clic en una para ver sus datos y sus últimos movimientos.',
            posicion: 'abajo'
        },
        {
            selector: '.account-info-panel',
            titulo: 'Información de la cuenta',
            texto: 'Aquí ves el tipo de cuenta, su número y cuánto dinero tienes disponible.',
            posicion: 'derecha'
        },
        {
            selector: '.transactions',
            titulo: 'Últimas transacciones',
            texto: 'Estos son tus movimientos más recientes. ' +
                'Con «Ver todas» abres el historial completo.',
            posicion: 'abajo'
        },
        {
            selector: '.user-profile',
            titulo: 'Tu perfil y la salida segura',
            texto: 'Aquí aparece tu nombre. Cuando termines, pulsa el botón de la flecha ' +
                'para cerrar tu sesión y mantener tu cuenta protegida.',
            posicion: 'abajo'
        },
        {
            selector: '#openConfig',
            titulo: 'Configuración',
            texto: 'Con este botón puedes cambiar el tema (claro u oscuro) y el idioma.',
            posicion: 'arriba'
        },
        {
            selector: '#guiaBuhoReabrir',
            titulo: '¿Quieres repasar?',
            texto: 'Cuando quieras volver a ver esta guía, pulsa este botón. ¡Éxitos en tu práctica!',
            posicion: 'arriba'
        }
    ];

    function nombreDeUsuario() {
        try {
            var usuario = JSON.parse(localStorage.getItem('currentUser'));
            return (usuario && usuario.name) ? String(usuario.name) : '';
        } catch (e) {
            return '';
        }
    }

    var guia = window.GuiaBuho.crear({
        id: 'dashboard',
        usuario: nombreDeUsuario(),
        buho: '../assets/guia/buho-ludolab.png',
        margenSuperior: 110,          // altura aproximada del encabezado fijo
        pasos: PASOS
    });

    window.guiaBuhoDashboard = guia;  // útil para pruebas: guiaBuhoDashboard.reiniciar()

    function arrancar() {
        // si la sesión no es válida, dashboard.js redirige al login: no se muestra nada
        var autenticado = false;
        try { autenticado = !!localStorage.getItem('isAuthenticated'); } catch (e) { autenticado = false; }
        if (!autenticado) { return; }
        window.setTimeout(function () { guia.iniciarSiPendiente(); }, 700);
    }

    if (document.readyState === 'complete') {
        arrancar();
    } else {
        window.addEventListener('load', arrancar);
    }
})();
