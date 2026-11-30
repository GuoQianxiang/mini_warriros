param([int]$Port = 8000, [System.Net.IPAddress]$BindAddress = [System.Net.IPAddress]::Any)

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\')
$listener = [System.Net.Sockets.TcpListener]::new($BindAddress, $Port)
$mimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.webp' = 'image/webp'
    '.wav' = 'audio/wav'
}

try {
    $listener.Start()
    Write-Host "离线原型服务器已启动，端口 $Port。按 Ctrl+C 停止。"
    [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
        Where-Object { $_.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and -not [System.Net.IPAddress]::IsLoopback($_) } |
        ForEach-Object { Write-Host "手机浏览器地址: http://$($_.ToString()):$Port" }

    while ($true) {
        $client = $listener.AcceptTcpClient()
        $client.ReceiveTimeout = 3500
        $client.SendTimeout = 10000
        $stream = $client.GetStream()
        $reader = $null
        try {
            $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
            $requestLine = $reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
            $range = $null
            while ($true) {
                $headerLine = $reader.ReadLine()
                if ([string]::IsNullOrEmpty($headerLine)) { break }
                if ($headerLine -match '^Range:\s*bytes=(\d*)-(\d*)\s*$') {
                    $range = @($Matches[1], $Matches[2])
                }
            }

            $parts = $requestLine.Split(' ')
            if ($parts.Count -lt 2 -or $parts[0] -ne 'GET') {
                $status = '405 Method Not Allowed'
                $body = [System.Text.Encoding]::UTF8.GetBytes('Only GET is supported.')
                $contentType = 'text/plain; charset=utf-8'
            } else {
                $requested = [Uri]::UnescapeDataString(($parts[1] -split '\?', 2)[0]).TrimStart('/')
                if ([string]::IsNullOrWhiteSpace($requested)) { $requested = 'index.html' }
                $relative = $requested.Replace('/', [System.IO.Path]::DirectorySeparatorChar)
                $file = [System.IO.Path]::GetFullPath((Join-Path $root $relative))
                $prefix = $root + [System.IO.Path]::DirectorySeparatorChar
                if (-not $file.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase)) {
                    $file = ''
                } elseif (Test-Path -LiteralPath $file -PathType Container) {
                    $file = Join-Path $file 'index.html'
                }

                if ($file -and (Test-Path -LiteralPath $file -PathType Leaf)) {
                    $status = '200 OK'
                    $body = [System.IO.File]::ReadAllBytes($file)
                    $extension = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
                    $contentType = if ($mimeTypes.ContainsKey($extension)) { $mimeTypes[$extension] } else { 'application/octet-stream' }
                } else {
                    $status = '404 Not Found'
                    $body = [System.Text.Encoding]::UTF8.GetBytes('Not found')
                    $contentType = 'text/plain; charset=utf-8'
                }
            }

            $start = 0
            $length = $body.Length
            $extra = ''
            if ($status -eq '200 OK' -and $contentType -eq 'audio/wav') {
                $extra = "Accept-Ranges: bytes`r`n"
                if ($range -and ($range[0] -or $range[1])) {
                    [long]$first = 0
                    [long]$last = $length - 1
                    if ($range[0]) {
                        $valid = [long]::TryParse($range[0], [ref]$first)
                        if ($range[1]) { $valid = [long]::TryParse($range[1], [ref]$last) -and $valid }
                    } else {
                        [long]$tail = 0
                        $valid = [long]::TryParse($range[1], [ref]$tail)
                        $first = [Math]::Max(0L, $length - $tail)
                    }
                    $last = [Math]::Min([long]($length - 1), $last)
                    if ($valid -and $first -le $last -and $first -lt $length) {
                        $start = [int]$first
                        $extra += "Content-Range: bytes $first-$last/$length`r`n"
                        $length = [int]($last - $first + 1)
                        $status = '206 Partial Content'
                    } else {
                        $status = '416 Range Not Satisfiable'
                        $extra += "Content-Range: bytes */$length`r`n"
                        $length = 0
                    }
                }
            }
            $header = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $length`r`n${extra}Connection: close`r`n`r`n"
            $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
            $stream.Write($headerBytes, 0, $headerBytes.Length)
            $stream.Write($body, $start, $length)
            $stream.Flush()
        } catch {
            Write-Host "请求处理失败: $($_.Exception.Message)"
        } finally {
            if ($reader) { $reader.Dispose() }
            $stream.Dispose()
            $client.Dispose()
        }
    }
} finally {
    $listener.Stop()
}
