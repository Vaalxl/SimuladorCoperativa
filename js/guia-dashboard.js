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
            titulo: '¡Le damos la bienvenida!',
            texto: 'Soy el búho de LudoLab y le acompaño en un recorrido corto por esta pantalla. ' +
                'Avance a su ritmo y salga cuando desee. Recuerde: esto es un simulador, ' +
                'los datos y el dinero no son reales.',
            posicion: 'centro'
        },
        {
            selector: '.sidebar-menu',
            titulo: 'Menú principal',
            texto: 'Aquí están las operaciones: transferencias, pago de servicios, pago de tarjetas, ' +
                'cuentas y servicios. Pulse una para entrar.',
            posicion: 'derecha'
        },
        {
            selector: '#accountsContainer',
            titulo: 'Sus cuentas',
            texto: 'Cada recuadro es una de sus cuentas, con su saldo. ' +
                'Pulse una para ver sus datos y sus últimos movimientos.',
            posicion: 'abajo'
        },
        {
            selector: '.account-info-panel',
            titulo: 'Información de la cuenta',
            texto: 'Aquí puede ver el tipo de cuenta, su número y cuánto dinero tiene disponible.',
            posicion: 'derecha'
        },
        {
            selector: '.transactions',
            titulo: 'Últimas transacciones',
            texto: 'Estos son sus movimientos más recientes. ' +
                'Con «Ver todas» abre el historial completo.',
            posicion: 'abajo'
        },
        {
            selector: '.user-profile',
            titulo: 'Su perfil y la salida segura',
            texto: 'Aquí aparece su nombre. Cuando termine, pulse el botón de la flecha ' +
                'para cerrar su sesión y mantener su cuenta protegida.',
            posicion: 'abajo'
        },
        {
            selector: '#openConfig',
            titulo: 'Configuración',
            texto: 'Con este botón puede cambiar el tema (claro u oscuro) y el idioma.',
            posicion: 'arriba'
        },
        {
            selector: '#guiaBuhoReabrir',
            titulo: '¿Desea repasar?',
            texto: 'Cuando desee volver a ver esta guía, pulse este botón. ¡Éxitos en su práctica!',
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
        ludo: '../assets/ludo/',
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
