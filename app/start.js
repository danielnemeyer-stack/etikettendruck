'use strict';
/* Startseite für die Karti-App auf dem Startbildschirm. Sie leitet nur zu genau einer Adresse weiter: Die Kennung muss zur hinterlegten
   Prüfsumme passen. Sie kommt beim Einrichten hinter dem # und bleibt danach nur auf diesem Gerät gespeichert, nie in diesem Projekt.
   Keine Eingaben, kein Netzzugriff. */
(async()=>{
const SHA='340924ce8ac35183d2c54e5c81d833f5e82277204ca162bd51c133e2faaab5b6',$=i=>document.getElementById(i),K='karti',neu=location.search==='?neu';
const passt=async id=>{if(top!==self||!/^[A-Za-z0-9]{10,40}$/.test(id))return false;const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id)));return [...h].map(b=>b.toString(16).padStart(2,'0')).join('')===SHA};
let frage=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();frage=e;$('inst').hidden=false});
addEventListener('appinstalled',()=>{$('inst').hidden=true;$('weg').hidden=true;$('fertig').hidden=false});
$('inst').addEventListener('click',async()=>{if(!frage)return;const f=frage;frage=null;$('inst').hidden=true;await f.prompt()});
let id=location.hash.slice(1),alt='';try{alt=localStorage.getItem(K)||''}catch(e){}
if(!id&&!neu)id=alt;
if(!await passt(id)){$('msg').textContent='Diese Seite öffnet nur den Kartenbestand des Besitzers. Bist du das, dann tippe im Kartenbestand unter „Mehr“ einmal auf „Karti-App installieren“.';return}
try{localStorage.setItem(K,id)}catch(e){}
const url='https://claude.ai/artifact/'+id;
if(!neu){location.replace(url);return}
history.replaceState(null,'',location.pathname+'#'+id);
$('msg').hidden=true;$('neu').hidden=false;$('auf').addEventListener('click',()=>{location.href=url});
})();
