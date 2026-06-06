# ============================================================
#  stop-stack.ps1 — Derruba a stack da loja
#  Para os processos das portas 8000 (API IA), 3333 (backend)
#  e 5173 (frontend) e o container Docker "ollama".
#  O servico MySQL80 continua rodando (e um servico do Windows).
# ============================================================

function Stop-ByPort([string]$name, [int]$port) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if (-not $conns) {
        Write-Host "  $name (porta $port): nada rodando."
        return
    }
    $procIds = $conns | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($procId in $procIds) {
        $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
        if ($proc) {
            Write-Host "  $name (porta $port): parando $($proc.ProcessName) (PID $procId)..."
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
        }
    }
}

Write-Host ""
Write-Host "=== Derrubando a stack ===" -ForegroundColor Cyan
Stop-ByPort 'Frontend' 5173
Stop-ByPort 'Backend' 3333
Stop-ByPort 'API IA' 8000

Write-Host "  Ollama: parando container..."
docker stop ollama *> $null
if ($LASTEXITCODE -eq 0) { Write-Host "  Ollama: parado." } else { Write-Host "  Ollama: nao estava rodando (ou Docker desligado)." }

Write-Host ""
Write-Host "Stack derrubada. (MySQL80 segue rodando como servico do Windows.)" -ForegroundColor Green
