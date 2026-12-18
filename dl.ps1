$fail=@()
foreach($f in gci HSK -Recurse -Filter *.md){
 $t=gc $f.FullName -Raw -Encoding UTF8
 $m=[regex]::Match($t,'\[Audio\]\((https://[^)]+\.mp3)\)'); if(!$m.Success){continue}
 $url=$m.Groups[1].Value; $base=[IO.Path]::GetFileNameWithoutExtension($f.Name); $mp3="$($f.DirectoryName)\$base.mp3"
 if(!(Test-Path $mp3) -or (gi $mp3).Length -lt 10000){
  $ok=$false; foreach($try in 1..3){ try{ Invoke-WebRequest $url -OutFile $mp3 -UseBasicParsing -TimeoutSec 120; $ok=$true;break }catch{Start-Sleep 2} }
  if(!$ok){$fail+="$($f.FullName) $url";continue}
 }
 $enc=[uri]::EscapeDataString("$base.mp3")
 $new=$t -replace '\[Audio\]\(https://[^)]+\.mp3\)',"[Audio]($enc) · [online]($url)" -replace '<audio controls src="[^"]+">',"<audio controls src=`"$enc`">"
 if($new -ne $t){[IO.File]::WriteAllText($f.FullName,$new,(New-Object Text.UTF8Encoding $true))}
}
$fail|Set-Content "$PWD\fail_audio.txt"
