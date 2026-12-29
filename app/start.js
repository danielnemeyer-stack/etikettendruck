'use strict';
/* Startseite für das Symbol auf dem Startbildschirm. Sie leitet nur zu genau einer Adresse weiter: Die Kennung hinter dem # muss zur
   hinterlegten Prüfsumme passen. Die Kennung selbst steht nirgends in diesem Projekt. Keine Eingaben, kein Speicher, kein Netzzugriff. */
(async()=>{
const SHA='340924ce8ac35183d2c54e5c81d833f5e82277204ca162bd51c133e2faaab5b6',$=i=>document.getElementById(i),id=location.hash.slice(1),neu=location.search==='?neu';
let ok=false;
if(top===self&&/^[A-Za-z0-9]{10,40}$/.test(id)){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id)));ok=[...h].map(b=>b.toString(16).padStart(2,'0')).join('')===SHA}
const url='https://claude.ai/artifact/'+id;
if(!ok){$('msg').textContent='Diese Seite öffnet nur den Kartenbestand des Besitzers.';return}
if(!neu){location.replace(url);return}
history.replaceState(null,'',location.pathname+'#'+id);   /* so speichert Chrome die richtige Adresse */
$('msg').hidden=true;$('neu').hidden=false;$('auf').addEventListener('click',()=>{location.href=url});
})();
