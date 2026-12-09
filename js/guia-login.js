/**
 * Guía de Ludo en la pantalla de inicio de sesión (HU-G01), con el diseño y la animación finales de Rin.
 * Usa GuiaBuho (js/guia-buho.js) en modo no bloqueante y GuiaLudo (js/guia-ludo.js, el Ludo articulado):
 *   1. A los 0,6 s de cargar aparece el indicador fijo («¿Primera vez? Le ayudo»); Ludo saluda una vez.
 *      La ventana «¿Es nuevo en el simulador?» sale encima del indicador al pulsarlo (clic, Entrar o
 *      Espacio); un segundo clic o Esc la cierra y devuelve el foco. «Sí» muestra la intro del logo por
 *      piezas y luego la guía; «No» deja a Ludo en la esquina sin vuelo. La memoria «una vez por
 *      navegador» guarda la respuesta, no la apertura.
 *   2. Guía campo por campo, sin máscara, sin bloquear clics y sin atrapar el foco.
 *   3. Al terminar o saltar, Ludo hace el vuelo de 8 s y se posa abajo a la izquierda como asistente
 *      (botón que repite la guía sin intro).
 *   4. Tras 3 errores seguidos en un mismo campo, Ludo aparece junto a ese campo con ayuda.
 *
 * Privacidad: este archivo nunca lee el valor de «Usuario» ni de «Contraseña». Un «error» se detecta
 * por la clase .error que ya pone js/login.js cuando un campo requerido queda vacío. El contador
 * (sessionStorage) guarda solo números por id de campo.
 * Todos los textos y ejemplos son fijos y ficticios.
 */
(function () {
    'use strict';

    if (!window.GuiaBuho) { return; }

    // Textos de la spec de Rin (§6), trato de usted. Los textos originales del login no se tocan:
    // la guía solo los cita entre comillas.
    var PASOS = [
        {
            selector: '#username',
            titulo: 'Su usuario',
            texto: 'Aquí escribe su nombre de usuario. Sirve para que el simulador sepa quién es usted. ' +
                'Puede escribir aunque esta guía siga abierta.',
            ejemplo: 'Por ejemplo: rosa.ejemplo (es un dato ficticio).',
            posicion: 'derecha'
        },
        {
            selector: '#password',
            titulo: 'Su contraseña',
            texto: 'Aquí escribe su clave secreta. Se ve como puntos; pulse el ojo, a la derecha, para ver lo que escribió.',
            ejemplo: 'Por ejemplo: Clave-ejemplo-1 (es ficticia). Ludo nunca lee ni guarda su clave.',
            posicion: 'derecha'
        },
        {
            selector: '#loginForm .btn-primary',
            titulo: 'Botón Iniciar sesión',
            texto: 'Cuando termine de escribir, pulse este botón. Después le pedirá un código de 6 números; ' +
                'en el simulador sirve cualquiera.',
            posicion: 'derecha'
        },
        {
            selector: 'a[href="pages/passwrd-recovery.html"]',
            titulo: 'Si olvidó su contraseña',
            texto: 'Pulse este enlace y siga los pasos para recuperarla.',
            posicion: 'derecha'
        },
        {
            selector: '.transfer-type-selector',
            titulo: 'Activar o desbloquear usuario',
            texto: 'Si es su primera vez, use «Activar usuario». Si su usuario quedó bloqueado, ' +
                'use «Desbloquear usuario».',
            posicion: 'derecha'
        }
    ];

    // Ayuda tras varios errores seguidos en el mismo campo. Es ayuda, no un regaño, y no dice
    // si el usuario existe o no.
    var AYUDA = {
        username: {
            titulo: 'Le ayudo con el usuario',
            texto: 'Revise que no haya espacios al principio o al final, y que las mayúsculas y minúsculas estén bien. ' +
                'Luego inténtelo otra vez, con calma.'
        },
        password: {
            titulo: 'Le ayudo con la contraseña',
            texto: 'Pulse el ojo, a la derecha del campo, para ver lo que escribió. Si no la recuerda, ' +
                'use el enlace «¿Olvidaste tu contraseña?», justo debajo.'
        }
    };

    var UMBRAL_ERRORES = 3;   // el aviso salta al 3.er error seguido en el mismo campo (configurable)

    var guia = window.GuiaBuho.crear({
        id: 'login',                       // clave guiaBuho:v1:login (sin usuario: aún no se sabe quién entra)
        modo: 'no-bloqueante',
        buho: 'assets/guia/buho-ludolab.png',   // PNG de respaldo si no carga js/guia-ludo.js
        ludo: 'assets/ludo/',                   // 18 capas WebP del Ludo articulado (Rin)
        logoBase: 'assets/guia/',               // piezas del logo para la intro
        caja: '.login-box',                     // el panel se coloca junto a la tarjeta del login (como en la maqueta de Rin)
        relleno: 2,                             // el aro casi pegado al campo: no tapa «¿Olvidaste tu contraseña?» (spec C10)
        textos: { anuncioFin: 'Terminó la guía.', anuncioSalto: 'Salió de la guía.' },
        asistente: true,
        pasos: PASOS
    });

    var errores = window.GuiaBuho.contadorErrores({
        clave: 'guiaBuho:v1:errores:login',
        umbral: UMBRAL_ERRORES
    });

    function sinFocoEnCampo() {
        var activo = document.activeElement;
        return !activo || activo === document.body || activo === document.documentElement;
    }

    function alResponderAviso(respuesta) {
        if (respuesta === 'si') {
            guia.mostrarIntro().then(function () { guia.iniciar(); });
        } else if (respuesta === 'no') {
            guia.guardarEstado('declinada');
            guia.mostrarAsistente({ vuelo: false, enfocar: true, mensaje: true });   // «No»: sin vuelo (HU criterio 1, spec C1)
        }
        // Esc ('cerrado'): el indicador se queda visible y recupera el foco. No se guarda nada.
    }

    function preguntar() {
        guia.listo.then(function () {
            if (guia.yaVista()) {
                guia.mostrarAsistente({ vuelo: false });
                return;
            }
            guia.mostrarIndicador({
                alResponder: alResponderAviso
            });
        });
    }

    // Revisa los campos justo después de que js/login.js validó el envío.
    function revisarEnvio() {
        var ayudaPara = null;
        var todoBien = true;
        ['username', 'password'].forEach(function (idCampo) {
            var campo = document.getElementById(idCampo);
            if (!campo) { return; }
            if (campo.classList.contains('error')) {
                todoBien = false;
                var r = errores.registrar(idCampo);
                if (r.alcanzado && !ayudaPara) { ayudaPara = idCampo; }
            } else {
                errores.reiniciarCampo(idCampo);   // el campo pasó: se acaba su racha
            }
        });
        if (todoBien) { errores.reiniciar(); }
        if (ayudaPara) {
            guia.mostrarAyuda({
                selector: '#' + ayudaPara,
                titulo: AYUDA[ayudaPara].titulo,
                texto: AYUDA[ayudaPara].texto,
                posicion: 'derecha'
            });
        }
    }

    function enganchar() {
        var formulario = document.getElementById('loginForm');
        if (formulario) {
            // Se engancha en «load», después de que login.js (DOMContentLoaded) registró su validación:
            // este manejador corre cuando ya está puesta o quitada la clase .error. Debe ser síncrono:
            // con un login válido el simulador cambia de página enseguida.
            formulario.addEventListener('submit', revisarEnvio);
        }
        // El indicador entra a los 0,6 s de cargar la página (spec de Rin).
        window.setTimeout(preguntar, 600);
    }

    window.guiaBuhoLogin = { guia: guia, errores: errores };   // útil para pruebas y para reiniciar

    if (document.readyState === 'complete') {
        enganchar();
    } else {
        window.addEventListener('load', enganchar);
    }
})();
