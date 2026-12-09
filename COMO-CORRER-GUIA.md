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

## Recorrido de prueba

1. En el login escribe cualquier usuario (por ejemplo `Ana Prueba`) y cualquier contraseña. Todo es ficticio.
2. En la verificación en dos pasos escribe cualquier código de 6 dígitos (por ejemplo `123456`).
3. Llegas a **Posición consolidada** (`pages/dashboard.html`): a los 0,7 s sale la guía del búho.
4. Al terminarla o saltarla ya no vuelve a salir sola. El botón **«Ver la guía otra vez»**
   (abajo a la derecha) la relanza.

## Reiniciar la guía (para que vuelva a salir sola)

La preferencia se guarda en `localStorage` con la clave `guiaBuho:v1:dashboard:<usuario>`
(una por usuario, en minúsculas). En la consola del navegador (F12):

```js
Object.keys(localStorage).filter(k => k.startsWith('guiaBuho:')).forEach(k => localStorage.removeItem(k));
location.reload();
```

También sirve «Borrar datos del sitio» en la configuración del navegador.
Cerrar sesión **no** borra esta clave (a propósito); el simulador sí borra el resto del `localStorage`.
