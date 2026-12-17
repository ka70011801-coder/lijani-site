# جسر الماسح لتطبيق لجاني (ويندوز) - يربط الموقع بالماسح المعرّف على الكمبيوتر عبر WIA
# يعمل على هذا الجهاز فقط (127.0.0.1) ويقبل الطلبات من lijani.org فقط. أغلق النافذة لإيقافه.
param([int]$Port = 8765)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$allowed = @('https://lijani.org', 'https://www.lijani.org', 'http://localhost', 'http://127.0.0.1')

function Test-Origin([string]$o) {
    if (-not $o) { return $true }
    foreach ($a in $allowed) { if ($o -eq $a -or $o.StartsWith($a + ':')) { return $true } }
    return $false
}

function Get-Scanners {
    $dm = New-Object -ComObject WIA.DeviceManager
    $list = @()
    foreach ($d in $dm.DeviceInfos) {
        if ($d.Type -eq 1) {
            $list += [pscustomobject]@{ id = [string]$d.DeviceID; name = [string]$d.Properties.Item('Name').Value }
        }
    }
    return , $list
}

function Set-WiaProp($item, [int]$id, $value) {
    try { $item.Properties.Item($id).Value = $value } catch { }
}

function Invoke-Scan([string]$devId, [int]$dpi, [string]$mode) {
    $dm = New-Object -ComObject WIA.DeviceManager
    $info = $null
    foreach ($d in $dm.DeviceInfos) {
        if ($d.Type -ne 1) { continue }
        if ((-not $devId) -or ([string]$d.DeviceID -eq $devId)) { $info = $d; break }
    }
    if (-not $info) { throw 'لم يُعثر على ماسح' }
    $dev = $info.Connect()
    $item = $dev.Items.Item(1)
    $intent = 2; if ($mode -eq 'color') { $intent = 1 }
    Set-WiaProp $item 6146 $intent        # نمط اللون
    Set-WiaProp $item 6147 $dpi           # الدقة الأفقية
    Set-WiaProp $item 6148 $dpi           # الدقة الرأسية
    Set-WiaProp $item 6149 0              # بداية X
    Set-WiaProp $item 6150 0              # بداية Y
    Set-WiaProp $item 6151 ([int][math]::Round(8.27 * $dpi))    # عرض A4
    Set-WiaProp $item 6152 ([int][math]::Round(11.69 * $dpi))   # ارتفاع A4
    $img = $item.Transfer('{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}')   # JPEG
    $bytes = [byte[]]$img.FileData.BinaryData
    if ($bytes.Length -lt 4 -or $bytes[0] -ne 0xFF -or $bytes[1] -ne 0xD8) {
        $ms = New-Object System.IO.MemoryStream(, $bytes)
        $bmp = [System.Drawing.Image]::FromStream($ms)
        $out = New-Object System.IO.MemoryStream
        $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Jpeg)
        $bytes = $out.ToArray()
        $bmp.Dispose(); $ms.Dispose(); $out.Dispose()
    }
    return , $bytes
}

function Send-Json($res, $obj, [int]$code = 200) {
    $json = ($obj | ConvertTo-Json -Compress -Depth 5)
    $b = [System.Text.Encoding]::UTF8.GetBytes($json)
    $res.StatusCode = $code
    $res.ContentType = 'application/json; charset=utf-8'
    $res.OutputStream.Write($b, 0, $b.Length)
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()
Write-Host "جسر ماسح لجاني يعمل على المنفذ $Port. اتركه مفتوحًا أثناء المسح، وأغلقه لإيقافه." -ForegroundColor Green

while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request; $res = $ctx.Response
    try {
        $origin = $req.Headers['Origin']
        if (-not (Test-Origin $origin)) { Send-Json $res @{ ok = $false; error = 'origin' } 403; continue }
        if ($origin) {
            $res.Headers.Add('Access-Control-Allow-Origin', $origin)
            $res.Headers.Add('Vary', 'Origin')
            $res.Headers.Add('Access-Control-Allow-Private-Network', 'true')
            $res.Headers.Add('Access-Control-Allow-Methods', 'GET, OPTIONS')
            $res.Headers.Add('Access-Control-Allow-Headers', '*')
        }
        if ($req.HttpMethod -eq 'OPTIONS') { $res.StatusCode = 204; continue }
        $path = $req.Url.AbsolutePath
        if ($path -eq '/ping') {
            $devs = Get-Scanners
            Send-Json $res @{ ok = $true; version = 1; devices = @($devs) }
        }
        elseif ($path -eq '/scan') {
            $dpi = 200; [void][int]::TryParse($req.QueryString['dpi'], [ref]$dpi)
            if ($dpi -lt 100) { $dpi = 100 }; if ($dpi -gt 400) { $dpi = 400 }
            $mode = $req.QueryString['mode']
            $bytes = Invoke-Scan $req.QueryString['device'] $dpi $mode
            $res.StatusCode = 200
            $res.ContentType = 'image/jpeg'
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        else { Send-Json $res @{ ok = $false; error = 'not found' } 404 }
    }
    catch {
        try { Send-Json $res @{ ok = $false; error = [string]$_.Exception.Message } 500 } catch { }
    }
    finally {
        try { $res.OutputStream.Close() } catch { }
    }
}
