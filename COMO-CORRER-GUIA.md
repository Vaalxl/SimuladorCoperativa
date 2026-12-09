# Cómo correr el simulador en localhost (con la guía del búho)

El simulador es un sitio estático (HTML + CSS + JS, sin build). Hay que servirlo
desde la **raíz del repo** (la carpeta que contiene `index.html`, `css/`, `js/`, `pages/` y `assets/`).
Se necesita Python 3. No se instala nada más.

## Windows (PowerShell)

```powershell
cd C:\ruta\al\repo-simulador
py -m http.server 8000
# si "py" no existe:  python -m http.server 8000
```

Abre en el navegador: <http://localhost:8000/index.html>

Para detenerlo: `Ctrl + C` en la ventana de PowerShell.
Si el puerto 8000 está ocupado, usa otro (`py -m http.server 8080`) y cambia la URL.

## Linux / macOS

```bash
cd /ruta/al/repo-simulador
python3 -m http.server 8000
```

Abre <http://localhost:8000/index.html>.

## Guía de la pantalla de inicio de sesión (HU-G01) · diseño y animación de Rin

Al abrir `http://localhost:8000/index.html` (a los 0,6 s) aparece abajo a la izquierda el indicador **«¿Primera vez? Le ayudo»** con Ludo, que saluda una sola vez con dos aleteos lentos y se queda quieto. No tapa ni mueve el login. La ventana **«¿Es nuevo en el simulador?»** no se abre sola: sale **encima del indicador** al pulsarlo (clic, Entrar o Espacio); el indicador sigue visible y abierto, y un segundo clic o Esc la cierra sin guardar nada y devuelve el foco al indicador. La memoria «una vez por navegador» guarda la *respuesta* (Sí / No / terminar / saltar), no la apertura; si se cierra con Esc, el indicador vuelve a salir en la próxima visita.

- **Sí, acompáñeme**: el indicador se oculta; una tarjeta junto a él muestra la intro del logo de LudoLab por piezas (1,4 s; el paso 1 empieza a los 2 s; botón **«Saltar intro»** o Esc) y sigue la guía de 5 pasos (Su usuario, Su contraseña, Iniciar sesión, Si olvidó su contraseña, Activar o desbloquear). No oscurece ni bloquea nada: se puede escribir mientras tanto. Flechas ←/→ mueven entre pasos con el foco en el globo.
- **No, ya lo conozco**: sin vuelo. Ludo aparece directo en la esquina inferior izquierda, con el foco y el globo «Aquí estaré por si tiene dudas.».
- Al **terminar o saltar** la guía, Ludo hace un vuelo de 8 s (alas, volteos, capa, patas recogidas y cabeza de perfil) y se posa en la esquina. **Esc o un clic sobre Ludo** lo posan al instante. El globo se oculta a los 10 s (no mientras el puntero esté sobre Ludo o el globo, ni con foco de teclado en Ludo). El botón **«Ver la guía»** repite la guía sin la intro.
- Con `prefers-reduced-motion`: sin vuelo ni aleteo; fundidos de 200 ms, logo estático y alas quietas.
- Si ya hay una respuesta guardada, al recargar Ludo aparece directo en la esquina (sin indicador ni globo).
- Si en el mismo campo se falla 3 veces seguidas (enviar con el campo vacío), Ludo aparece junto a ese campo con ayuda.

Para verlo desde cero, en la consola (F12):

```js
Object.keys(localStorage).filter(k => k.startsWith('guiaBuho:')).forEach(k => localStorage.removeItem(k)); // recuerda: aviso y guías vistas
sessionStorage.removeItem('guiaBuho:v1:errores:login');                                                 // contadores de errores
location.reload();
```

## Recorrido de prueba

1. En el login escribe cualquier usuario (por ejemplo `Ana Prueba`) y cualquier contraseña. Todo es ficticio.
2. En la verificación en dos pasos escribe cualquier código de 6 dígitos (por ejemplo `123456`).
3. Llegas a **Posición consolidada** (`pages/dashboard.html`): a los 0,7 s sale la guía del búho.
4. Al terminarla o saltarla ya no vuelve a salir sola. El botón **«Ver la guía otra vez»**
   (abajo a la derecha) la relanza.

## Reiniciar la guía (para que vuelva a salir sola)

La preferencia se guarda en `localStorage`:

- Pantalla principal: `guiaBuho:v1:dashboard:<16 hex>`. Los 16 hex son un resumen SHA-256 del usuario (en minúsculas y sin espacios en los extremos): el nombre no queda en claro.
- Inicio de sesión: `guiaBuho:v1:login` (por navegador, porque aún no se sabe quién entra).

Los valores son solo `{"estado": "completada|saltada|declinada", "fecha": "..."}`. En la consola del navegador (F12):

```js
Object.keys(localStorage).filter(k => k.startsWith('guiaBuho:')).forEach(k => localStorage.removeItem(k));
location.reload();
```

También sirve «Borrar datos del sitio» en la configuración del navegador.
Cerrar sesión **no** borra estas claves (a propósito) y el simulador borra el resto del `localStorage`. Solo se conservan las claves con la forma exacta `guiaBuho:v1:<id>[:<16 hex>]` y un valor `{estado, fecha}` válido; cualquier otra clave `guiaBuho:*` se descarta.
