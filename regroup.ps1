[Console]::OutputEncoding=[Text.Encoding]::UTF8
$tags=Invoke-RestMethod 'https://mandarinbean.com/wp-json/wp/v2/tags?per_page=100'
$lv=@{}
foreach($pref in 'HSK','NEWHSK'){ foreach($n in 1..6){ $t=$tags|?{$_.name -eq "$pref$n"}; if(!$t){continue}
  $pg=1; while($true){ try{$r=Invoke-RestMethod "https://mandarinbean.com/wp-json/wp/v2/posts?tags=$($t.id)&per_page=100&page=$pg&_fields=link"}catch{break}; if(!$r){break}; foreach($x in $r){ $k=$x.link; if(!$lv.ContainsKey("$pref$k")){$lv["$pref$k"]=@()}; $lv["$pref$k"]+=$n }; $pg++ } } }
$moved=@{}
$files=gci -Recurse -Filter *.md -Path advanced_dummy,lessons,beginner,intermediate,master -EA SilentlyContinue
foreach($f in $files){
 $src=[regex]::Match((gc $f.FullName -Encoding UTF8 -TotalCount 12|Out-String),'Source: (\S+)').Groups[1].Value
 $L=$null
 foreach($pref in 'HSK','NEWHSK'){ if(!$L -and $lv.ContainsKey("$pref$src")){ $L=($lv["$pref$src"]|measure -Maximum).Maximum } }
 $d= if($L){"HSK $L"}else{"Unsorted"}
 $cat=$f.Directory.Name; if($cat -eq 'lessons'){$cat='advanced'}
 $dest="$PWD\HSK\$d"; New-Item -ItemType Directory -Force $dest | Out-Null
 $nm=($f.Name -replace '^\d+ - ',''); $nm="$cat - $nm"
 Move-Item $f.FullName "$dest\$nm" -Force
 $moved[$d]++
}
$moved.GetEnumerator()|sort Name|%{"$($_.Name) $($_.Value)"}
