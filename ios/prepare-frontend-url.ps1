$wifi = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.InterfaceAlias -eq 'Wi-Fi' -and $_.IPAddress -notmatch '^169\.254\.' } |
    Select-Object -First 1 -ExpandProperty IPAddress

if (-not $wifi) {
    $wifi = Get-NetIPAddress -AddressFamily IPv4 |
        Where-Object { $_.IPAddress -match '^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)' -and $_.InterfaceAlias -notmatch 'WSL|vEthernet' } |
        Select-Object -First 1 -ExpandProperty IPAddress
}

if (-not $wifi) {
    throw 'No se ha encontrado una IP de red local para el frontend.'
}

$url = "http://${wifi}:5173"
Set-Content -Path (Join-Path $PSScriptRoot 'Sources\Noter\frontend-url.txt') -Value $url -NoNewline
Write-Host $url
