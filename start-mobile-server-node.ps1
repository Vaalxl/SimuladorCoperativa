# Script para iniciar servidor web con Node.js para testing móvil

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  SERVIDOR WEB PARA TESTING MÓVIL (Node.js)" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Verificar si Node.js está instalado
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "❌ ERROR: Node.js no está instalado" -ForegroundColor Red
    Write-Host ""
    Write-Host "Opciones:" -ForegroundColor Yellow
    Write-Host "1. Instala Node.js desde: https://nodejs.org/" -ForegroundColor Yellow
    Write-Host "2. O usa el script 'start-mobile-server.ps1' con Python" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Presiona Enter para salir"
    exit 1
}

# Instalar http-server si no existe
Write-Host "🔍 Verificando http-server..." -ForegroundColor Yellow
$httpServer = npm list -g http-server 2>$null

if (-not $httpServer) {
    Write-Host "📦 Instalando http-server..." -ForegroundColor Yellow
    npm install -g http-server
}

# Obtener IP local
Write-Host "🔍 Detectando dirección IP..." -ForegroundColor Yellow
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*"} | Select-Object -First 1).IPAddress

if (-not $ip) {
    $ip = "localhost"
    Write-Host "⚠️  No se detectó IP local, usando localhost" -ForegroundColor Yellow
} else {
    Write-Host "✅ IP detectada: $ip" -ForegroundColor Green
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  CÓMO ACCEDER DESDE TU TELÉFONO:" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Conecta tu teléfono a la MISMA red WiFi que tu PC" -ForegroundColor White
Write-Host ""
Write-Host "2. Abre el navegador en tu teléfono y ve a:" -ForegroundColor White
Write-Host ""
Write-Host "   http://$ip`:8080" -ForegroundColor Yellow -BackgroundColor Black
Write-Host ""
Write-Host "3. Para la página de login:" -ForegroundColor White
Write-Host ""
Write-Host "   http://$ip`:8080/index.html" -ForegroundColor Yellow -BackgroundColor Black
Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "🚀 Iniciando servidor en el puerto 8080..." -ForegroundColor Green
Write-Host ""
Write-Host "⚠️  Presiona Ctrl+C para detener el servidor" -ForegroundColor Yellow
Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Iniciar el servidor
http-server -p 8080 -a 0.0.0.0
