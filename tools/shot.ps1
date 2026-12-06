# Screenshots of a busy demo scene: tools/out/land.png (desktop) and tools/out/port.png (phone, upright).
# Usage: powershell -File tools/shot.ps1 [day]     (day 1-7 selects the ?demo=<day> scene, default 4)
param([int]$day=4)
$root=Split-Path $PSScriptRoot -Parent
$out=Join-Path $PSScriptRoot "out"; New-Item -ItemType Directory -Force $out | Out-Null
$exe=@("C:\Program Files\Google\Chrome\Application\chrome.exe","C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe","C:\Program Files\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$url="file:///"+$root.Replace('\','/')+"/index.html?demo=$day"
foreach($c in @(@("land","1100,760"),@("port","500,900"))){
  Start-Process -FilePath $exe -ArgumentList "--headless=new","--disable-gpu","--hide-scrollbars","--allow-file-access-from-files","--user-data-dir=`"$env:TEMP\waschtag-shot`"","--window-size=$($c[1])","--virtual-time-budget=4000","--screenshot=`"$out\$($c[0]).png`"","`"$url`"" -Wait
}
Get-ChildItem "$out\*.png" | Select-Object Name,Length
