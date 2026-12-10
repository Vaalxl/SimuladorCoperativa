/**
 * Velo con recorte (spotlight) para las guías (GuiaVelo). Reutilizable en cualquier pantalla.
 * Diseño: spec v9 de Rin (A22, A22+ y N9; valores finales aprobados por Daniel el 9 dic 2026). Los valores visuales viven
 * en css/guia-velo.css (variables --guia-velo-*); este archivo solo mide y coloca.
 *
 * Decisión de Daniel (9 dic, 8:01 a. m.), que reemplaza «el velo es solo visual» de la spec (§3.11):
 * el velo BLOQUEA los clics en todo menos el recorte. Una capa de captura de 4 franjas transparentes rodea
 * el hueco: un clic fuera no hace nada (sin cierre, sin error, sin mover el foco). Además, con aislar, lo
 * que queda fuera del recorte pasa a «inert» (sale del orden de tabulación y del árbol de accesibilidad);
 * la guía decide el orden de tabulación dentro de lo que sigue activo.
 *
 * API:
 *   var velo = GuiaVelo.crear({ margen, libres });
 *     margen: px (si no, --guia-velo-margen). libres: función que devuelve los nodos que siguen activos
 *     fuera del <body> (globo de la guía, botón de ayuda, región viva...).
 *   velo.mostrar(objetivo, { permitidos })  // objetivo: elemento o selector. permitidos: más nodos que reciben clic.
 *   velo.mover(objetivo, opciones)           // cambia de objetivo (el recorte se desliza 400 ms) y repite los 2 pulsos.
 *   velo.cubrir()                            // velo sin recorte (paso sin objetivo): todo bloqueado salvo la guía.
 *   velo.recolocar()                         // vuelve a medir.
 *   velo.ocultar()                           // fundido de salida (240 ms; 150 ms con movimiento reducido). Devuelve una promesa.
 *   velo.destruir()                          // quita todo al instante.
 *   velo.estaVisible(), velo.objetivo(), velo.rectRecorte() {x,y,w,h,rad} o null, velo.zonaActiva() nodos activos.
 *
 * Se recoloca solo en resize, scroll (con captura), zoom del navegador o del texto (visualViewport y
 * ResizeObserver). Sin innerHTML y sin animaciones infinitas (2 pulsos del halo y luego quieto).
 */
(function (global) {
    'use strict';

    var AURA = 7;          // px: aro de 3 px #023974 + 4 px #ffd23f (para separar del vecino)
    var MARGEN_MIN = 4;    // px: margen reducido en el lado que choca con otro control (paso 4)
    var FUNDIDO_SALIDA = 240;
    var FUNDIDO_REDUCIDO = 150;
    var VECINOS = 'input:not([type=hidden]), button, a[href], select, textarea, [onclick], .transfer-option';

    function reducido() {
        return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function resolver(objetivo) {
        if (!objetivo) { return null; }
        if (typeof objetivo === 'string') {
            try { return document.querySelector(objetivo); } catch (e) { return null; }
        }
        return objetivo.nodeType === 1 ? objetivo : null;
    }

    function etiquetaDe(n) {
        if (!n || !n.id) { return null; }
        var lab = null;
        try { lab = document.querySelector('label[for="' + n.id.replace(/"/g, '') + '"]'); } catch (e) { lab = null; }
        return lab && lab.getClientRects().length ? lab : null;
    }

    function crear(opciones) {
        opciones = opciones || {};
        var capa = null;          // div.guia-velo
        var recorte = null;       // div.guia-velo__recorte (velo + aro en su box-shadow; halo en ::after)
        var captura = null;       // div.guia-velo__captura (4 franjas que bloquean el clic)
        var franjas = {};
        var actual = null;        // elemento objetivo (null con cubrir())
        var permitidos = [];
        var cubierto = false;
        var pendiente = 0;
        var observador = null;
        var escuchando = false;
        var inertes = [];
        var temporizadorSalida = 0;
        var ultimo = null;

        function margen() {
            if (typeof opciones.margen === 'number' && isFinite(opciones.margen)) { return opciones.margen; }
            var v = parseFloat(global.getComputedStyle(document.documentElement).getPropertyValue('--guia-velo-margen'));
            return isFinite(v) ? v : 8;
        }

        /* Recorte = objetivo (+ su etiqueta visible) + margen por lado. Si otro control queda a menos de margen + aro
           por arriba o por abajo, ese lado baja hasta 4 px. Radio = radio del objetivo × zoom + margen (tope: medio alto).
           Referencia: rectRecorte() de la maqueta de Rin (guia-login.js). */
        function medir(n) {
            var b = n.getBoundingClientRect();
            var u = { l: b.left, t: b.top, r: b.right, b: b.bottom };
            var lab = etiquetaDe(n);
            if (lab) {
                var lb = lab.getBoundingClientRect();
                u.l = Math.min(u.l, lb.left); u.t = Math.min(u.t, lb.top);
                u.r = Math.max(u.r, lb.right); u.b = Math.max(u.b, lb.bottom);
            }
            var M = margen();
            var m = { t: M, b: M, l: M, r: M };
            var vecinos = document.querySelectorAll(VECINOS);
            Array.prototype.forEach.call(vecinos, function (v) {
                if (v === n || v.contains(n) || n.contains(v) || v === lab || (lab && lab.contains(v))) { return; }
                if (!v.getClientRects().length) { return; }
                var c = v.getBoundingClientRect();
                if (c.right <= u.l || c.left >= u.r) { return; }
                if (c.bottom <= u.t && u.t - c.bottom < M + AURA) { m.t = Math.max(MARGEN_MIN, Math.floor(u.t - c.bottom - AURA - 1)); }
                if (c.top >= u.b && c.top - u.b < M + AURA) { m.b = Math.max(MARGEN_MIN, Math.floor(c.top - u.b - AURA - 1)); }
            });
            var esc = n.offsetWidth ? b.width / n.offsetWidth : 1;   // zoom (body{zoom:.8} en el simulador)
            var radio = parseFloat(global.getComputedStyle(n).borderTopLeftRadius);
            var r = { x: u.l - m.l, y: u.t - m.t, w: u.r - u.l + m.l + m.r, h: u.b - u.t + m.t + m.b };
            if (!isFinite(radio)) {
                radio = parseFloat(global.getComputedStyle(document.documentElement).getPropertyValue('--guia-velo-radio')) - M;
                esc = 1;
            }
            r.rad = Math.max(0, Math.min(r.h / 2, Math.round((radio || 0) * esc) + M));
            return r;
        }

        // Hueco de clic = recorte ∪ permitidos (p. ej. el ojo y el enlace de la contraseña en la ayuda).
        function hueco(r) {
            var h = { l: r.x, t: r.y, r: r.x + r.w, b: r.y + r.h };
            permitidos.forEach(function (p) {
                if (!p.isConnected || !p.getClientRects().length) { return; }
                var c = p.getBoundingClientRect();
                h.l = Math.min(h.l, c.left); h.t = Math.min(h.t, c.top); h.r = Math.max(h.r, c.right); h.b = Math.max(h.b, c.bottom);
            });
            return { x: h.l, y: h.t, w: h.r - h.l, h: h.b - h.t };
        }

        function franja(k, x, y, w, h) {
            var s = franjas[k].style;
            s.left = x + 'px'; s.top = y + 'px';
            s.width = Math.max(0, w) + 'px'; s.height = Math.max(0, h) + 'px';
        }

        function recolocar() {
            if (!capa) { return; }
            var vw = document.documentElement.clientWidth || global.innerWidth;
            var vh = global.innerHeight;
            if (cubierto || !actual) {
                ultimo = null;
                recorte.style.transform = 'translate(' + Math.round(vw / 2) + 'px, ' + Math.round(vh / 2) + 'px)';
                recorte.style.width = '0px'; recorte.style.height = '0px';
                franja('t', 0, 0, global.innerWidth, vh); franja('b', 0, 0, 0, 0); franja('l', 0, 0, 0, 0); franja('r', 0, 0, 0, 0);
                return;
            }
            if (!actual.isConnected) { destruir(); return; }
            var r = medir(actual);
            ultimo = r;
            recorte.style.width = r.w + 'px';
            recorte.style.height = r.h + 'px';
            recorte.style.borderRadius = r.rad + 'px';
            recorte.style.setProperty('--guia-velo-radio-actual', r.rad + 'px');
            recorte.style.transform = 'translate(' + r.x + 'px, ' + r.y + 'px)';
            var h = hueco(r);
            var W = Math.max(global.innerWidth, vw);
            franja('t', 0, 0, W, h.y);
            franja('b', 0, h.y + h.h, W, vh - h.y - h.h);
            franja('l', 0, h.y, h.x, h.h);
            franja('r', h.x + h.w, h.y, W - h.x - h.w, h.h);
        }

        function programar() {
            if (pendiente) { return; }
            pendiente = global.requestAnimationFrame(function () { pendiente = 0; recolocar(); });
        }

        function escuchar(si) {
            if (si === escuchando) { return; }
            escuchando = si;
            var metodo = si ? 'addEventListener' : 'removeEventListener';
            global[metodo]('resize', programar);
            global[metodo]('scroll', programar, true);
            if (global.visualViewport) {
                global.visualViewport[metodo]('resize', programar);
                global.visualViewport[metodo]('scroll', programar);
            }
            if (!si && observador) { observador.disconnect(); observador = null; }
        }

        function observar() {
            if (typeof global.ResizeObserver !== 'function') { return; }
            if (observador) { observador.disconnect(); }
            observador = new global.ResizeObserver(programar);
            observador.observe(document.documentElement);
            if (actual) { observador.observe(actual); }
        }

        /* --- aislar: todo lo que no sea el objetivo (ni su etiqueta, ni lo que cae dentro del recorte, ni los
           permitidos) queda inert. Lo de fuera del <body> que la guía necesita (globo, botón de ayuda) sigue activo. --- */
        function liberar() {
            inertes.forEach(function (n) { n.inert = false; });
            inertes = [];
        }

        function activos() {
            var l = [];
            if (actual) { l.push(actual); var lab = etiquetaDe(actual); if (lab) { l.push(lab); } }
            permitidos.forEach(function (p) { l.push(p); });
            return l;
        }

        function aislar() {
            liberar();
            var libres = typeof opciones.libres === 'function' ? (opciones.libres() || []) : [];
            libres.push(capa);
            var zona = activos();
            var r = ultimo;
            function seQueda(n) {
                if (/^(SCRIPT|STYLE|LINK|META|TITLE|HEAD)$/.test(n.tagName)) { return true; }
                for (var i = 0; i < zona.length; i++) { if (n === zona[i] || n.contains(zona[i]) || zona[i].contains(n)) { return true; } }
                for (var j = 0; j < libres.length; j++) { if (libres[j] && (n === libres[j] || n.contains(libres[j]))) { return true; } }
                if (r && n.getClientRects().length) {
                    var b = n.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
                    if (b.width && cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) { return true; }   // dentro del recorte (el ojo)
                }
                return false;
            }
            function recorrer(padre) {
                Array.prototype.forEach.call(padre.children, function (hijo) {
                    if (seQueda(hijo)) {
                        var contiene = zona.some(function (z) { return hijo !== z && hijo.contains(z) && !z.contains(hijo); });
                        var esZona = zona.some(function (z) { return z === hijo || z.contains(hijo); });
                        if (contiene && !esZona) { recorrer(hijo); }
                        return;
                    }
                    if (!hijo.inert) { hijo.inert = true; inertes.push(hijo); }
                });
            }
            recorrer(document.documentElement);
        }

        function construir() {
            capa = document.createElement('div');
            capa.className = 'guia-velo';
            capa.setAttribute('aria-hidden', 'true');
            captura = document.createElement('div');
            captura.className = 'guia-velo__captura';
            ['t', 'b', 'l', 'r'].forEach(function (k) {
                var f = document.createElement('div');
                f.className = 'guia-velo__franja guia-velo__franja--' + k;
                franjas[k] = f;
                captura.appendChild(f);
            });
            // Un clic fuera no hace nada: ni cierra, ni da error, ni mueve el foco.
            ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick', 'contextmenu'].forEach(function (ev) {
                captura.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); }, { passive: false });
            });
            recorte = document.createElement('div');
            recorte.className = 'guia-velo__recorte';
            capa.appendChild(recorte);
            capa.appendChild(captura);
            document.documentElement.appendChild(capa);
        }

        function pulsar(primera) {
            recorte.classList.remove('guia-velo__recorte--pulsa');
            if (reducido()) { return; }
            void recorte.offsetWidth;
            recorte.style.setProperty('--guia-velo-pulso-retraso', (primera ? 320 : 400) + 'ms');
            recorte.classList.add('guia-velo__recorte--pulsa');
        }

        function poner(nodo, opc, cubrirTodo) {
            opc = opc || {};
            global.clearTimeout(temporizadorSalida); temporizadorSalida = 0;
            var nuevo = !capa;
            var eraCubierto = cubierto;
            if (nuevo) { construir(); }
            actual = nodo;
            cubierto = !!cubrirTodo;
            permitidos = (opc.permitidos || []).map(resolver).filter(Boolean);
            capa.classList.toggle('guia-velo--cubre', cubierto);
            var entra = nuevo || !capa.classList.contains('guia-velo--visible');
            if (entra || eraCubierto) { recorte.classList.add('guia-velo__recorte--sin-mover'); }
            escuchar(true);
            observar();
            recolocar();
            if (entra) {
                void capa.offsetWidth;
                capa.classList.add('guia-velo--visible');
                document.documentElement.classList.add('guia-velo-activo');
            }
            if (entra || eraCubierto) {
                void recorte.offsetWidth;
                global.requestAnimationFrame(function () { if (recorte) { recorte.classList.remove('guia-velo__recorte--sin-mover'); } });
            }
            if (!cubierto) { pulsar(entra); } else { recorte.classList.remove('guia-velo__recorte--pulsa'); }
            if (opciones.aislar !== false) { aislar(); }
            return true;
        }

        function mostrar(objetivo, opc) {
            var nodo = resolver(objetivo);
            if (!nodo) { return false; }
            return poner(nodo, opc, false);
        }

        function cubrir(opc) { return poner(null, opc, true); }

        function destruir() {
            escuchar(false);
            liberar();
            global.clearTimeout(temporizadorSalida); temporizadorSalida = 0;
            if (pendiente) { global.cancelAnimationFrame(pendiente); pendiente = 0; }
            if (capa && capa.parentNode) { capa.parentNode.removeChild(capa); }
            document.documentElement.classList.remove('guia-velo-activo', 'guia-velo-saliendo');
            capa = null; recorte = null; captura = null; franjas = {};
            actual = null; permitidos = []; cubierto = false; ultimo = null;
        }

        // Fundido de salida. Los clics y el foco se liberan al instante; el dibujo se va en 240 ms (150 ms reducido).
        function ocultar() {
            if (!capa) { return Promise.resolve(); }
            escuchar(false);
            liberar();
            if (captura && captura.parentNode) { captura.parentNode.removeChild(captura); }
            capa.classList.remove('guia-velo--visible');
            document.documentElement.classList.remove('guia-velo-activo');
            document.documentElement.classList.add('guia-velo-saliendo');   // el botón de ayuda sigue encima mientras se funde
            var saliente = capa;
            capa = null; recorte = null; captura = null; franjas = {};
            actual = null; permitidos = []; cubierto = false; ultimo = null;
            var ms = reducido() ? FUNDIDO_REDUCIDO : FUNDIDO_SALIDA;
            return new Promise(function (ok) {
                global.setTimeout(function () {
                    if (saliente.parentNode) { saliente.parentNode.removeChild(saliente); }
                    if (!document.querySelector('.guia-velo')) { document.documentElement.classList.remove('guia-velo-saliendo'); }
                    ok();
                }, ms);
            });
        }

        return {
            mostrar: mostrar,
            mover: mostrar,
            cubrir: cubrir,
            recolocar: function () { recolocar(); if (capa && opciones.aislar !== false) { aislar(); } },
            ocultar: ocultar,
            destruir: destruir,
            estaVisible: function () { return !!capa && !!capa.parentNode; },
            objetivo: function () { return actual; },
            cubre: function () { return !!capa && cubierto; },
            rectRecorte: function () { return capa && ultimo ? { x: ultimo.x, y: ultimo.y, w: ultimo.w, h: ultimo.h, rad: ultimo.rad } : null; },
            zonaActiva: activos
        };
    }

    global.GuiaVelo = { crear: crear, aura: AURA };
})(window);
