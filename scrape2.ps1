[Console]::OutputEncoding=[Text.Encoding]::UTF8
$cats=@{beginner=3;intermediate=4;master=122}
$fail=@()
foreach($k in $cats.Keys){
 $dir="$PWD\$k"; New-Item -ItemType Directory -Force $dir | Out-Null
 $posts=@(); $pg=1
 while($true){ try{$r=Invoke-RestMethod "https://mandarinbean.com/wp-json/wp/v2/posts?categories=$($cats[$k])&per_page=100&page=$pg&orderby=date&order=asc&_fields=link,title"}catch{break}; if(!$r){break}; $posts+=$r; $pg++ }
 $n=0
 foreach($p in $posts){ $n++
  $t=[Net.WebUtility]::HtmlDecode($p.title.rendered)
  try{
   $h=(Invoke-WebRequest $p.link -UseBasicParsing -TimeoutSec 60).Content
   $i=$h.IndexOf('theme-post-content'); $e=$h.IndexOf('elementor-element-',$i+50)
   $s=$h.Substring($i,$e-$i)
   $s=$s -replace '<rt>.*?</rt>','' -replace '<span class="tr">.*?</span>','' -replace '</p>',"`n`n" -replace '<br\s*/?>',"`n" -replace '<[^>]+>',''
   $s=[Net.WebUtility]::HtmlDecode($s); $s=($s -replace '^[^\n]*\n','').Trim() -replace '\n{3,}',"`n`n"
   $a=[regex]::Match($h,'src="(https://[^"]+\.mp3)').Groups[1].Value
   $name=($t -replace '[\\/:*?"<>|]','').Trim()
   $md="# $t`n`n"
   if($a){$md+="🎧 [Audio]($a)`n`n<audio controls src=`"$a`"></audio>`n`n"}else{$fail+="$k $n noaudio $($p.link)"}
   $md+="Source: $($p.link)`n`n---`n`n$s`n"
   [IO.File]::WriteAllText("$dir\$n - $name.md",$md,(New-Object Text.UTF8Encoding $true))
  }catch{$fail+="$k $n $($p.link) $_"}
  Start-Sleep -Milliseconds 150
 }
}
$fail | Set-Content "$PWD\fail2.txt"
