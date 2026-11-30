# Script para iniciar servidor web para testing movil
# Compatible con Python 3

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  SERVIDOR WEB PARA TESTING MOVIL" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Verificar si Python esta instalado
$pythonCmd = $null
if (Get-Command python -ErrorAction SilentlyContinue) {
    $pythonCmd = "python"
} elseif (Get-Command python3 -ErrorAction SilentlyContinue) {
    $pythonCmd = "python3"
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    $pythonCmd = "py"
} else {
    Write-Host "ERROR: Python no esta instalado" -ForegroundColor Red
    Write-Host ""
    Write-Host "Por favor instala Python desde: https://www.python.org/downloads/" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Presiona Enter para salir"
    exit 1
}

# Obtener IP local
Write-Host "Detectando direccion IP..." -ForegroundColor Yellow
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*"} | Select-Object -First 1).IPAddress

if (-not $ip) {
    $ip = "localhost"
    Write-Host "No se detecto IP local, usando localhost" -ForegroundColor Yellow
} else {
    Write-Host "IP detectada: $ip" -ForegroundColor Green
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  COMO ACCEDER DESDE TU TELEFONO:" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Conecta tu telefono a la MISMA red WiFi que tu PC" -ForegroundColor White
Write-Host ""
Write-Host "2. Abre el navegador en tu telefono y ve a:" -ForegroundColor White
Write-Host ""
$url = "http://${ip}:8000"
Write-Host "   $url" -ForegroundColor Yellow -BackgroundColor Black
Write-Host ""
Write-Host "3. Para la pagina de login:" -ForegroundColor White
Write-Host ""
$loginUrl = "http://${ip}:8000/index.html"
Write-Host "   $loginUrl" -ForegroundColor Yellow -BackgroundColor Black
Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Iniciando servidor en el puerto 8000..." -ForegroundColor Green
Write-Host ""
Write-Host "Presiona Ctrl+C para detener el servidor" -ForegroundColor Yellow
Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Iniciar el servidor
& $pythonCmd -m http.server 8000 --bind 0.0.0.0
