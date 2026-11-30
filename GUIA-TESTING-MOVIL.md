# ========================================
# GUÍA COMPLETA PARA TESTING MÓVIL
# ========================================

## 📱 CÓMO PROBAR TU PÁGINA EN EL TELÉFONO

### MÉTODO 1: Con Python (Recomendado)

**Paso 1: Iniciar el servidor**
```powershell
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process -Force
.\start-mobile-server.ps1
```

**Paso 2: En tu teléfono**
1. Conecta tu teléfono a la MISMA red WiFi que tu PC
2. Abre el navegador (Chrome, Safari, etc.)
3. Ve a una de estas URLs:

```
http://192.168.100.32:8000
http://192.168.100.32:8000/index.html
```

**URLs disponibles:**
- Login: http://192.168.100.32:8000/index.html
- Dashboard: http://192.168.100.32:8000/pages/dashboard.html
- Transferencias: http://192.168.100.32:8000/pages/transfers.html
- Cuentas: http://192.168.100.32:8000/pages/accounts.html

---

### MÉTODO 2: Sin scripts (Manual)

**Opción A - Python:**
```powershell
python -m http.server 8000 --bind 0.0.0.0
```

**Opción B - PHP (si lo tienes instalado):**
```powershell
php -S 0.0.0.0:8000
```

**Opción C - Node.js (si lo tienes instalado):**
```powershell
npx http-server -p 8000 -a 0.0.0.0
```

Luego accede desde tu teléfono a: http://192.168.100.32:8000

---

### ⚠️ SOLUCIÓN DE PROBLEMAS

**Problema: "No se puede acceder a la página"**
Soluciones:
1. Verifica que PC y teléfono estén en la misma WiFi
2. Desactiva temporalmente el Firewall de Windows:
   - Windows Security > Firewall > Desactivar para red privada
3. O permite el puerto en el firewall:
   ```powershell
   New-NetFirewallRule -DisplayName "Python Server" -Direction Inbound -LocalPort 8000 -Protocol TCP -Action Allow
   ```

**Problema: "IP incorrecta"**
1. Ejecuta en PowerShell:
   ```powershell
   ipconfig
   ```
2. Busca tu IP en "Adaptador de LAN inalámbrica" > "Dirección IPv4"
3. Usa esa IP en lugar de 192.168.100.32

**Problema: "Puerto ocupado"**
- Cambia el puerto en el script (ej: 8080, 3000, 5000)
- O detén otros servicios que usen el puerto 8000

---

### 🔍 VERIFICAR QUE FUNCIONA

**En tu PC:**
1. Abre: http://localhost:8000
2. Si funciona, el servidor está OK

**En tu teléfono:**
1. Verifica conexión WiFi (debe ser la misma red)
2. Abre navegador
3. Prueba la URL

---

### 🎯 TIPS PARA TESTING MÓVIL

1. **Chrome DevTools Remote Debugging:**
   - En PC: chrome://inspect
   - Conecta teléfono por USB
   - Habilita "Depuración USB" en teléfono

2. **Modo responsive del navegador:**
   - F12 > Toggle device toolbar (Ctrl+Shift+M)
   - Selecciona un dispositivo o personaliza: 481x768px

3. **Testing en múltiples dispositivos:**
   - El servidor acepta múltiples conexiones
   - Puedes probar en varios teléfonos a la vez

---

### 📊 RESOLUCIONES A PROBAR

- iPhone SE: 375 x 667px
- iPhone 12/13: 390 x 844px
- Pixel 5: 393 x 851px
- Galaxy S21: 360 x 800px
- **Tu target: 481 x 768px**

---

### 🛑 DETENER EL SERVIDOR

Presiona: **Ctrl + C** en la terminal

---

### ✅ CHECKLIST DE TESTING

En tu teléfono, verifica:
- [ ] Botón hamburguesa visible
- [ ] Menú se desliza correctamente
- [ ] Formularios son usables
- [ ] Botones tienen buen tamaño (touch-friendly)
- [ ] Texto es legible (no demasiado pequeño)
- [ ] Tablas tienen scroll horizontal
- [ ] Modales no se salen de la pantalla
- [ ] Login funciona correctamente
- [ ] Dashboard carga bien
- [ ] Transferencias funciona
- [ ] Orientación vertical y horizontal

---

## 🌐 TESTING EN OTROS DISPOSITIVOS

**Desktop:**
- http://localhost:8000

**Tablet (misma red WiFi):**
- http://192.168.100.32:8000

**Otro PC en la red:**
- http://192.168.100.32:8000

---

## 📝 NOTAS IMPORTANTES

1. El servidor debe estar corriendo mientras pruebas
2. No cierres la terminal de PowerShell
3. La IP puede cambiar si reinicias el router
4. Asegúrate de que el Firewall no bloquee el puerto
5. Para producción, usa un servidor web real (Apache, Nginx, etc.)

---

¿Necesitas ayuda? Revisa la sección de solución de problemas arriba.
