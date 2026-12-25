// Fyndradar: ren logik utan nät, så att den går att testa.
// Märken med ungefärlig prisnivå. Styr bara vilken vara som prisslås först, aldrig själva värdet.
export const BRANDS = {dji:3000,iphone:3500,ipad:3000,macbook:6000,airpods:1000,imac:4000,samsung:2500,galaxy:2500,pixel:2500,playstation:2500,ps5:3500,ps4:1200,xbox:1800,nintendo:1500,switch:1500,'steam':3500,gopro:1800,garmin:2000,sony:2000,canon:2000,nikon:2000,fujifilm:4000,leica:9000,hasselblad:9000,bose:1200,sonos:1800,marshall:1200,bang:2500,beoplay:1500,jbl:800,sennheiser:1000,dyson:2000,kitchenaid:2000,moccamaster:1000,roborock:2000,festool:2500,makita:1200,milwaukee:1500,dewalt:1300,hilti:2500,bosch:900,husqvarna:2000,stihl:2000,rolex:40000,omega:12000,seiko:1500,tissot:1500,fender:5000,gibson:9000,roland:2500,yamaha:2000,lenovo:2000,thinkpad:2000,asus:2000,rtx:3000,geforce:2500,radeon:2000,ryzen:1200,lego:800,thule:1500,specialized:5000,trek:4000,cube:4000,weber:1500,remarkable:2500,kindle:700,nespresso:700,delonghi:1500,jura:3000};
const STOP = new Set('ny nya nytt nyskick oanvänd oanvänt säljes säljs fin fint fina bra skick mycket i med och en ett på till för från som är komplett billigt original äkta originalkartong kartong låda box kvitto garanti inkl inklusive samt vit svart blå röd grön grå silver guld rosa lila white black blue red green grey gray gold pink the a new superfin toppskick begagnad kr snabb affär obs frakt surfplatta digitalkamera systemkamera systemkamerahus kamera mobiltelefon mobil telefon smartphone drönare hörlurar trådlösa spelkonsol konsol laptop dator bärbar stationär router receiver förstärkare surroundförstärkare tuner högtalare golvhögtalare bokhyllehögtalare subwoofer soundbar klocka herrklocka damklocka armbandsur herrarmbandsur damarmbandsur smartklocka smartwatch matberedare köksmaskin dammsugare robotdammsugare kaffemaskin espressomaskin skrivare laserskrivare datorskärm bildskärm skärm tv projektor stereo stereoanläggning kassettdäck skivspelare cd spelare vintage retro analog digital äldre nästan helt superfint komplett objektiv kikare router grafikkort moderkort processor server nätverksswitch nas mixer synth synthesizer gitarr elgitarr borrmaskin skruvdragare mutterdragare cirkelsåg sticksåg tigersåg slipmaskin gräsklippare motorsåg cykel elcykel multirulle rulle modell'.split(' '));
const BAD = /\b((se|läs|läs hela) (beskrivning|text)\w*|trasig\w*|defekt\w*|sönder|reservdel\w*|för delar|till delar|parts only|for parts|fungerar (ej|inte)|funkar (ej|inte)|startar (ej|inte)|låst|icloud|kopia|replika|replica|fake|dummy|attrapp|endast (kartong|låda|box)|tom(ma)? (kartong|låda|box)|box only|empty box|bara (kartong|låda)|sprucken|spräckt|skärmskad\w*|skadad\w*|skada\b|repobjekt|rep-objekt|och andra|köpes|sökes|skrot|gått sönder|behöver (lagas|repareras)|(ej|inte) testa(t|d)|otesta(t|d))/i;
const ACC = /(\p{L}*fodral|\p{L}*plånb\p{L}*|\bwallet\b|bumper|verktygslåd\w*|transportlåd\w*|förvaringslåd\w*|koffert|systainer|l-?boxx|öronsnäck\w*|\bhöger\b|\bvänster\b|\b(left|right) (ear|bud|side)|silikontopp\w*|skal\b|skärmskydd|laddare|laddkabel|kabel\b|batteri(er)?\b|adapter|hållare|manual|bruksanvisning|propell\w*|linsskydd|motljusskydd|fjärrkontroll|väska|\bcase\b|\bcover\b|charger|armband|rem\b|klistermärke|affisch|poster|reklam|broschyr|tillbehör|dammpås\w*|filter\b|kåpa|knapp\w*|handkontroll\w*|dualsense|dualshock|joy-?con\w*|brännare|minneskort|minne\b|ersättning\w*|kudd(e|ar)\b|öronkudd\w*|gångjärn|\bdock\b|keyboard|tangentbord|etui|\w*krok\b|\bdelar\b|fötter|diskett\w*|\w*grepp\b|härdat|\blcd\b|-skärm|\blp\b|vinyl|\bcd\b|pok[eé]mon|toner|bläck\w*|\bfot\b|headset|\bgrepp\b|stativ|passar|kompatibel)/iu;
// Reservdelar till telefoner, surfplattor, datorer och konsoler
const PART = /\bincell\b|\b(iphone|ipad|galaxy|macbook|pixel|ps\d|playstation|switch|watch)\b.*(skärm|display|moderkort|logikkort|kameramodul|\bkamera$|kameralins|baksida|bakstycke|\bglas\b|högtalare|flexkabel|kylfläkt|nätaggregat)/i;
const PRE = /^(till|för|for)\s|\b(till|för|for|to)\s+(\w+\s)?(playstation|ps\d|xbox|nintendo|iphone|ipad|macbook|samsung|galaxy|dji|gopro|garmin|sony|canon|nikon|dyson|makita|apple|bose)\b/i;

// Vanliga felstavningar av dyra märken. Annonser med dem får färre besökare.
export const TYPOS = {ipone:'iphone',iphne:'iphone',ihpone:'iphone',iphoen:'iphone',iphon:'iphone',samsumg:'samsung',samsug:'samsung',samsun:'samsung',macbok:'macbook',mcbook:'macbook',macboock:'macbook',playsation:'playstation',playstaion:'playstation',playstaton:'playstation',playstion:'playstation',nitendo:'nintendo',ninetendo:'nintendo',nintedo:'nintendo',festol:'festool',festoll:'festool',makitta:'makita',milwauke:'milwaukee',milwakee:'milwaukee',milwaukie:'milwaukee',dewallt:'dewalt',husquarna:'husqvarna',husqvana:'husqvarna',husqarna:'husqvarna',stilh:'stihl',dysson:'dyson',rollex:'rolex',tissott:'tissot',mocamaster:'moccamaster',moccamster:'moccamaster',mockamaster:'moccamaster',senheiser:'sennheiser',sennheisser:'sennheiser',sonoss:'sonos',marschall:'marshall',gibsson:'gibson',fujiflim:'fujifilm',fujifillm:'fujifilm',nikkon:'nikon',haselblad:'hasselblad',lenova:'lenovo',airpod:'airpods',roborok:'roborock',garmine:'garmin',specialised:'specialized'};
export const typoIn=t=>(String(t||'').toLowerCase().match(/\p{L}+/gu)||[]).find(x=>Object.hasOwn(TYPOS,x))||null;

export function norm(t){return String(t||'').toLowerCase().replace(/\p{L}+/gu,x=>Object.hasOwn(TYPOS,x)?TYPOS[x]:x).replace(/\d+[.,]\d+\s*(gb|tb)\b|\d+\s*%/g,' ').replace(/\d+([.,]\d+)?\s*[x×]\s*\d+([.,]\d+)?(\s*[x×]\s*\d+)?/g,' ').replace(/\b(s\d\d|tab s\d+)\+/g,'$1 plus').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/(\d+)\s+(gb|tb|mm)\b/g,'$1$2').trim()}

// Gör en rubrik till en sökbar modell, t.ex. "DJI Neo 2 drönare i nyskick" -> "dji neo 2". Null när modellen är oklar.
// Modeller utan siffror som ändå är tydliga nog att slå upp.
const NAMED=['airpods max','airpods pro','apple watch ultra','xbox series x','xbox series s','nintendo switch oled','nintendo switch lite','steam deck oled','steam deck','playstation portal','meta quest pro','dyson airwrap','dyson supersonic','dyson corrale','sonos arc','sonos beam','sonos move','sonos roam','sonos amp','sonos port','sonos sub mini','kitchenaid artisan','bose quietcomfort ultra','marshall stanmore','marshall woburn','marshall acton','marshall emberton','theragun elite','theragun pro','oura ring','nespresso creatista','roland tr','ipad pro m4','ipad pro m2','apple tv 4k'];
const UNIT=/^((19|20)\d\d|\d+(gb|tb|mb|mah|mm|cm|m|kg|g|ml|cl|l|st|w|kw|v|a|ah|hz|khz|mhz|ghz|tum|tums|kr|års?|tal|talet|grader|pack|delar|p|k|x|%)|\d+x\d*.*|ddr\d.*|pc\d.*|usb\d?|\d{5,}|ip\d\d|r\d\d|m\d|i[3579]|\d+th|\d+:?an?)$/;
// Märken utan prisnivå men med andrahandsvärde. Slås upp före okända namn.
const GOOD=new Set('hp dell acer msi synology qnap netgear ubiquiti unifi cisco aoc benq eizo lg philips tcl hisense epson brother technics pioneer denon marantz yamaha onkyo nad rotel kef dali jamo klipsch focal infinity jvc akai grundig luxor teac revox tascam harman beyerdynamic shure akg audio jabra polar suunto fitbit xiaomi huawei honor oneplus nokia oppo motorola google meta oculus htc valve razer logitech corsair steelseries elgato panasonic olympus om pentax minolta sigma tamron tokina zeiss ricoh insta360 zhiyun manfrotto profoto godox citizen casio certina longines tag breitling tudor oris hamilton mido rado zenith frederique hitachi metabo ryobi bahco fein flex einhell dremel karcher kärcher nilfisk electrolux miele smeg sage gaggia rancilio ninja wilfa braun oral korg moog casio nord behringer focusrite boss ibanez epiphone hagström ludwig pearl shimano garmin wahoo tacx abu daiwa penn taylormade callaway titleist ping remington steiner swarovski leupold aimpoint hammer fiskars gardena honda'.split(' '));
const CARS_=/^(volvo|bmw|audi|skoda|saab|vw|volkswagen|mercedes|ford|toyota|peugeot|citroën|citroen|scania|renault|opel|kia|nissan|mazda|fiat|seat|porsche|hyundai|subaru|mitsubishi)$/;
function generic(w,title){
  if(CARS_.test(w[0]))return null;
  if(/\b(stl|strl|storlek|size|eu ?\d\d|nummer|guldnummer|parti|blandat|paket med|bok|tidning|affisch|tavla|frimärk|mynt|spel\b.*(ps\d|playstation|xbox|nintendo))/i.test(title))return null;
  const m=w.findIndex((x,i)=>i>0&&!UNIT.test(x)&&(/^\d{3,4}$/.test(x)||(/\d/.test(x)&&/\p{L}/u.test(x)&&x.length>=3)));
  if(m<1||m>3||/\d/.test(w[0])||w[0].length<2)return null;
  let e=m+1;while(e<w.length&&e<m+3&&/^(mk\d|mark|ii|iii|iv|pro|max|plus|mini|ultra|se|g\d|gen\d|\d{3,4}|[a-z]{0,2}\d{2,4}[a-z]{0,3})$/.test(w[e])&&!UNIT.test(w[e]))e++;
  return {key:w.slice(0,e).join(' '),typ:null,gen:true,good:GOOD.has(w[0])||Object.hasOwn(BRANDS,w[0])};
}
// ---- Porslin, glas och silver: serie eller formgivare plus vilken del det är, räknat per styck ----
const SERIES='berså|spisa ribb|prunus|tahiti|blå aster|turtur|karneval|pungo|reptil|salix|fortuna|blå eld|gröna anna|pomona|mon amie|ostindia|blå blom|picknick|swedish grace|sundborn|filippa|my garden|argenta|surrea|stig lindberg|lisa larson|wilhelm kåge|berndt friberg|gunnar nylund|stålhane|karin björquist|signe persson|marianne westman|hertha bengtson|ingrid atterberg|flora danica|musselmalet|blå blomst|blå vifte|konkylie|meissen|herend|versace|hermès|paratiisi|figgjo lotte|old country roses|wedgwood|rosenthal|sèvres|savoy|ravenna|bertil vallien|kaj franck|oiva toikka|erik höglund|simon gate|edvin öhrström|sven palmqvist|helena tynell|wirkkala|sarpaneva|ultima thule|kastehelmi|lalique|baccarat|intermezzo|georg jensen|wiwen nilsson|josef frank|svenskt tenn|skultuna|royal copenhagen|bing gröndahl|kosta boda|orrefors|iittala'.split('|');
const PIECE=[['mumin',/mumin\s?mugg/],['espressokopp',/(espresso|mocka)\s?kopp/],['tekopp',/te\s?kopp/],['kaffekopp',/kaffe\s?kopp|\bkopp(ar)?\b/],['mugg',/mugg(ar)?\b/],['djuptallrik',/(djup|sopp)(a)?\s?tallrik/],['mattallrik',/(mat|flat|middags)(a)?\s?tallrik/],['assiett',/assiett/],['sockerskål',/socker\s?skål/],['terrin',/terrin/],['kaffekanna',/kaffe\s?kanna|kaffe\s?panna/],['tekanna',/te\s?kanna/],['gräddkanna',/(grädd|mjölk)\s?kanna/],['kanna',/kanna|tillbringare/],['vas',/\bvas(er)?\b|\p{L}+vas\b/u],['skål',/skål(ar)?\b/],['uppläggningsfat',/(uppläggnings|serverings)\s?fat/],['champagneglas',/champagne\s?glas/],['vinglas',/vin\s?glas|vitvinsglas|rödvinsglas/],['snapsglas',/snaps\s?glas/],['karaff',/karaff/],['ljusstake',/ljusstak/],['lykta',/lykta/],['figurin',/figurin|figur\b|skulptur/],['lejon',/lejon/],['katt',/\bkatt/],['hund',/\bhund|bulldog/],['fågel',/fågel/],['burk',/burk\b/],['kastrull',/kastrull|gryta/],['armband',/armband|armring/],['brosch',/brosch/],['ring',/\bring\b/],['tallrik',/tallrik/]];
const NOTCHINA=/(tyg|\bduk|kudd|handduk|gardin|tapet|bricka|plåt|papper|servett|vykort|magnet|nyckelring|kopia|liknande|i stil|inspirerad|endast lock|\block till|andra sorter|2:?a sorter|ii:?a? ?sorter|sekunda|\bbok\b|katalog|affisch|poster|servis|delar|blandat|parti|\bset\b|samling)/i;
const CHINAFAULT=/(nagg|flis(a|or|ig)|krackel|spri(ck|cka)|sprucken|lagad|limmad|lagning|kantstött|glasyr(fel|skad|släpp)|missfärg|sliten dekor|slitage (på|i) dekor|defekt|skadad|trasig)/i;
const TAL={en:1,ett:1,två:2,tre:3,fyra:4,fem:5,sex:6,sju:7,åtta:8,nio:9,tio:10,tolv:12};
export function china(title){
  const t=' '+String(title||'').toLowerCase().replace(/[^\p{L}\p{N}:]+/gu,' ')+' ';
  if(NOTCHINA.test(t))return null;
  const p=PIECE.find(x=>x[1].test(t));if(!p)return null;
  const serie=p[0]==='mumin'?'arabia muminmugg':SERIES.find(x=>t.includes(' '+x+' '));if(!serie)return null;
  const n=t.match(/ (\d{1,2}) ?(st|stycken|x|kaffe|te|kopp|mugg|tallrik|mat|djup|assiett|glas|vin|snaps|champagne|skål|vas)/)||t.match(/ (två|tre|fyra|fem|sex|sju|åtta|nio|tio|tolv) (?!cm)/);
  const qty=n?(+n[1]||TAL[n[1]]||1):1;
  if(qty<1||qty>24)return null;
  // Flertal utan antal: vi vet inte hur många som ingår.
  if(!n&&/(koppar|muggar|tallrikar|assietter|skålar|vaser|ljusstakar)\b/.test(t))return null;
  return {key:'porslin|'+serie+'|'+p[0],typ:null,china:true,qty};
}
export function chinaValue(sold,key){
  const base=[],cnt={};for(const x of sold||[]){const m=china(x.title);if(x.soldPrice>0&&m&&m.key===key&&!CHINAFAULT.test(x.title)){base.push({p:x.soldPrice/m.qty,c:x.categoryId});cnt[x.categoryId]=(cnt[x.categoryId]||0)+1}}
  const cats=Object.keys(cnt).filter(c=>cnt[c]>=base.length*.15).map(Number),use=base.filter(x=>cats.includes(x.c)).map(x=>x.p).sort((a,b)=>a-b);
  if(use.length<6)return {suggested:null,low:null,high:null};
  const q=f=>{const i=(use.length-1)*f,a=Math.floor(i);return Math.round(use[a]+(use[Math.ceil(i)]-use[a])*(i-a))};
  return {suggested:q(.5),low:q(.25),high:q(.75),cats};
}
// Priserna sparas per styck och räknas upp till antalet i annonsen.
export const scale=(l,v)=>{const n=l.info?.antal||1;return n===1?v:{...v,suggested:v.suggested&&v.suggested*n,low:v.low&&v.low*n,high:v.high&&v.high*n}};
export function modelKey(title){
  const c=china(title);if(c)return c;
  const flat=' '+norm(title)+' ',nm=NAMED.find(x=>flat.includes(' '+x+' '));
  if(nm&&flat.indexOf(' '+nm+' ')<30&&!/ (airpods pro|steam deck|oura ring) \d/.test(flat))return {key:nm,typ:3000,gen:true};
  const k=modelKey0(title);
  // För vaga för att jämföra: skärmstorlek eller batterisystem säger inte vilken vara det är.
  return k&&/^(imac \d\d|macbook( air| pro)?( retina)?( 20\d\d)? \d\d|milwaukee m\d\d|makita \d\dv?|dewalt \d\dv?|bosch \d\dv?)$/.test(k.key)?null:k;
}
function modelKey0(title){
  const w=norm(title).split(' ').filter(x=>x&&!STOP.has(x));
  let b=w.findIndex(x=>Object.hasOwn(BRANDS,x));
  if(b>=0&&/^(steam|switch)$/.test(w[b])&&!(w[b+1]==='deck'||w[b-1]==='nintendo'))b=-1;
  // "FIFA 20 till PS4" är ett spel, inte en konsol: märket ska stå först i rubriken
  if(b>0&&!/^(apple|sony|microsoft|google|nintendo|bang|samsung|asus|msi|gigabyte|amd|nvidia|lenovo|amazon)$/.test(w[b-1]))return null;
  if(b>1)return null;
  if(b>=0){
    if((w[b]==='samsung'&&w[b+1]==='galaxy')||(w[b]==='sony'&&/^(playstation|ps\d)$/.test(w[b+1]||'')))b++;
    const part=w.slice(b,b+4),d=part.findIndex((x,i)=>i>0&&/\d/.test(x)&&!/^((19|20)\d\d|\d+(gb|tb|mb|mm|cm|kg|st|w|v|tum)|i[3579])$/.test(x));
    if(d<0&&!/\d/.test(part[0]))return b===0?generic(w,String(title||'')):null;
    let end=(d<0?0:d)+1;
    // behåll ord som skiljer modeller åt
    while(end<Math.min(w.length-b,6)&&/^(pro|max|plus|mini|ultra|air|ti|super|fe|oled|lite|combo|fly|more|\d+(gb|tb|mm))$/.test(w[b+end]))end++;
    return {key:w.slice(b,b+end).join(' '),typ:BRANDS[w[b]]};
  }
  return generic(w,String(title||''));
}

export function reject(title,desc){
  const t=String(title||'');
  return BAD.test(t)||ACC.test(t)||PRE.test(t)||PART.test(t)||(desc?badItem(desc):false);
}

export function toListing(it){
  const auction=it.itemType==='Auction'||it.itemType==='AuctionWithBuyItNow';
  const bin=it.buyItNowPrice||0;
  const kind=bin>0?'fast':auction?'auktion':null;
  const price=kind==='fast'?bin:(it.nextBid||it.maxBid||0);
  if(!kind||!price||it.isEnded)return null;
  let url=String(it.itemUrl||'');if(url.startsWith('/'))url='https://www.tradera.com'+url;
  return {source:'tradera',ext_id:String(it.id),title:String(it.shortDescription||'').slice(0,160),url:url.replace(/^http:/,'https:'),image:String(it.thumbnailLink||'').replace(/^http:/,'https:')||null,price,kind,bids:it.bidCount||0,ends_at:it.endDate||null,category_id:it.categoryId};
}

// Värd ett prisuppslag? Mycket låga priser är nästan alltid tillbehör, höga priser är inget fynd.
// Räknar normalpriset på sålda exemplar av samma modell, utan tillbehör och trasiga varor.
const VAR=/^(pro|max|plus|mini|ultra|air|lite|fe|se|oled|ti|super|slim|ii|iii|mk\d|gen\d)$/;
// Samma ord i rubriken och inga andra modellord räknas också som samma vara.
function loose(title,key){const t=norm(title).split(' '),k=key.split(' ');return k.length>1&&k.every(x=>t.includes(x))&&!t.some(x=>VAR.test(x)&&!k.includes(x))}
const gb=k=>k.replace(/ \d+(gb|tb)\b/g,'');
export const query=k=>k.startsWith('porslin|')?k.split('|')[1]:gb(k);
export function valueFrom(sold,key){
  if(key.startsWith('porslin|'))return chinaValue(sold,key);
  const base=[];for(const x of sold||[]){if(!(x.soldPrice>0)||reject(x.title))continue;const m=modelKey(x.title);if((m&&gb(m.key)===gb(key))||loose(x.title,key))base.push({k:m?m.key:key,p:x.soldPrice,c:x.categoryId})}
  const same=base.filter(x=>x.k===key),pool=same.length>=4?same:base,cnt={};
  // Bara kategorier där varan verkligen brukar säljas. Skal och reservdelar ligger i andra kategorier.
  for(const x of pool)cnt[x.c]=(cnt[x.c]||0)+1;
  const cats=Object.keys(cnt).filter(c=>cnt[c]>=pool.length*.25).map(Number);
  const use=pool.filter(x=>x.c==null||cats.includes(x.c)).map(x=>x.p).sort((a,b)=>a-b);
  if(use.length<4)return {suggested:null,low:null,high:null};
  const q=f=>{const i=(use.length-1)*f,a=Math.floor(i);return Math.round(use[a]+(use[Math.ceil(i)]-use[a])*(i-a))};
  return {suggested:q(.5),low:q(.25),high:q(.75),cats};
}
// Rätt kategori och ett samlat pris, annars är jämförelsen inte att lita på.
// Breda namn rymmer både billigt och dyrt: kräv att sålda priser ligger tätt.
const BROAD=new Set('stig lindberg|lisa larson|gunnar nylund|signe persson|marianne westman|hertha bengtson|ingrid atterberg|wilhelm kåge|karin björquist|erik höglund|bertil vallien|kaj franck|oiva toikka|sarpaneva|wirkkala|sven palmqvist|simon gate|georg jensen|josef frank|svenskt tenn|skultuna|royal copenhagen|bing gröndahl|kosta boda|orrefors|iittala|rosenthal|wedgwood|meissen|herend|versace|hermès|sèvres|lalique|baccarat|arabia muminmugg'.split('|'));
export const fits=(l,v)=>Array.isArray(v?.comps)&&v.comps.includes(l.category_id)&&v.low>=v.suggested*(BROAD.has(String(l.model||'').split('|')[1])?.6:.35);

export const worth=(price,typ)=>typ==null?price>=150:price>=Math.max(150,typ*.08)&&price<=typ*.8;

const RULE={fast:[.6,0,1,.15],auktion:[.5,0,.6,0],bil:[.72,10000,.15,.45]};
// v = {suggested,low,high}. Returnerar null när det inte är ett fynd.
export function judge(l,v,minSave=500){
  if(!v||!v.suggested)return null;
  const [max,floor,weight,warn]=RULE[l.kind],ratio=l.price/v.suggested,save=v.suggested-l.price;
  if(save<Math.max(minSave,floor)||ratio>max)return null;
  if(v.low&&l.price>=v.low)return null;
  if(l.kind==='fast'&&ratio<.08)return null;
  const conf=Math.min(1,Math.max(.3,(v.low||v.suggested*.4)/v.suggested));
  return {value:v.suggested,low:v.low??null,high:v.high??null,ratio,save,score:Math.round(save*conf*(1-ratio)*weight),wary:ratio<warn};
}

// ---- Bilar: jämförs på märke, modell, bränsle, växellåda, årsmodell och miltal ----
const BADCAR=/(reservdel|\bdelar\b|motorfel|motorhaveri|motorras|växellådsfel|rep\.?-?\s?objekt|renoveringsobjekt|defekt|trasig|körförbud|avställd|startar (ej|inte)|ej körbar|går (ej|inte) att köra|bärgas|krock(ad|skad)|skadad|genomrost|leasing|\/\s?mån|kr\s?(per|i) mån|uthyr|hyrbil|köpes|sökes|a-traktor|epa)/i;
// Säljare beskriver fel på många sätt: "växellådan har gått", "hämtas med släp", "för den händige".
const BADCAR2=/((växellåd|motor|koppling|turbo|topplock|kamrem|kamkedj|automatlåd|generator|startmotor|insprut|injektor|spridar|låda)\p{L}*[^.!?\n]{0,40}(har gått|gått (av|sönder)|gett upp|gav upp|trasig|sönder|\bpaj|är slut|\bkass|skär\b|skurit|rasa(t|de)|läck|slirar|krånglar|strular|måste bytas|behöver (bytas|lagas|repareras|renoveras)|bör bytas)|(byta|behöver ny|måste ha ny|defekt|problem med)\s+(\p{L}+\s+)?(motor|växellåd|koppling|turbo|topplock)|(hämtas|fraktas|transporteras|köras)\s+(med|på|bort med)\s+(släp|trailer|biltransport|bärgare|bärgning)|bogser|händig|fixar(e|objekt)|mek(ar)?(objekt|projekt)|projektbil|hobbyprojekt|stått (still|stilla|ett|en|i|sedan|länge)|(stående|atående|stillastående) (i|sedan)|(ej|inte|utan|ingen|går ej igenom|underkänd)\s+(giltig\s+)?besikt|obesikt|reparationsobjekt|väsentliga (tekniska )?(anmärkningar|brister|fel)|ingen utrustning kan förväntas|besiktningsförbud|underkänd|(motorlampa|varningslampa|lampa)\p{L}*[^.\n]{0,15}(lyser|tänd)|(?<!inga )(?<!utan )felkod|missljud|oljud|oljeläck|vattenläck|tappar (olja|vatten|kraft)|går (dåligt|ojämnt|på tre)|behöver (åtgärdas|repareras|lagas|en del jobb|kärlek)|säljs som (den är|defekt|delar))/iu;
// Bilar som bara skyltas på Tradera men säljs på auktion någon annanstans. Priset är då ett tidigt bud, inget fynd.
const AUCTIONEER=/(kvd|klaravik|blinto|ps ?auction|netauktion|budi\b|bilweb|retrade|auktion|auction)/i;
const ELSEWHERE=/(på|via|genom) (\p{L}+\s)?(nät)?auktion|auktion(en)?\s+(med\s+)?(avslut|slutar|avslutas)|kvdbil|kvd\.se|klaravik|blinto|(högsta|ledande|nuvarande|aktuellt) bud|utropspris|budgivning/iu;
export const elsewhere=(alias,d)=>AUCTIONEER.test(String(alias||''))||ELSEWHERE.test(plain(d).slice(0,4000));
export const plain=h=>dec(String(h||'').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)));
export const badCar=(t,d)=>BADCAR.test(String(t||''))||BADCAR.test(plain(d).slice(0,4000))||BADCAR2.test(String(t||''))||BADCAR2.test(plain(d).slice(0,4000));
export const badItem=d=>BAD.test(plain(d).slice(0,1500).replace(/(se|läs|läs hela) (beskrivning|text)\p{L}*/giu,' '));
// ---- Kvalitetsgrind: hellre få och bra fynd än många tveksamma ----
// "Inga sprickor" och "utan fel" är bra tecken och ska inte läsas som varningar.
const DEF='(nagg\\p{L}*|flis\\p{L}*|krackel\\p{L}*|sprick\\p{L}*|skad\\p{L}*|defekt\\p{L}*|fel\\p{L}*|rep(a|or|ig)\\b|buckl\\p{L}*|rost\\p{L}*|problem|anmärkning\\p{L}*|brister|läckage|missljud|glapp|damages?|scratch\\p{L}*|cracks?|issues?|faults?)';
const NEG=new RegExp('(\\binga?\\b|\\binget\\b|\\butan\\b|\\binte (några|någon|något)\\b|\\bvarken\\b|\\bno\\b|\\bwithout\\b)\\s+(\\p{L}+[\\s,]+(eller |och |or )?){0,4}?'+DEF+'((\\s*,|\\s+eller|\\s+och|\\s+or|\\s+and)\\s+(\\p{L}+\\s+)?'+DEF+')*','giu');
const FAULT=/(sprick|sprucken|sprucket|spräck|trasig|sönder|defekt|\bpaj\b|kass\b|glapp|flimr|inbränn|döda pixlar|fläckar (på|i) skärm|låst\b|icloud|(fungerar|funkar|startar|laddar|går) (tyvärr )?(ej|inte|bara|endast|dåligt|sådär)|(har|hade) inte (fungerat|funkat|gjort)|slutat (fungera|funka)|(ej|inte|aldrig) (blivit )?(testa|funktionstesta|provad|kontrollera|verifiera)|otesta|kan (inte|ej) (garantera|testa|verifiera)|okän(d|t) (skick|funktion)|(skick|funktion\p{L}*|batterihälsa\p{L}*) är okän|befintligt skick|reservdel|reparat|renoverings|för delar|behöver (en |ett |ny|nytt|nya|byt|lag|rep|åtgärd|fix|service|kärlek)|måste (byt|lag|åtgärd)|bör byt|rekommenderas att byta|(inget|utan|saknar|saknas|sitter inget) (batteri|laddare|skärm|hårddisk|fjärr|nyckel|moderkort)|saknas\b|tappad|vattenskad|fuktskad|fel på|tråkiga|brister|problem med|for parts|not working|broken|cracked|untested|as is\b|ingen garanti eller retur)/iu;
const GOODSIGN=/(funger(ar|ande)|funkar|funktionstest|testa(d|t) och|nyskick|(mycket |väldigt |riktigt )?(bra|fint|gott|utmärkt|perfekt|toppen) skick|toppskick|felfri|oanvän|helt ny|oöppna|obruten|plomberad|knappt använ|sparsamt använ|varsamt|välskött|välvårda|inga (synliga )?(repor|fel|skador|märken)|fully (working|functional)|works (perfectly|great|well|fine)|(excellent|very good|good|mint|perfect) condition|runs well|\bnew\b|garanti kvar|kvitto finns)/iu;
const CARFAULT=/((fungerar|funkar|startar|går|laddar) (tyvärr )?(ej|inte|dåligt|ojämnt)|trasig|sönder|defekt|läck(a|er|t|age)|behöver (en |ett |ny|nytt|nya|byt|lag|rep|åtgärd|fix|serva|svets|lack)|måste (byt|lag|åtgärd|svets)|bör byt|fel på|problem med|tråkiga|minus(et)? (är|med)|nackdel|brister|sliten bil|servo\p{L}* (tung|trög)|glapp|vibrer|rost(hål|skad|ig|angrep|at)|genomrost|underkänd|ombesikt|(ej|inte|o)\s?besiktig|avställd|körförbud|befintligt skick|renover|reservdel|kan (inte|ej) garantera|saknar (besiktning|registrering|nyckel)|krock|skada(d|t|n)\b|hagelskad)/iu;
const CARGOOD=/(besiktigad|besiktad|nybesikt|servad|servicebok|full servicehistorik|fullservad|välskött|välvårda|mycket bra skick|fint skick|bra skick|gott skick|toppskick|felfri|fungerar (bra|perfekt|utmärkt)|funkar (bra|perfekt|utmärkt)|går (bra|perfekt|utmärkt|fint)|garanti)/iu;
// Svarar med null när varan klarar grinden, annars med orsaken.
export function gate(l,desc){
  const d=plain(desc).slice(0,6000).replace(NEG,' ok '),t=String(l.title||'').replace(NEG,' ok ');
  if(d.length<40)return 'för lite text';
  if(l.kind==='bil'){if(l.price<20000)return 'för billig bil';if(CARFAULT.test(t)||CARFAULT.test(d))return 'fel nämns';return CARGOOD.test(t+' '+d)?null:'skick framgår inte'}
  if(FAULT.test(t)||FAULT.test(d))return 'fel nämns';
  if(String(l.model||'').startsWith('porslin|'))return CHINAFAULT.test(t)||CHINAFAULT.test(d)?'fel nämns':/(\bok\b|\bhel(a|t)?\b|skick|oanvän|\bny(a|tt)?\b|perfekt)/i.test(t+' '+d)?null:'skick framgår inte';
  return GOODSIGN.test(t+' '+d)?null:'skick framgår inte';
}
export function toCar(it){
  const A=it.attributeValues||{},t=n=>(A.termAttributeValues||[]).find(x=>x.name===n)?.values||[],num=n=>(A.numberAttributeValues||[]).find(x=>x.name===n)?.values?.[0];
  const brand=t('vehicle_brand')[0],model=t('car_model').find(x=>!/modeller$/i.test(x)),fuel=t('fuel_type')[0],gear=t('gearbox')[0],year=num('model_year_numeric'),km=num('mileage'),price=it.buyItNowPrice||0;
  if(!brand||!model||!fuel||!gear||!(year>=2003)||!(km>=0)||price<20000||it.isEnded||badCar(it.shortDescription)||elsewhere(it.sellerAlias,it.shortDescription))return null;
  return {source:'tradera',ext_id:String(it.id),title:String(it.shortDescription||'').slice(0,160),url:String(it.itemUrl||'').replace(/^http:/,'https:'),image:String(it.thumbnailLink||'').replace(/^http:/,'https:')||null,price,kind:'bil',bids:0,ends_at:null,category_id:it.categoryId,model:['bil',brand,model,fuel,gear,year].join('|'),info:{brand,model,fuel,gear,year,km}};
}
const PREM={porsche:3,'land rover':1.7,tesla:1.5,'mercedes-benz':1.5,mercedes:1.5,bmw:1.4,lexus:1.4,audi:1.3,volvo:1.2,toyota:1.05,volkswagen:1,kia:1,skoda:.95,renault:.75,peugeot:.75,'citroën':.7,opel:.7,fiat:.6,dacia:.6,nissan:.8};
// Grov gissning som bara avgör vilka bilar som jämförs först.
export const carGuess=(c,nowYear)=>330000*(PREM[c.info.brand.toLowerCase()]||.9)*.87**(nowYear-c.info.year)*Math.exp(-.02*c.info.km/1e4);
export const toComp=it=>{const c=toCar(it);return c?{id:c.ext_id,g:[c.info.brand,c.info.model,c.info.fuel,c.info.gear].join('|'),y:c.info.year,k:c.info.km,p:c.price}:null};
export function carValue(comps,c){
  const g=[c.info.brand,c.info.model,c.info.fuel,c.info.gear].join('|'),{year,km}=c.info;
  const use=(comps||[]).filter(x=>x.id!==c.ext_id&&x.g===g&&Math.abs(x.y-year)<=1&&Math.abs(x.k-km)<=8e4).map(x=>x.p*.89**(x.y-year)*Math.exp(-.025*(km-x.k)/1e4)).sort((a,b)=>a-b);
  if(use.length<6)return {suggested:null,low:null,high:null,n:use.length};
  const q=f=>{const i=(use.length-1)*f,a=Math.floor(i);return Math.round(use[a]+(use[Math.ceil(i)]-use[a])*(i-a))};
  return {suggested:q(.5),low:q(.25),high:q(.75),n:use.length};
}

// Vad som slås upp först: kända märken, sedan auktioner som slutar snart.
export function priority(l,m,now){
  const base=m.china?1900:m.typ!=null?1000+m.typ-l.price:m.good?1000+Math.min(l.price,1500):Math.min(l.price,1000)/10;
  return base+(l.kind==='auktion'?1500*(1-Math.min(1,(new Date(l.ends_at).getTime()-now)/(DAY*H))):0);
}
export const H=36e5,DAY=24;
// Auktioner som slutar om 1 till 6 timmar. Aldrig senare: appen ska inte tajma bud mot slutet.
export const inWindow=(end,now,h=6)=>{const d=new Date(end).getTime()-now;return d>=H&&d<=h*H};
// Bläddra framåt tills auktionerna slutar mer än ett dygn bort, börja sedan om.
export function nextPage(page,items,now,totalPages){
  if(!items.length||page>=(totalPages||1))return 1;
  return new Date(items.at(-1).endDate).getTime()-now>DAY*H?1:page+1;
}

const dec=s=>s.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
export function parseKlaravik(html){
  const out=new Map(),re=/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;let m;
  while((m=re.exec(String(html||'')))){
    let u;try{u=new URL(m[1].replace(/&amp;/g,'&'))}catch{continue}
    if(!/(^|\.)klaravik\.se$/.test(u.hostname))continue;
    const p=u.pathname.match(/^\/auktion\/produkt\/([^/]+)/);if(!p)continue;
    const t=dec(m[2]),old=out.get(p[1]);
    if(!old||t.length>old.title.length)out.set(p[1],{source:'klaravik',ext_id:p[1],title:(t.length>3?t:p[1].replace(/^\d+-/,'').replace(/-/g,' ')).slice(0,160),url:'https://www.klaravik.se'+u.pathname,kind:'auktion'});
  }
  return [...out.values()];
}
