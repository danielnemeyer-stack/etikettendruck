'use strict';
/* Etikettendruck: nimmt Etiketten nur aus dem Kartenbestand des Besitzers an und druckt sie per Bluetooth auf einem NIIMBOT B1 Pro.
   Es gibt keine Eingabefelder, keinen Server, keinen Speicher und keine Netzwerkzugriffe.
   Die Daten stehen hinter dem # der Adresse, das der Browser nie an einen Server schickt:
     v1.<Daten>.<Unterschrift>   Daten = Version, Format, Anzahl, Zeit (4 Byte), Rückweg (Länge, Text), gepackte Schwarz-Weiß-Punkte
   Geprüft wird in dieser Reihenfolge: Form und Länge, Unterschrift (ECDSA P-256), Format, Anzahl, Zeit, genaue Größe.
   Erst danach wird etwas angezeigt. Es sind nur Bildpunkte, kein Code. Der Rückweg darf nur auf ein
   Artefakt bei claude.ai zeigen und wird nie angezeigt.
   Browser ohne Bluetooth (Firefox): Ein schon geprüftes Etikett lässt sich an Chrome weitergeben. Android: Verweis, der Chrome öffnet.
   Computer: Link in die Zwischenablage, dann startet web+etikett: die installierte Druck-App (Ordner druck/). Sie holt den Link dort ab
   und prüft ihn genauso von vorn. Im Aufruf selbst stehen keine Daten. */
(()=>{
const PUB={kty:'EC',crv:'P-256',x:'3KkjPrfik8ELI3tHgl7VVK0t6DjTOge96K2EMYas2p8',y:'EebcdwVoad_2K4MBigbs51QuzLlMXQADVKNp86gRURM'};
const SIZES={1:{w_px:576,h_px:354,dpi:300,name:'50 × 30 mm'},2:{w_px:472,h_px:354,dpi:300,name:'40 × 30 mm'}};
const MODEL={name_prefixes:['B1'],task:'v4',density:3,label_type:1,speed:1};
const APP=/\/druck\/$/.test(location.pathname),ZIEL=new URL(APP?'./':'druck/',location.origin+location.pathname).href,DROID=/Android/.test(navigator.userAgent),INTENT=24000;
/* Druck-App am Computer: Fenster bleibt offen und merkt sich den einmal gewählten Drucker, solange es offen ist. Nach dem ersten
   gelungenen Druck druckt sie jedes weitere abgeholte Etikett sofort, aber nur nach derselben Prüfung und nie zweimal denselben Auftrag. */
const BLEIB=APP&&!DROID;let geraet=null,bereit=false,offen=false,zuletzt='';
const MAX=10,MAXLEN=200000,HOURS=24;
const $=i=>document.getElementById(i),say=(t,k)=>{$('msg').textContent=t;$('msg').className=k||''};
const ENDE=' Es geht zurück …';let job=null,busy=false,inst=null,lauf=0;const FREI=top===self;   /* in fremde Seiten eingebettet: gar nichts tun */
const hide=()=>{for(const i of ['go','back','chrome','copy','hol'])$(i).hidden=true};
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
class Refuse extends Error{}
/* Entpacken mit harter Obergrenze, damit niemand mit einer winzigen Datei den Speicher füllt */
async function inflate(u,want){
  const r=new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(),out=new Uint8Array(want);let n=0;
  for(;;){const {done,value}=await r.read();if(done)break;if(n+value.length>want){r.cancel().catch(()=>{});throw new Refuse('Größe')}out.set(value,n);n+=value.length}
  if(n!==want)throw new Refuse('Größe');return out;
}
async function open(h){
  if(h.length>MAXLEN)throw new Refuse('Länge');
  const m=/^#v1\.([A-Za-z0-9_-]{16,})\.([A-Za-z0-9_-]{86})$/.exec(h);if(!m)throw new Refuse('Form');
  const d=bytes(m[1]),sig=bytes(m[2]);if(sig.length!==64)throw new Refuse('Unterschrift');
  const key=await crypto.subtle.importKey('jwk',PUB,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,d))throw new Refuse('Unterschrift');
  const size=Object.hasOwn(SIZES,d[1])?SIZES[d[1]]:null,n=d[2];if(d[0]!==2||!size||n<1||n>MAX)throw new Refuse('Format');
  const age=Date.now()/1000-new DataView(d.buffer).getUint32(3);if(age>HOURS*3600||age<-600)throw new Refuse('Zeit');
  const rl=d[7],back=String.fromCharCode(...d.subarray(8,8+rl));if(!/^[A-Za-z0-9]{10,40}#(etiketten|karte-[A-Za-z0-9-]{1,20})$/.test(back))throw new Refuse('Rückweg');
  const st=size.w_px/8,one=st*size.h_px,bits=await inflate(d.subarray(8+rl),one*n);
  return {back:'https://claude.ai/artifact/'+back,size,bits,one,st,n};
}
function paint({size,bits,one,st,n}){
  const list=[];
  for(let i=0;i<n;i++){
    const c=document.createElement('canvas');c.width=size.w_px;c.height=size.h_px;const x=c.getContext('2d'),im=x.createImageData(c.width,c.height),p=im.data;
    for(let y=0,o=0;y<c.height;y++)for(let a=0;a<c.width;a++,o+=4){const v=bits[i*one+y*st+(a>>3)]>>(7-(a&7))&1?0:255;p[o]=p[o+1]=p[o+2]=v;p[o+3]=255}
    x.putImageData(im,0,0);c.setAttribute('role','img');c.setAttribute('aria-label','Etikett '+(i+1)+' von '+n);list.push(c);
  }
  return list;
}
const WHY={Zeit:'Dieser Drucklink ist abgelaufen. Tippe im Kartenbestand noch einmal auf „Direkt drucken“.'};
async function load(){
  const h=location.hash;
  if(h)history.replaceState(null,'',location.pathname);           /* Daten sofort aus der Adresszeile nehmen. Chrome behält die aufgerufene Adresse trotzdem in seinem Verlauf, Firefox nicht. */
  if(busy){if(BLEIB&&/^#web(%2B|\+)etikett(%3A|:)/i.test(h))offen=true;return}   /* nach dem laufenden Druck abholen */
  if(APP&&(!h||/^#web(%2B|\+)etikett(%3A|:)/i.test(h))){leer();if(h)abholen();return}
  if(!h){leer();return}
  await zeig(h);
}
function leer(){lauf++;job=null;hide();$('labels').replaceChildren();
  if(APP&&FREI&&Niimbot.isSupported()){$('hol').hidden=false;say('Bereit. Tippe in Firefox auf „In der Druck-App öffnen“, dann hier auf „Etikett abholen“.')}
  else say('Hier gibt es nichts einzugeben. Etiketten kommen nur aus dem Kartenbestand.')}
async function zeig(h){
  const nr=++lauf;job=null;hide();$('labels').replaceChildren();
  try{
    if(!FREI)throw new Refuse('Rahmen');
    const j=await open(h);if(nr!==lauf)return;j.list=paint(j);j.h=h;job=j;$('back').hidden=APP;$('back').textContent=/#karte-/.test(j.back)?'Zurück zur Karte':'Zurück zum Kartenbestand';$('labels').replaceChildren(...j.list);
    if(Niimbot.isSupported()){$('go').hidden=false;button();say('Format '+j.size.name+'. Drucker einschalten, dann tippen.')}else weiter();
  }catch(e){if(nr===lauf)say(WHY[e instanceof Refuse?e.message:'']||'Abgelehnt: Dieses Etikett stammt nicht aus dem Kartenbestand oder wurde verändert.','err')}
}
/* ---------- Weitergabe an Chrome ---------- */
function weiter(){
  $('copy').hidden=false;$('chrome').hidden=DROID&&job.h.length>INTENT;$('chrome').textContent=DROID?'In Chrome öffnen':'In der Druck-App öffnen';
  say('Dieser Browser kann kein Bluetooth. '+(DROID?($('chrome').hidden?'Kopiere den Link und füge ihn in Chrome ein.':'Gedruckt wird in Chrome.'):'Gedruckt wird in der Druck-App. Noch nicht eingerichtet? Link kopieren, in Chrome einfügen und dort einmal „Druck-App installieren“ wählen.'));
}
async function kopie(){try{await navigator.clipboard.writeText(ZIEL+job.h);return true}catch(e){say('Der Link konnte nicht kopiert werden. Tippe noch einmal.','err');return false}}
$('copy').addEventListener('click',async()=>{if(job&&await kopie())say('Link kopiert. Füge ihn in Chrome in die Adresszeile ein.','ok')});
$('chrome').addEventListener('click',async()=>{
  if(!job)return;
  /* ohne Ersatzadresse, sonst lädt Firefox diese selbst, statt Chrome zu öffnen */
  if(DROID){location.href='intent'+(ZIEL+job.h).replace(/^https?/,'')+'#Intent;scheme=https;package=com.android.chrome;end';return}
  if(!await kopie())return;
  say('Die Druck-App öffnet sich. Passiert nichts? Dann ist sie noch nicht eingerichtet: Der Link ist schon kopiert, füge ihn in Chrome ein und wähle dort „Druck-App installieren“.');
  location.href='web+etikett:hol';
});
/* Zwischenablage: Text wird nie angezeigt oder behalten, nur ein unterschriebenes Etikett kommt durch die Prüfung */
async function holen(){
  if(busy||!APP||!FREI)return;let t='';
  try{t=(await navigator.clipboard.readText()).trim()}catch(e){say('Erlaube der Druck-App den Zugriff auf die Zwischenablage und tippe noch einmal.','err');return}
  if(busy)return;
  if(!t.startsWith(ZIEL+'#v1.')||t.length>MAXLEN+300){say('In der Zwischenablage liegt kein Etikett. Tippe in Firefox noch einmal auf „In der Druck-App öffnen“.','err');return}
  await zeig(t.slice(ZIEL.length));if(!job){$('hol').hidden=false;return}
  navigator.clipboard.writeText('').catch(()=>{});   /* abgeholt: Druckauftrag nicht liegen lassen */
  if(!BLEIB||!bereit||busy)return;
  if(job.h===zuletzt)say('Dieses Etikett wurde gerade gedruckt. Zum Nachdrucken hier tippen.');else drucken();
}
async function abholen(){
  if(!FREI)return;
  try{if((await navigator.permissions.query({name:'clipboard-read'})).state!=='granted')return}catch(e){return}
  if(document.hasFocus())holen();else addEventListener('focus',()=>holen(),{once:true});
}
$('hol').addEventListener('click',holen);
/* Einmal in Chrome am Computer einrichten */
addEventListener('beforeinstallprompt',e=>{if(!APP||DROID)return;e.preventDefault();inst=e;$('inst').hidden=false});
addEventListener('appinstalled',()=>{$('inst').hidden=true});
$('inst').addEventListener('click',()=>{const e=inst;inst=null;$('inst').hidden=true;if(e)e.prompt()});
function button(){const b=$('go');b.disabled=busy||!job||!Niimbot.isSupported();b.textContent=busy?'Druckt …':job&&job.n>1?job.n+' Etiketten drucken':'Etikett drucken'}
const errText=e=>{const t=String(e&&e.message||e);
  if(e&&e.name==='NotFoundError')return 'Kein Drucker ausgewählt. Bluetooth und Standort einschalten, NIIMBOT-App schließen und noch einmal tippen.';
  if(/dpi|task/.test(t))return 'Das ist kein NIIMBOT B1 Pro. Es wurde nichts gedruckt.';
  if(/acknowledged|counter|stalled/i.test(t))return 'Der Drucker hat den Druck nicht bestätigt. Sieh nach, ob das Etikett vollständig ist, bevor du noch einmal druckst.';
  return 'Verbindung fehlgeschlagen. Drucker einschalten, NIIMBOT-App schließen und noch einmal versuchen.'};
if(BLEIB&&Niimbot.isSupported()){const bt=navigator.bluetooth,frag=bt.requestDevice.bind(bt);bt.requestDevice=async q=>geraet||(geraet=await frag(q))}
async function drucken(){
  if(busy||!job)return;busy=true;const f=job;button();say(bereit?'Druckt …':'Verbinde mit dem Drucker …');
  try{
    const o={model:MODEL,size:f.size,onProgress:()=>say('Druckt …')};
    if(f.n===1)await Niimbot.printImage(f.list[0],o);else await Niimbot.printBatch(f.list,o);
    zuletzt=f.h;const t=f.n>1?'Fertig: '+f.n+' Etiketten gedruckt.':'Fertig, Etikett gedruckt.';
    if(BLEIB){bereit=true;say(t+' Lass dieses Fenster offen, dann druckt das nächste Etikett sofort.','ok')}
    else{
      say(t+ENDE,'ok');
      setTimeout(()=>window.close(),1200);   /* zurück in die App; darf der Tab sich nicht schließen, bleibt der Knopf */
      setTimeout(()=>{if(!busy&&job===f)say(APP?'Fertig gedruckt. Du kannst zu Firefox zurück.':'Fertig gedruckt.','ok')},2200);
    }
  }catch(e){console.error(e);say(errText(e),'err');
    if(BLEIB){bereit=false;geraet=null;try{await Niimbot.disconnect()}catch(x){}}}   /* beim nächsten Tippen neu auswählen */
  busy=false;button();
  if(offen){offen=false;abholen()}
}
$('go').addEventListener('click',drucken);
$('back').addEventListener('click',()=>{if(!job)return;const u=job.back;window.close();setTimeout(()=>{location.href=u},400)});
addEventListener('hashchange',load);load();
})();
