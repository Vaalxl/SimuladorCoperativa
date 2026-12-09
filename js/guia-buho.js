/**
 * GuiaBuho: guía de bienvenida paso a paso con el búho de LudoLab.
 *
 * JS vanilla (script clásico, sin dependencias ni CDN). Expone window.GuiaBuho.
 *
 * Uso básico:
 *   var guia = GuiaBuho.crear({
 *       id: 'dashboard',                       // identifica la guía (y su clave de localStorage)
 *       usuario: 'ana',                        // opcional: una guía vista por usuario
 *       buho: '../assets/guia/buho-ludolab.png',
 *       pasos: [
 *           { titulo: 'Hola', texto: 'Sin selector = paso centrado.' },
 *           { selector: '#menu', titulo: 'Menú', texto: '...', posicion: 'derecha' }
 *       ]
 *   });
 *   guia.iniciarSiPendiente();   // sale solo la primera vez
 *   guia.iniciar();              // la lanza siempre (botón "Ver la guía otra vez")
 *   guia.reiniciar();            // borra la clave: volverá a salir sola
 *
 * Seguridad: todo el contenido se construye con createElement/textContent.
 * Nunca se usa innerHTML ni se interpretan los textos como HTML.
 */
(function (global) {
    'use strict';

    var PREFIJO = 'guiaBuho:';
    var VERSION = 'v1';
    var MARGEN = 12;      // px mínimos entre el globo y el borde de la pantalla
    var SEPARACION = 16;  // px entre el elemento resaltado y el globo
    var RELLENO = 8;      // px de aire alrededor del elemento resaltado
    var ANCHO_MOVIL = 600;
    var contador = 0;

    var TEXTOS = {
        paso: 'Paso {n} de {total}',
        atras: 'Atrás',
        siguiente: 'Siguiente',
        terminar: 'Terminar',
        saltar: 'Saltar guía',
        confirmarTitulo: '¿Quieres salir de la guía?',
        confirmarTexto: 'Podrás verla otra vez cuando quieras con el botón «Ver la guía otra vez».',
        confirmarSalir: 'Sí, salir',
        confirmarSeguir: 'Seguir con la guía',
        reabrir: 'Ver la guía otra vez',
        anuncioFin: 'Guía terminada. Puedes verla otra vez con el botón «Ver la guía otra vez».',
        anuncioSalto: 'Guía cerrada. Puedes verla otra vez con el botón «Ver la guía otra vez».'
    };

    /* ---------- Almacenamiento tolerante a fallos ---------- */
    // Si localStorage no está disponible (modo privado, política del navegador),
    // se usa sessionStorage y, si tampoco, memoria: la guía sigue funcionando.
    var memoria = {};

    function leer(clave) {
        try { return global.localStorage.getItem(clave); } catch (e) { /* sin localStorage */ }
        try { return global.sessionStorage.getItem(clave); } catch (e2) { /* sin sessionStorage */ }
        return Object.prototype.hasOwnProperty.call(memoria, clave) ? memoria[clave] : null;
    }

    function escribir(clave, valor) {
        try { global.localStorage.setItem(clave, valor); return; } catch (e) { /* sin localStorage */ }
        try { global.sessionStorage.setItem(clave, valor); return; } catch (e2) { /* sin sessionStorage */ }
        memoria[clave] = valor;
    }

    function borrar(clave) {
        try { global.localStorage.removeItem(clave); } catch (e) { /* ignorar */ }
        try { global.sessionStorage.removeItem(clave); } catch (e2) { /* ignorar */ }
        delete memoria[clave];
    }

    /* ---------- Utilidades de DOM ---------- */
    function el(etiqueta, clase, texto) {
        var nodo = document.createElement(etiqueta);
        if (clase) { nodo.className = clase; }
        if (texto != null) { nodo.textContent = texto; }
        return nodo;
    }

    function buscar(selector) {
        if (!selector) { return null; }
        try { return document.querySelector(selector); } catch (e) { return null; }
    }

    // Visible = tiene caja y no está fuera de la pantalla en horizontal (menús móviles ocultos).
    function esVisible(nodo) {
        if (!nodo || !nodo.getClientRects().length) { return false; }
        var estilo = global.getComputedStyle(nodo);
        if (estilo.visibility === 'hidden' || estilo.display === 'none') { return false; }
        var r = nodo.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) { return false; }
        return !(r.right <= 0 || r.left >= document.documentElement.clientWidth);
    }

    function esFijo(nodo) {
        for (var actual = nodo; actual && actual !== document.body; actual = actual.parentElement) {
            var pos = global.getComputedStyle(actual).position;
            if (pos === 'fixed' || pos === 'sticky') { return true; }
        }
        return false;
    }

    function contenedorDeScroll(nodo) {
        for (var actual = nodo.parentElement; actual && actual !== document.body; actual = actual.parentElement) {
            var oy = global.getComputedStyle(actual).overflowY;
            if ((oy === 'auto' || oy === 'scroll') && actual.scrollHeight > actual.clientHeight) { return actual; }
        }
        return global;
    }

    function reducirMovimiento() {
        return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function limitar(valor, min, max) {
        return Math.max(min, Math.min(valor, Math.max(min, max)));
    }

    function plantilla(texto, datos) {
        return String(texto).replace(/\{(\w+)\}/g, function (m, k) {
            return datos[k] != null ? String(datos[k]) : m;
        });
    }

    function copiarTextos(extra) {
        var salida = {};
        Object.keys(TEXTOS).forEach(function (k) { salida[k] = TEXTOS[k]; });
        if (extra) { Object.keys(extra).forEach(function (k) { salida[k] = extra[k]; }); }
        return salida;
    }

    /* ---------- Componente ---------- */
    function crear(config) {
        config = config || {};
        var id = String(config.id || 'guia');
        var textos = copiarTextos(config.textos);
        var defPasos = Array.isArray(config.pasos) ? config.pasos : [];
        var margenSuperior = Number(config.margenSuperior) || 0;
        var idUnico = 'guia-buho-' + (++contador);
        var usuario = config.usuario ? String(config.usuario).trim().toLowerCase().slice(0, 60) : '';
        var clave = PREFIJO + VERSION + ':' + id + (usuario ? ':' + usuario : '');

        var activo = false;
        var confirmando = false;
        var lista = [];          // pasos disponibles: { def, nodo }
        var indice = 0;
        var focoPrevio = null;
        var inertados = [];
        var pendiente = 0;       // id de requestAnimationFrame

        var ui = null;           // referencias al DOM de la guía (solo mientras está activa)
        var anuncio = el('div', 'guia-buho__solo-lectores');
        anuncio.setAttribute('role', 'status');
        anuncio.setAttribute('aria-live', 'polite');
        anuncio.setAttribute('aria-atomic', 'true');
        document.documentElement.appendChild(anuncio);

        var botonReabrir = null;
        if (config.botonReabrir !== false) { botonReabrir = crearBotonReabrir(); }

        function crearBotonReabrir() {
            var boton = el('button', 'guia-buho-reabrir');
            boton.type = 'button';
            boton.id = idBotonReabrir();
            if (config.buho) {
                var img = el('img', 'guia-buho-reabrir__buho');
                img.src = config.buho;
                img.alt = '';
                img.setAttribute('aria-hidden', 'true');
                boton.appendChild(img);
            }
            boton.appendChild(el('span', 'guia-buho-reabrir__texto', textos.reabrir));
            boton.addEventListener('click', function () { api.iniciar(); });
            document.documentElement.appendChild(boton);
            return boton;
        }

        function idBotonReabrir() {
            return (config.botonReabrir && config.botonReabrir.id) || 'guiaBuhoReabrir';
        }

        /* --- estado guardado --- */
        function yaVista() {
            var valor = leer(clave);
            if (!valor) { return false; }
            try {
                var dato = JSON.parse(valor);
                return !!dato && (dato.estado === 'completada' || dato.estado === 'saltada');
            } catch (e) { return false; }
        }

        function guardar(estado) {
            escribir(clave, JSON.stringify({ estado: estado, fecha: new Date().toISOString() }));
        }

        /* --- pasos disponibles --- */
        function resolverPasos() {
            var salida = [];
            defPasos.forEach(function (def) {
                if (!def) { return; }
                if (!def.selector) { salida.push({ def: def, nodo: null }); return; }
                var nodo = buscar(def.selector);
                if (esVisible(nodo)) { salida.push({ def: def, nodo: nodo }); }
                // si falta el selector o está oculto, se salta ese paso sin romper la guía
            });
            return salida;
        }

        /* --- construcción del DOM --- */
        function construir() {
            var raiz = el('div', 'guia-buho');
            var capa = el('div', 'guia-buho__capa');
            capa.setAttribute('aria-hidden', 'true');
            var resalte = el('div', 'guia-buho__resalte');
            resalte.setAttribute('aria-hidden', 'true');

            var globo = el('div', 'guia-buho__globo');
            globo.setAttribute('role', 'dialog');
            globo.setAttribute('aria-modal', 'true');
            globo.setAttribute('aria-labelledby', idUnico + '-titulo');
            globo.setAttribute('aria-describedby', idUnico + '-texto');
            globo.tabIndex = -1;

            var cabecera = el('div', 'guia-buho__fila');
            if (config.buho) {
                var buho = el('img', 'guia-buho__buho');
                buho.src = config.buho;
                buho.alt = '';
                buho.setAttribute('aria-hidden', 'true');
                cabecera.appendChild(buho);
            }

            var cuerpo = el('div', 'guia-buho__cuerpo');
            var vivo = el('div', 'guia-buho__vivo');
            vivo.setAttribute('aria-live', 'polite');
            vivo.setAttribute('aria-atomic', 'true');
            var paso = el('p', 'guia-buho__paso');
            var titulo = el('h2', 'guia-buho__titulo');
            titulo.id = idUnico + '-titulo';
            var texto = el('p', 'guia-buho__texto');
            texto.id = idUnico + '-texto';
            vivo.appendChild(paso);
            vivo.appendChild(titulo);
            vivo.appendChild(texto);

            var confirmacion = el('div', 'guia-buho__confirmacion');
            confirmacion.hidden = true;
            confirmacion.appendChild(el('p', 'guia-buho__confirmar-titulo', textos.confirmarTitulo));
            confirmacion.appendChild(el('p', 'guia-buho__texto', textos.confirmarTexto));

            cuerpo.appendChild(vivo);
            cuerpo.appendChild(confirmacion);
            cabecera.appendChild(cuerpo);

            var acciones = el('div', 'guia-buho__acciones');
            var atras = boton('guia-buho__boton guia-buho__boton--secundario', textos.atras);
            var siguiente = boton('guia-buho__boton guia-buho__boton--primario', textos.siguiente);
            var saltar = boton('guia-buho__boton guia-buho__boton--texto', textos.saltar);
            acciones.appendChild(atras);
            acciones.appendChild(siguiente);
            acciones.appendChild(saltar);

            var accionesConfirmar = el('div', 'guia-buho__acciones');
            accionesConfirmar.hidden = true;
            var seguir = boton('guia-buho__boton guia-buho__boton--primario', textos.confirmarSeguir);
            var salir = boton('guia-buho__boton guia-buho__boton--secundario', textos.confirmarSalir);
            accionesConfirmar.appendChild(seguir);
            accionesConfirmar.appendChild(salir);

            globo.appendChild(cabecera);
            globo.appendChild(acciones);
            globo.appendChild(accionesConfirmar);
            raiz.appendChild(capa);
            raiz.appendChild(resalte);
            raiz.appendChild(globo);

            atras.addEventListener('click', function () { ir(indice - 1, -1); });
            siguiente.addEventListener('click', function () {
                if (indice >= lista.length - 1) { cerrar('completada'); } else { ir(indice + 1, 1); }
            });
            saltar.addEventListener('click', function () { cerrar('saltada'); });
            seguir.addEventListener('click', function () { confirmar(false); });
            salir.addEventListener('click', function () { cerrar('saltada'); });

            return {
                raiz: raiz, capa: capa, resalte: resalte, globo: globo, paso: paso, titulo: titulo,
                texto: texto, vivo: vivo, confirmacion: confirmacion, acciones: acciones,
                accionesConfirmar: accionesConfirmar, atras: atras, siguiente: siguiente,
                saltar: saltar, seguir: seguir, salir: salir
            };
        }

        function boton(clase, texto) {
            var b = el('button', clase, texto);
            b.type = 'button';
            return b;
        }

        /* --- navegación entre pasos --- */
        function ir(nuevo, direccion) {
            if (!activo) { return; }
            direccion = direccion || 1;
            nuevo = limitar(nuevo, 0, lista.length - 1);
            // re-validar el destino: si desapareció del DOM, se salta
            while (lista.length) {
                var candidato = lista[nuevo];
                if (!candidato.def.selector || esVisible(candidato.nodo = buscar(candidato.def.selector))) { break; }
                lista.splice(nuevo, 1);
                if (!lista.length) { break; }
                if (direccion < 0) { nuevo = Math.max(0, nuevo - 1); } else { nuevo = Math.min(nuevo, lista.length - 1); }
            }
            if (!lista.length) { cerrar(null); return; }
            indice = nuevo;
            confirmando = false;
            pintar();
        }

        function pintar() {
            var actual = lista[indice];
            var def = actual.def;
            var ultimo = indice === lista.length - 1;

            ui.confirmacion.hidden = true;
            ui.accionesConfirmar.hidden = true;
            ui.vivo.hidden = false;
            ui.acciones.hidden = false;
            ui.paso.textContent = plantilla(textos.paso, { n: indice + 1, total: lista.length });
            ui.titulo.textContent = def.titulo || '';
            ui.texto.textContent = def.texto || '';
            ui.atras.hidden = indice === 0;
            ui.siguiente.textContent = ultimo ? textos.terminar : textos.siguiente;
            ui.globo.scrollTop = 0;

            actual.fijo = !!actual.nodo && esFijo(actual.nodo);
            desplazarHasta(actual.nodo);
            posicionar();

            // si el botón enfocado se ocultó (p. ej. «Atrás» en el primer paso), devolver el foco
            if (!ui.globo.contains(document.activeElement) || document.activeElement.hidden) {
                ui.siguiente.focus();
            }
        }

        function confirmar(mostrar) {
            if (!activo) { return; }
            confirmando = mostrar;
            ui.vivo.hidden = mostrar;
            ui.acciones.hidden = mostrar;
            ui.confirmacion.hidden = !mostrar;
            ui.accionesConfirmar.hidden = !mostrar;
            posicionar();
            (mostrar ? ui.seguir : ui.siguiente).focus();
        }

        /* --- desplazamiento y posición --- */
        function desplazarHasta(nodo) {
            if (!nodo || esFijo(nodo)) { return; }
            var angosto = document.documentElement.clientWidth < ANCHO_MOVIL;
            var altoGlobo = angosto ? ui.globo.offsetHeight + MARGEN : MARGEN;
            var vh = global.innerHeight;
            var libreArriba = margenSuperior + MARGEN;
            var libreAbajo = vh - altoGlobo - MARGEN;
            var r = nodo.getBoundingClientRect();
            if (r.top >= libreArriba && r.bottom <= libreAbajo) { return; }
            var alto = libreAbajo - libreArriba;
            var deseado = r.height < alto ? libreArriba + (alto - r.height) / 2 : libreArriba;
            var delta = r.top - deseado;
            if (Math.abs(delta) < 2) { return; }
            var opciones = { top: delta, behavior: reducirMovimiento() ? 'auto' : 'smooth' };
            var contenedor = contenedorDeScroll(nodo);
            if (typeof contenedor.scrollBy === 'function') { contenedor.scrollBy(opciones); }
        }

        function posicionar() {
            if (!activo || !ui) { return; }
            var actual = lista[indice];
            var globo = ui.globo;
            var vw = document.documentElement.clientWidth;
            var vh = global.innerHeight;
            var angosto = vw < ANCHO_MOVIL;
            var pos = (actual.def.posicion || 'auto');

            var r = actual.nodo ? actual.nodo.getBoundingClientRect() : null;
            // En pantallas angostas el globo va pegado abajo; si el elemento es fijo y está
            // en la mitad inferior (botones flotantes), se pega arriba para no taparlo.
            var pegadoArriba = angosto && !!r && actual.fijo && (r.top + r.height / 2) > vh / 2;
            globo.classList.toggle('guia-buho__globo--base', angosto);
            globo.classList.toggle('guia-buho__globo--base-arriba', pegadoArriba);
            if (r) {
                ui.resalte.hidden = false;
                ui.capa.classList.remove('guia-buho__capa--oscura');
                ui.resalte.style.left = (r.left - RELLENO) + 'px';
                ui.resalte.style.top = (r.top - RELLENO) + 'px';
                ui.resalte.style.width = (r.width + RELLENO * 2) + 'px';
                ui.resalte.style.height = (r.height + RELLENO * 2) + 'px';
            } else {
                ui.resalte.hidden = true;
                ui.capa.classList.add('guia-buho__capa--oscura');
            }

            if (angosto) {
                globo.style.left = '';
                globo.style.top = '';
                return;
            }

            var w = globo.offsetWidth;
            var h = globo.offsetHeight;
            var x;
            var y;

            if (!r || pos === 'centro') {
                x = (vw - w) / 2;
                y = (vh - h) / 2;
            } else {
                var cajaX = r.left - RELLENO;
                var cajaY = r.top - RELLENO;
                var cajaW = r.width + RELLENO * 2;
                var cajaH = r.height + RELLENO * 2;
                var lados = {
                    abajo: { espacio: vh - (cajaY + cajaH) - SEPARACION - MARGEN - h },
                    arriba: { espacio: cajaY - SEPARACION - MARGEN - h },
                    derecha: { espacio: vw - (cajaX + cajaW) - SEPARACION - MARGEN - w },
                    izquierda: { espacio: cajaX - SEPARACION - MARGEN - w }
                };
                var orden;
                if (lados[pos]) {
                    orden = [pos].concat(['abajo', 'arriba', 'derecha', 'izquierda'].filter(function (l) { return l !== pos; }));
                } else {
                    orden = Object.keys(lados).sort(function (a, b) { return lados[b].espacio - lados[a].espacio; });
                }
                var elegido = null;
                for (var i = 0; i < orden.length; i++) {
                    if (lados[orden[i]].espacio >= 0) { elegido = orden[i]; break; }
                }
                if (elegido === 'abajo' || elegido === 'arriba') {
                    x = limitar(cajaX + cajaW / 2 - w / 2, MARGEN, vw - w - MARGEN);
                    y = elegido === 'abajo' ? cajaY + cajaH + SEPARACION : cajaY - SEPARACION - h;
                } else if (elegido === 'derecha' || elegido === 'izquierda') {
                    y = limitar(cajaY + cajaH / 2 - h / 2, MARGEN, vh - h - MARGEN);
                    x = elegido === 'derecha' ? cajaX + cajaW + SEPARACION : cajaX - SEPARACION - w;
                } else {
                    // no cabe a ningún lado: se acomoda abajo al centro, sobre la zona oscurecida
                    x = (vw - w) / 2;
                    y = vh - h - MARGEN;
                }
            }
            globo.style.left = Math.round(x) + 'px';
            globo.style.top = Math.round(y) + 'px';
        }

        function reposicionar() {
            if (pendiente) { return; }
            pendiente = global.requestAnimationFrame(function () {
                pendiente = 0;
                posicionar();
            });
        }

        /* --- teclado y foco --- */
        function enfocables() {
            var todos = ui.globo.querySelectorAll('button');
            return Array.prototype.filter.call(todos, function (b) {
                return !b.disabled && !b.hidden && !b.closest('[hidden]');
            });
        }

        function alTeclear(e) {
            if (!activo) { return; }
            if (e.key === 'Escape' || e.key === 'Esc') {
                e.preventDefault();
                e.stopPropagation();
                confirmar(!confirmando);
                return;
            }
            if (e.key === 'Tab') {
                var botones = enfocables();
                if (!botones.length) { e.preventDefault(); return; }
                var primero = botones[0];
                var ultimo = botones[botones.length - 1];
                var dentro = ui.globo.contains(document.activeElement);
                if (e.shiftKey && (!dentro || document.activeElement === primero)) {
                    e.preventDefault();
                    ultimo.focus();
                } else if (!e.shiftKey && (!dentro || document.activeElement === ultimo)) {
                    e.preventDefault();
                    primero.focus();
                }
                return;
            }
            if (!confirmando && !e.altKey && !e.ctrlKey && !e.metaKey) {
                if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    if (indice < lista.length - 1) { ir(indice + 1, 1); }
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    if (indice > 0) { ir(indice - 1, -1); }
                }
            }
        }

        function alEnfocar(e) {
            if (activo && ui && !ui.globo.contains(e.target)) {
                var botones = enfocables();
                if (botones.length) { botones[0].focus(); }
            }
        }

        // El resto de la página queda inerte (sin foco ni lectura) mientras la guía está abierta.
        // La guía se monta en <html>, fuera de <body>: el simulador aplica «body { zoom: 0.8 }»
        // y así el globo, el recorte y las medidas en rem no quedan reducidos al 80 %.
        function aislarFondo() {
            inertados = [];
            Array.prototype.forEach.call(document.documentElement.children, function (hijo) {
                if (hijo === ui.raiz || hijo === anuncio || hijo.inert) { return; }
                hijo.inert = true;
                inertados.push(hijo);
            });
        }

        function liberarFondo() {
            inertados.forEach(function (hijo) { hijo.inert = false; });
            inertados = [];
        }

        /* --- ciclo de vida --- */
        function cerrar(estado) {
            if (!activo) { return; }
            activo = false;
            confirmando = false;
            document.removeEventListener('keydown', alTeclear, true);
            document.removeEventListener('focusin', alEnfocar, true);
            global.removeEventListener('resize', reposicionar);
            global.removeEventListener('scroll', reposicionar, true);
            if (pendiente) { global.cancelAnimationFrame(pendiente); pendiente = 0; }
            liberarFondo();
            if (ui && ui.raiz.parentNode) { ui.raiz.parentNode.removeChild(ui.raiz); }
            ui = null;
            if (estado) {
                guardar(estado);
                anuncio.textContent = estado === 'completada' ? textos.anuncioFin : textos.anuncioSalto;
            }
            devolverFoco();
            if (typeof config.alCerrar === 'function') {
                try { config.alCerrar(estado); } catch (e) { /* un fallo del callback no rompe la guía */ }
            }
        }

        function devolverFoco() {
            var destino = focoPrevio;
            if (!destino || !document.contains(destino) || destino === document.body || !esVisible(destino)) {
                destino = botonReabrir || buscar(config.focoFinal);
            }
            focoPrevio = null;
            if (destino && typeof destino.focus === 'function') { destino.focus(); }
        }

        var api = {
            clave: clave,
            yaVista: yaVista,
            estaActiva: function () { return activo; },
            iniciar: function () {
                if (activo) { return false; }
                var disponibles = resolverPasos();
                if (!disponibles.length) { return false; }
                lista = disponibles;
                indice = 0;
                focoPrevio = document.activeElement;
                ui = construir();
                document.documentElement.appendChild(ui.raiz);
                activo = true;
                aislarFondo();
                document.addEventListener('keydown', alTeclear, true);
                document.addEventListener('focusin', alEnfocar, true);
                global.addEventListener('resize', reposicionar);
                global.addEventListener('scroll', reposicionar, true);
                anuncio.textContent = '';
                pintar();
                return true;
            },
            iniciarSiPendiente: function () {
                if (yaVista()) { return false; }
                return api.iniciar();
            },
            reiniciar: function () { borrar(clave); },
            cerrar: function () { cerrar(null); },
            destruir: function () {
                cerrar(null);
                if (botonReabrir && botonReabrir.parentNode) { botonReabrir.parentNode.removeChild(botonReabrir); }
                if (anuncio.parentNode) { anuncio.parentNode.removeChild(anuncio); }
            }
        };
        return api;
    }

    global.GuiaBuho = { crear: crear, prefijoClave: PREFIJO, version: VERSION };
})(window);
