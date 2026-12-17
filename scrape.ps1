$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$rows=Get-Content "$PWD\list.tsv" -Encoding UTF8 | %{ $p=$_ -split "`t"; [pscustomobject]@{T=$p[1];U=$p[2].Trim('"','\',' ')} }
[array]::Reverse($rows)
New-Item -ItemType Directory -Force "$PWD\lessons" | Out-Null
$n=0;$fail=@()
foreach($r in $rows){ $n++
 try{
  $h=(Invoke-WebRequest $r.U -UseBasicParsing -TimeoutSec 60).Content
  $i=$h.IndexOf('theme-post-content'); $e=$h.IndexOf('elementor-element-',$i+50)
  $s=$h.Substring($i,$e-$i)
  $s=$s -replace '<rt>.*?</rt>','' -replace '<span class="tr">.*?</span>','' -replace '</p>',"`n`n" -replace '<br\s*/?>',"`n" -replace '<[^>]+>',''
  $s=[Net.WebUtility]::HtmlDecode($s); $s=($s -replace '^[^\n]*\n','').Trim() -replace '\n{3,}',"`n`n"
  $a=[regex]::Match($h,'src="(https://traffic\.libsyn\.com/[^"]+\.mp3)').Groups[1].Value
  $name=($r.T -replace '[\\/:*?"<>|]','').Trim()
  $md="# $($r.T)`n`n"
  if($a){$md+="🎧 [Audio]($a)`n`n<audio controls src=`"$a`"></audio>`n`n"}else{$fail+="$n noaudio"}
  $md+="Source: $($r.U)`n`n---`n`n$s`n"
  [IO.File]::WriteAllText("$PWD\lessons\$n - $name.md",$md,(New-Object Text.UTF8Encoding $true))
 }catch{$fail+="$n $($r.U) $_"}
 Start-Sleep -Milliseconds 200
}
$fail | Set-Content "$PWD\fail.txt"
