/* Bestiario · The Careless Journey
   I dati e le icone NON stanno qui: arrivano dal sito della campagna (repository careless-journey),
   così c'è una copia sola. Se cambi un Behemoth là, cambia anche qui.
   Per provare il sito sul computer: index.html?base=../careless-journey/ (cartella del sito accanto).
   «base» accetta solo cartelle di questo stesso sito. */
(function(){
"use strict";
var q = new URLSearchParams(location.search);
var BASE = (function(b){
  try{ var u = new URL(b, location.href); if(b && u.origin === location.origin) return u.href; }catch(_){}
  return "https://zzago-dm.github.io/careless-journey/";
})(q.get("base"));
/* file del sito della campagna che servono, nell'ordine giusto */
var FILE = ["dati/behemoth.js", "dati/plancia.js", "dati/behemoth-combattimento.js", "js/beh-scheda-dati.js"];
var CAT = { classico:"Classico", variante:"Variante", anomalo:"Anomalo", leggendario:"Leggendario", evoluto:"Evoluto", nuovo:"Nuova aggiunta" };
var AI = { glaciale:"❄", ardente:"🔥", folgorante:"⚡", terrestre:"🌍", radiante:"✨", oscuro:"🌑", neutro:"◆" };
var TAGLIE = ["Piccola", "Media", "Grande", "Leggendaria"];

var $ = function(id){ return document.getElementById(id); };
var griglia = $("griglia"), cerca = $("cerca"), stato = $("stato"), ov = $("ov");
var tutti = [], filtro = { ae:"", cat:"", taglia:"" }, lista = [], cur = 0, daDove = null;

function esc(t){ var d = document.createElement("div"); d.textContent = t == null ? "" : String(t); return d.innerHTML; }
function slug(n){ return n.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,""); }
/* per la ricerca: niente accenti né maiuscole, e l'apostrofo curvo dei telefoni vale come quello dritto */
function piano(t){ return String(t || "").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[‘’]/g,"'"); }
/* icona grande (scheda) e copia piccola (elenco) */
function icona(n, piccola){ return BASE + "beh/" + (piccola ? "p/" : "") + slug(n) + ".webp"; }
function iniziali(n){ return n.replace(/[^A-Za-zÀ-ÿ ]/g,"").split(/\s+/).map(function(w){ return w[0] || ""; }).join("").slice(0,2).toUpperCase(); }
function rar(r){ return '<span class="rar r-' + piano(r).replace(/\s+/g,"-") + '">' + esc(r) + '</span>'; }

/* scarica insieme gli script del sito della campagna; async=false li fa girare nell'ordine dell'elenco */
function carica(fine){
  var fatti = 0;
  FILE.forEach(function(f){
    var s = document.createElement("script");
    s.async = false; s.src = BASE + f;
    s.onload = function(){ if(++fatti === FILE.length) fine(); };
    s.onerror = function(){ stato.textContent = "Non riesco a scaricare il bestiario dal sito della campagna. Controlla la connessione e ricarica la pagina."; };
    document.head.appendChild(s);
  });
}

/* ---------- catalogo ---------- */
function prepara(){
  /* BD e tcjBehScheda arrivano dal sito della campagna */
  tutti = BD.map(function(b, i){
    var S = typeof tcjBehScheda === "function" ? tcjBehScheda(b.n) : null;
    var parti = S ? S.parti : [], ucc = S ? S.uccisione : [];
    return {
      i:i, n:b.n, a:b.a, c:b.c, S:S, taglia:S ? S.taglia : "",
      chiave: piano(b.n),
      materiali: parti.map(function(p){ return { dove:p.l, cosa:p.loot, k:piano(p.loot + " " + p.l) }; })
        .concat(ucc.map(function(u){ return { dove:"abbattendolo", cosa:u.m, k:piano(u.m) }; }))
    };
  });
  var sel = $("taglia");
  TAGLIE.forEach(function(t){ if(tutti.some(function(b){ return b.taglia === t; })){ var o = document.createElement("option"); o.value = t; o.textContent = "Taglia " + t.toLowerCase(); sel.appendChild(o); } });

  griglia.innerHTML = tutti.map(function(b){
    return '<div class="carta" data-i="' + b.i + '" tabindex="0" role="button" aria-haspopup="dialog" style="--ae:var(--' + b.a + ')">' +
      '<div class="ic"><img loading="lazy" decoding="async" alt="" src="' + icona(b.n, true) + '"><span class="ini">' + iniziali(b.n) + '</span></div>' +
      '<div class="nm">' + esc(b.n) + '</div>' +
      '<div class="mt"><b>' + AI[b.a] + ' ' + esc(b.a) + '</b> · ' + esc(CAT[b.c] || b.c) + '</div>' +
      '<div class="trov" hidden></div></div>';
  }).join("");
  griglia.querySelectorAll("img").forEach(function(im){
    im.onload = function(){ im.classList.add("ok"); };
    /* se manca la copia piccola prova quella grande, se manca anche quella restano le iniziali */
    im.onerror = function(){ if(im.src.indexOf("/beh/p/") > 0) im.src = im.src.replace("/beh/p/", "/beh/"); else im.remove(); };
  });
  stato.hidden = true;
  leggiIndirizzo();
  applica();
  var b = dalNome(); if(b) apri(b.i, null, true);
}

/* ---------- ricerca e filtri ---------- */
/* ogni parola conta per conto suo («boreus corno»): quelle che non sono nel nome devono stare tutte nella stessa parte o materiale.
   «di», «della», «la»… si saltano, così «corno di boreus» vale come «corno boreus» */
var CORTE = /^(di|del|dello|della|dei|degli|delle|da|il|lo|la|i|gli|le|e|con)$/;
function parole(){
  var P = piano(cerca.value).split(/\s+/).filter(Boolean), vere = P.filter(function(p){ return !CORTE.test(p); });
  return vere.length ? vere : P;
}
function resto(b, P){ return P.filter(function(p){ return b.chiave.indexOf(p) < 0; }); }
function contiene(k, R){ return R.every(function(p){ return k.indexOf(p) >= 0; }); }

function applica(){
  var P = parole(), n = 0;
  griglia.querySelectorAll(".carta").forEach(function(c){
    var b = tutti[+c.dataset.i], ok = true, trov = c.querySelector(".trov");
    if(filtro.ae && b.a !== filtro.ae) ok = false;
    if(filtro.cat && b.c !== filtro.cat) ok = false;
    if(filtro.taglia && b.taglia !== filtro.taglia) ok = false;
    var frase = "", R = ok ? resto(b, P) : [];
    if(R.length){
      /* non è (solo) il nome: cerca tra parti e materiali, e dice dove si trova */
      var m = b.materiali.filter(function(x){ return contiene(x.k, R); });
      if(m.length) frase = m.slice(0,2).map(function(x){ return "↳ " + esc(x.cosa) + (x.dove === "abbattendolo" ? " (abbattendolo)" : " · " + esc(x.dove)); }).join("<br>") + (m.length > 2 ? "<br>…" : "");
      else ok = false;
    }
    trov.innerHTML = frase; trov.hidden = !frase;
    c.classList.toggle("nasc", !ok);
    if(ok) n++;
  });
  $("conta").textContent = n + " Behemoth";
  $("vuoto").hidden = n > 0;
}
/* dopo una ricerca o un filtro si riparte dal primo risultato */
function cambia(){
  applica(); scriviIndirizzo();
  var inizio = griglia.offsetTop - $("cima").offsetHeight - $("scelte").offsetHeight - 20;
  if(scrollY > inizio) scrollTo(0, inizio);
}

document.querySelectorAll(".ch").forEach(function(b){
  b.addEventListener("click", function(){ clicca(b.dataset.f, b.dataset.v); cambia(); });
});
$("taglia").addEventListener("change", function(e){ filtro.taglia = e.target.value; cambia(); });
var attesa; cerca.addEventListener("input", function(){ clearTimeout(attesa); attesa = setTimeout(cambia, 120); });
function clicca(f, v){ filtro[f] = v; document.querySelectorAll('.ch[data-f="' + f + '"]').forEach(function(x){ x.classList.toggle("on", x.dataset.v === v); }); }

/* scorrendo in giù resta solo la ricerca, scorrendo in su tornano i filtri */
(function(){
  var m = document.querySelector("main"), f = $("scelte"), prima = 0;
  function nascondi(si){ m.classList.toggle("giu", si); }
  addEventListener("scroll", function(){
    var y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight)), d = y - prima;
    if(Math.abs(d) < 8) return;   /* piccoli movimenti del dito */
    prima = y;
    /* si nascondono solo quando il loro posto nella pagina è già passato, così non resta un buco */
    nascondi(d > 0 && y > griglia.offsetTop - $("cima").offsetHeight && !f.contains(document.activeElement));
  }, { passive:true });
  f.addEventListener("focusin", function(){ nascondi(false); });
})();

/* ---------- indirizzo ---------- */
/* filtri e scheda aperta restano nell'indirizzo: si può mandare un link a un Behemoth preciso */
function indirizzo(){
  var p = new URLSearchParams();
  if(q.get("base")) p.set("base", q.get("base"));
  if(filtro.ae) p.set("aether", filtro.ae);
  if(filtro.cat) p.set("cat", filtro.cat);
  if(filtro.taglia) p.set("taglia", filtro.taglia);
  if(cerca.value.trim()) p.set("cerca", cerca.value.trim());
  return location.pathname + (p.toString() ? "?" + p : "") + (aperta ? "#" + slug(tutti[lista[cur]].n) : "");
}
function scriviIndirizzo(){ history.replaceState(history.state, "", indirizzo()); }
function leggiIndirizzo(){
  if(q.get("aether")) clicca("ae", q.get("aether"));
  if(q.get("cat")) clicca("cat", q.get("cat"));
  if(q.get("taglia")){ filtro.taglia = q.get("taglia"); $("taglia").value = filtro.taglia; }
  if(q.get("cerca")) cerca.value = q.get("cerca");
}
/* il Behemoth scritto dopo il # (nessuno se non c'è) */
function dalNome(){
  var h = ""; try{ h = decodeURIComponent(location.hash.slice(1)); }catch(_){}
  return h ? tutti.filter(function(x){ return slug(x.n) === h; })[0] : null;
}

/* ---------- scheda ---------- */
function corpo(b){
  var S = b.S, h = "", R = resto(b, parole());
  if(!S) return '<p class="ucc">Scheda non ancora disponibile.</p>';
  function riga(k, dentro){ return '<li' + (R.length && contiene(piano(k), R) ? ' class="trovato"' : '') + '>' + dentro + '</li>'; }
  /* solo i nomi delle abilità: cosa fanno lo si scopre combattendo */
  var ab = S.attacchi.map(function(a){ return '<li>' + esc(a.n) + '</li>'; })
    .concat(S.speciali.map(function(a){ return '<li' + (a.finale ? ' class="fin"' : '') + '>' + esc(a.n) + '</li>'; }));
  if(ab.length) h += '<div class="sez"><h3>Abilità</h3><ul class="abil">' + ab.join("") + '</ul></div>';
  /* le parti danno materiali Comuni: la rarità si scrive solo se è un'altra */
  if(S.parti.length) h += '<div class="sez"><h3>Parti e bottino</h3><ul class="parti">' + S.parti.map(function(x){
    return riga(x.loot + " " + x.l, '<span class="pn">' + esc(x.l) + (x.q > 1 ? '<span class="pq">×' + x.q + '</span>' : '') + '</span>' +
      '<span class="pm">' + esc(x.loot) + (x.resa > 1 ? " ×" + x.resa : "") + (x.rar === "Comune" ? "" : rar(x.rar)) + '</span>');
  }).join("") + '</ul></div>';
  if(S.uccisione.length) h += '<div class="sez"><h3>Abbattendolo si ottiene</h3><ul class="parti uccise">' + S.uccisione.map(function(x){
    return riga(x.m, '<span class="pn">' + esc(x.m) + '</span><span class="pm">' + rar(x.r) + '</span>');
  }).join("") + '</ul></div>';
  return h;
}
function riempi(p){
  cur = (p + lista.length) % lista.length;
  var b = tutti[lista[cur]], sc = $("scheda"), im = $("s-img");
  sc.style.setProperty("--ae", "var(--" + b.a + ")");
  $("s-ruolo").textContent = (CAT[b.c] || b.c) + " · aether " + b.a;
  $("s-nome").textContent = b.n;
  $("s-tag").innerHTML = '<span class="tag" style="color:var(--' + b.a + ')">' + AI[b.a] + " " + esc(b.a) + '</span>' + (b.taglia ? '<span class="tag" style="color:var(--text2)">Taglia ' + esc(b.taglia.toLowerCase()) + '</span>' : "");
  $("s-ini").textContent = iniziali(b.n);
  $("s-corpo").innerHTML = corpo(b);
  $("pos").textContent = (cur + 1) + " / " + lista.length;
  im.classList.remove("ok"); im.alt = "Icona di " + b.n;
  im.onload = function(){ im.classList.add("ok"); };
  im.onerror = function(){ im.removeAttribute("src"); };
  im.src = icona(b.n);
  sc.scrollTop = 0;
}
function passa(d){
  riempi(cur + d); scriviIndirizzo();
  try{ if(!matchMedia("(prefers-reduced-motion: reduce)").matches) $("scheda").animate([{ opacity:.4, transform:"translateX(" + (d * 26) + "px)" }, { opacity:1, transform:"none" }], { duration:200, easing:"ease-out" }); }catch(_){}
}

/* Aprendo una scheda si aggiunge un passo alla cronologia: «indietro» (tasto del telefono o gesto) chiude la scheda invece di uscire dal sito.
   Chi arriva con un link diretto (#boreus) non ha quel passo: ✕ chiude e basta, «indietro» torna da dove veniva. */
var aperta = false, passo = false, spegni = 0, torno = false, dopo = null;
function mostra(){
  clearTimeout(spegni); aperta = true;
  ov.hidden = false; document.body.style.overflow = "hidden";
  requestAnimationFrame(function(){ if(aperta) ov.classList.add("on"); });
  $("chiudi").focus();
}
function nascondi(){
  if(!aperta) return;
  aperta = false; ov.classList.remove("on"); document.body.style.overflow = "";
  spegni = setTimeout(function(){ ov.hidden = true; }, 180);
  if(daDove) try{ daDove.focus({ preventScroll:true }); }catch(_){}
}
function apri(i, da, daIndirizzo){
  if(torno && !daIndirizzo){ dopo = [i, da]; return; }   /* la scheda di prima sta ancora tornando indietro: un attimo */
  lista = [].map.call(griglia.querySelectorAll(".carta:not(.nasc)"), function(c){ return +c.dataset.i; });
  var p = lista.indexOf(i); if(p < 0){ lista = [i]; p = 0; }
  daDove = da; riempi(p); mostra();
  if(daIndirizzo) passo = !!(history.state && history.state.scheda);
  else { passo = true; history.pushState({ scheda:1 }, "", indirizzo()); }
}
function chiudi(){
  if(!aperta) return;
  nascondi();
  if(!passo){ history.replaceState(null, "", indirizzo()); return; }
  passo = false; torno = true; history.back();
  setTimeout(tornato, 500);   /* se il browser non avvisa, non si resta fermi */
}
function tornato(){
  if(!torno) return;
  torno = false;
  if(dopo){ var x = dopo; dopo = null; apri(x[0], x[1]); }
}
addEventListener("popstate", function(){
  if(torno) return tornato();
  var b = dalNome();
  if(b) apri(b.i, daDove, true); else { passo = false; nascondi(); }
});
griglia.addEventListener("click", function(e){ var c = e.target.closest(".carta"); if(c) apri(+c.dataset.i, c); });
griglia.addEventListener("keydown", function(e){ var c = e.target.closest(".carta"); if(c && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); apri(+c.dataset.i, c); } });
$("chiudi").addEventListener("click", chiudi);
$("prec").addEventListener("click", function(){ passa(-1); });
$("succ").addEventListener("click", function(){ passa(1); });
ov.addEventListener("click", function(e){ if(e.target === ov) chiudi(); });
document.addEventListener("keydown", function(e){
  if(!aperta) return;
  if(e.key === "Escape") chiudi();
  else if(e.key === "ArrowRight") passa(1);
  else if(e.key === "ArrowLeft") passa(-1);
});
/* col dito: verso sinistra la scheda dopo, verso destra quella prima */
(function(){
  var x0 = 0, y0 = 0, t0 = 0, sc = $("scheda");
  sc.addEventListener("touchstart", function(e){ if(e.touches.length === 1){ x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); } }, { passive:true });
  sc.addEventListener("touchend", function(e){ var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if(Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - t0 < 900) passa(dx < 0 ? 1 : -1); }, { passive:true });
})();

carica(prepara);
})();
