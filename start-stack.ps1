# ============================================================
#  start-stack.ps1 — Sobe a stack completa da loja
#
#  1. Ollama (modelo IA)  -> container Docker "ollama" :11434
#  2. MySQL80             -> servico Windows           :3306
#  3. API IA (CrewAI)     -> data-engeneering/venv     :8000
#  4. Backend (Express)   -> npm run dev               :3333
#  5. Frontend (Vite)     -> npm run dev               :5173
#
#  Uso:  .\start-stack.ps1
# ============================================================
$root = $PSScriptRoot

function Test-Port([int]$port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try { $client.Connect('localhost', $port); $client.Close(); return $true }
    catch { return $false }
    finally { $client.Dispose() }
}

function Wait-Port([string]$name, [int]$port, [int]$timeoutSec = 60) {
    Write-Host "    aguardando $name (porta $port)" -NoNewline
    for ($i = 0; $i -lt $timeoutSec; $i++) {
        if (Test-Port $port) { Write-Host "  [OK]" -ForegroundColor Green; return $true }
        Write-Host "." -NoNewline
        Start-Sleep -Seconds 1
    }
    Write-Host "  [TIMEOUT apos ${timeoutSec}s]" -ForegroundColor Red
    return $false
}

Write-Host ""
Write-Host "=== Subindo a stack da loja ===" -ForegroundColor Cyan
Write-Host ""

# ---------- 1. Ollama (Docker) ----------
Write-Host "[1/4] Modelo IA — Ollama (Docker)" -ForegroundColor Yellow
docker info *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "    Docker Desktop nao esta rodando. Abra o Docker Desktop e rode o script de novo." -ForegroundColor Red
    exit 1
}
$ollamaState = docker inspect ollama --format '{{.State.Status}}' 2>$null
if ($ollamaState -ne 'running') {
    Write-Host "    iniciando container 'ollama'..."
    docker start ollama | Out-Null
} else {
    Write-Host "    container 'ollama' ja esta rodando."
}
Wait-Port 'Ollama' 11434 30 | Out-Null

# ---------- 2. MySQL (servico Windows) ----------
Write-Host "[2/4] Banco de dados — MySQL80" -ForegroundColor Yellow
$mysql = Get-Service -Name MySQL80 -ErrorAction SilentlyContinue
if ($null -eq $mysql) {
    Write-Host "    servico MySQL80 nao encontrado!" -ForegroundColor Red
    exit 1
}
if ($mysql.Status -ne 'Running') {
    Write-Host "    iniciando servico MySQL80..."
    try { Start-Service MySQL80 -ErrorAction Stop }
    catch {
        Write-Host "    sem permissao para iniciar o servico. Rode este script como Administrador," -ForegroundColor Red
        Write-Host "    ou inicie o MySQL80 manualmente (services.msc)." -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "    MySQL80 ja esta rodando."
}
Wait-Port 'MySQL' 3306 30 | Out-Null

# ---------- 3. API IA (FastAPI + CrewAI) ----------
Write-Host "[3/4] Agente IA — FastAPI (data-engeneering)" -ForegroundColor Yellow
if (Test-Port 8000) {
    Write-Host "    porta 8000 ja em uso — API IA parece estar no ar."
} else {
    Start-Process powershell -ArgumentList @(
        '-NoExit',
        '-Command',
        "`$Host.UI.RawUI.WindowTitle = 'API IA :8000'; Set-Location '$root\data-engeneering'; & '.\venv\Scripts\python.exe' -m uvicorn api_ia:app --port 8000"
    )
    # primeiro boot importa crewai/duckdb — pode demorar
    Wait-Port 'API IA' 8000 120 | Out-Null
}

# ---------- 4. Backend + Frontend (npm workspaces) ----------
Write-Host "[4/4] CRM — Backend (:3333) + Frontend (:5173)" -ForegroundColor Yellow
if ((Test-Port 3333) -and (Test-Port 5173)) {
    Write-Host "    backend e frontend ja estao no ar."
} else {
    Start-Process powershell -ArgumentList @(
        '-NoExit',
        '-Command',
        "`$Host.UI.RawUI.WindowTitle = 'CRM back:3333 front:5173'; Set-Location '$root'; npm run dev"
    )
    Wait-Port 'Backend' 3333 60 | Out-Null
    Wait-Port 'Frontend' 5173 60 | Out-Null
}

# ---------- resumo ----------
Write-Host ""
Write-Host "=== Stack no ar! ===" -ForegroundColor Green
Write-Host ""
Write-Host "  Frontend (CRM):   http://localhost:5173"
Write-Host "  Backend (API):    http://localhost:3333/api/health"
Write-Host "  Agente IA:        http://localhost:8000/docs"
Write-Host "  Ollama:           http://localhost:11434"
Write-Host "  MySQL:            localhost:3306 (database 'loja')"
Write-Host ""
Write-Host "  Cada servico roda em sua propria janela do PowerShell — feche a janela para parar."
Write-Host "  Para derrubar tudo de uma vez: .\stop-stack.ps1"
Write-Host ""

Start-Process 'http://localhost:5173'
