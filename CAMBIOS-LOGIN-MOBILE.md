# Ajustes de Login y Two-Factor para Móviles

## 📱 Cambios Implementados

### PANTALLAS MÓVILES (≤768px)

**Login Container:**
- Ancho: 90% (máx 420px)
- Padding: 0 (solo en login-box)
- Margin: 15px auto

**Login Box:**
- Padding: 30px 20px
- Border radius: 15px

**Logo:**
- Tamaño: 140px (reducido de 250px)
- Márgenes reducidos: 15px

**Títulos:**
- Tamaño: 20px (reducido de ~32px)
- Margin bottom: 20px

**Inputs:**
- Padding: 12px 15px
- Font-size: 15px
- Margin bottom: 15px

**Labels:**
- Font-size: 14px
- Margin bottom: 6px

**Código de Verificación:**
- Ancho: 55px (reducido de 90px)
- Alto: 60px (reducido de 90px)
- Font-size: 28px (reducido de 40px)
- Gap: 8px

**Textos y Enlaces:**
- Font-size: 13px
- Line-height: 1.5

---

### PANTALLAS MUY PEQUEÑAS (≤480px)

**Login Container:**
- Ancho: 95% (máx 360px)
- Margin: 10px auto

**Login Box:**
- Padding: 25px 15px
- Border radius: 12px

**Logo:**
- Tamaño: 120px
- Márgenes: 10px

**Títulos:**
- Font-size: 18px
- Margin bottom: 15px

**Inputs:**
- Padding: 10px 12px
- Font-size: 14px
- Margin bottom: 12px

**Labels:**
- Font-size: 13px

**Botones:**
- Padding: 12px
- Font-size: 15px

**Código de Verificación:**
- Ancho: 48px
- Alto: 53px
- Font-size: 24px
- Gap: 6px

**Textos:**
- Font-size: 12-13px

---

## 🎯 Resultados Esperados

### Login (index.html)
```
┌─────────────────────┐
│      [LOGO 120px]   │
│                     │
│   Login Bancario    │
│      (18px)         │
│                     │
│ Usuario:            │
│ [______________]    │
│                     │
│ Contraseña:         │
│ [______________]    │
│                     │
│ [  Iniciar Sesión ] │
│                     │
│  ¿Olvidaste...?     │
└─────────────────────┘
```

### Two Factor (twofactor.html)
```
┌─────────────────────┐
│      [LOGO 120px]   │
│                     │
│  Verificación       │
│      (18px)         │
│                     │
│ Ingresa el código:  │
│                     │
│  [□] [□] [□] [□]    │
│  48px x 53px cada   │
│                     │
│ [   Verificar   ]   │
│                     │
│  Reenviar código    │
└─────────────────────┘
```

---

## ✅ Ventajas de estos cambios

1. **Más contenido visible** sin scroll
2. **Logo reducido** pero aún reconocible
3. **Inputs más grandes** (touch-friendly)
4. **Espaciado optimizado** sin desperdiciar espacio
5. **Texto legible** (mínimo 13px)
6. **Botones cómodos** para tocar
7. **Código de verificación** más compacto pero usable

---

## 🧪 Testing

Recarga la página en tu teléfono (Ctrl+R o F5 en el navegador móvil) y verifica:

- [ ] Logo no ocupa demasiado espacio
- [ ] Título legible pero compacto
- [ ] Inputs fáciles de tocar y escribir
- [ ] Botones tienen buen tamaño
- [ ] Todo cabe sin scroll vertical excesivo
- [ ] Código de verificación (6 dígitos) cabe en una fila
- [ ] Textos de ayuda son legibles

---

## 📐 Dimensiones Finales

### Para 481x768px:
- Container: ~456px de ancho (95%)
- Logo: 120px
- Títulos: 18px
- Inputs: 14px
- Código: 48x53px (6 boxes = ~318px total)

### Para 768px:
- Container: ~378px de ancho (90%)
- Logo: 140px
- Títulos: 20px
- Inputs: 15px
- Código: 55x60px

---

## 🔧 Si necesitas más ajustes

**Si aún se ve grande:**
- Reducir logo a 100px
- Reducir títulos a 16px
- Reducir padding del login-box a 20px 12px

**Si se ve muy apretado:**
- Aumentar max-width a 400px
- Aumentar padding a 28px 18px
- Aumentar font-sizes en 1-2px

---

Recarga la página en tu teléfono para ver los cambios! 📱✨
