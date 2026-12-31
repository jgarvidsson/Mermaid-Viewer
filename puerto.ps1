# Devuelve el primer puerto libre entre los indicados.
# Uso desde arrancar.bat:
#   for /f %%P in ('powershell -File puerto.ps1') do set "PORT=%%P"
#
# Se comprueban las dos pilas (IPv4 e IPv6): un servidor puede estar
# escuchando solo en ::1 o solo en 127.0.0.1, y Vite se reserva el
# puerto en localhost (ambas).

param(
    [int]$Min = 5173,
    [int]$Max = 5273
)

function Test-PuertoOcupado {
    param([int]$Puerto)

    foreach ($direccion in @('127.0.0.1', '::1')) {
        try {
            $cliente = [System.Net.Sockets.TcpClient]::new($direccion, $Puerto)
            $cliente.Close()
            return $true        # se pudo conectar -> ocupado
        } catch {
            # conexion rechazada -> sigue con la siguiente pila
        }
    }
    return $false
}

$libre = $Min..$Max | Where-Object { -not (Test-PuertoOcupado $_) } | Select-Object -First 1

if ($null -ne $libre) { Write-Output $libre }
