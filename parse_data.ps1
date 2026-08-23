$content = Get-Content "D:\ginmargin\adminfee.html" -Raw
$starMatch = [regex]::Match($content, '(?s)const STAR_DATA = \{.*?\};')
$mallMatch = [regex]::Match($content, '(?s)const MALL_DATA = \{.*?\};')

$starJson = $starMatch.Value -replace 'const STAR_DATA = ', '' -replace ';$', ''
$mallJson = $mallMatch.Value -replace 'const MALL_DATA = ', '' -replace ';$', ''

$starData = $starJson | ConvertFrom-Json
$mallData = $mallJson | ConvertFrom-Json

$result = @()
foreach ($cat in $starData.PSObject.Properties.Name) {
    $starItems = $starData.$cat
    $mallItems = $mallData.$cat
    foreach ($sItem in $starItems) {
        $mallItem = $mallItems | Where-Object { $_.sub -eq $sItem.sub -and $_.jenis -eq $sItem.jenis }
        $starAdmin = [double]($sItem.admin -replace '%' -replace ',' -replace '\*', '')
        $mallAdmin = if ($mallItem) { [double]($mallItem.admin -replace '%' -replace ',' -replace '\*', '') } else { 0 }
        $result += [PSCustomObject]@{
            sub = $sItem.sub
            jenis = $sItem.jenis
            star = $starAdmin
            mall = $mallAdmin
        }
    }
}

$jsOutput = "const FEE_DATA = ["
foreach ($r in $result) {
    $starFormatted = ($r.star / 100).ToString().Replace(',', '.')
    $mallFormatted = ($r.mall / 100).ToString().Replace(',', '.')
    $jsOutput += "`n  { sub: `"$($r.sub)`", jenis: `"$($r.jenis)`", star: $starFormatted, mall: $mallFormatted },"
}
$jsOutput += "`n];"
$jsOutput | Out-File -FilePath "D:\ginmargin\fee_data_output.js" -Encoding UTF8
Write-Host "Output written. Total entries: $($result.Count)"
