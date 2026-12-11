/* Bestiario · The Careless Journey
   I dati e le icone NON stanno qui: arrivano dal sito della campagna (repository careless-journey),
   così c'è una copia sola. Se cambi un Behemoth là, cambia anche qui.
   Per provare il sito sul computer: index.html?base=../careless-journey/ (cartella del sito accanto) */
(function(){
"use strict";
var q = new URLSearchParams(location.search);
var BASE = q.get("base") || "https://zzago-dm.github.io/careless-journey/";
/* file del sito della campagna che servono, nell'ordine giusto */
var FILE = ["dati/behemoth.js", "dati/plancia.js", "dati/behemoth-combattimento.js", "js/beh-scheda-dati.js"];
var ALIAS = { "Drask Tuonante": "drask_tonante" };
var CAT = { classico:"Classico", variante:"Variante", anomalo:"Anomalo", leggendario:"Leggendario", evoluto:"Evoluto", nuovo:"Nuova aggiunta" };
var AI = { glaciale:"❄", ardente:"🔥", folgorante:"⚡", terrestre:"🌍", radiante:"✨", oscuro:"🌑", neutro:"◆" };
var TAGLIE = ["Piccola", "Media", "Grande", "Leggendaria"];

var $ = function(id){ return document.getElementById(id); };
var griglia = $("griglia"), cerca = $("cerca"), stato = $("stato");
var tutti = [], filtro = { ae:"", cat:"", taglia:"" }, lista = [], cur = 0, daDove = null;

function esc(t){ var d = document.createElement("div"); d.textContent = t == null ? "" : String(t); return d.innerHTML; }
function slug(n){ return n.normalize("NFKD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,""); }
function piano(t){ return String(t || "").normalize("NFKD").replace(/[̀-ͯ]/g,"").toLowerCase(); }
function icona(n){ return BASE + "beh/" + (ALIAS[n] || slug(n)) + ".webp"; }
function iniziali(n){ return n.replace(/[^A-Za-zÀ-ÿ ]/g,"").split(/\s+/).map(function(w){ return w[0] || ""; }).join("").slice(0,2).toUpperCase(); }
function rarCls(r){ return "r-" + piano(r).replace(/\s+/g,"-"); }

/* carica gli script del sito della campagna uno dopo l'altro (le costanti restano condivise) */
function carica(i, fine){
  if(i >= FILE.length) return fine();
  var s = document.createElement("script");
  s.src = BASE + FILE[i] + "?o=" + Math.floor(Date.now() / 600000);   /* cambia ogni 10 minuti: niente copie vecchie */
  s.onload = function(){ carica(i + 1, fine); };
  s.onerror = function(){ stato.textContent = "Non riesco a scaricare il bestiario dal sito della campagna. Controlla la connessione e ricarica la pagina."; };
  document.head.appendChild(s);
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
      '<div class="ic"><img loading="lazy" decoding="async" alt="" src="' + icona(b.n) + '"><span class="ini">' + iniziali(b.n) + '</span></div>' +
      '<div class="nm">' + esc(b.n) + '</div>' +
      '<div class="mt"><b>' + AI[b.a] + ' ' + esc(b.a) + '</b> · ' + esc(CAT[b.c] || b.c) + '</div>' +
      '<div class="trov" hidden></div></div>';
  }).join("");
  griglia.querySelectorAll("img").forEach(function(im){
    im.onload = function(){ im.classList.add("ok"); };
    im.onerror = function(){ im.remove(); };
  });
  stato.hidden = true;
  leggiIndirizzo();
  applica();
  apriDaIndirizzo();
}

function applica(){
  var t = piano(cerca.value.trim()), n = 0;
  griglia.querySelectorAll(".carta").forEach(function(c){
    var b = tutti[+c.dataset.i], ok = true, trov = c.querySelector(".trov");
    if(filtro.ae && b.a !== filtro.ae) ok = false;
    if(filtro.cat && b.c !== filtro.cat) ok = false;
    if(filtro.taglia && b.taglia !== filtro.taglia) ok = false;
    var frase = "";
    if(ok && t){
      if(b.chiave.indexOf(t) < 0){
        /* non è il nome: cerca tra parti e materiali, e dice dove si trova */
        var m = b.materiali.filter(function(x){ return x.k.indexOf(t) >= 0; });
        if(m.length) frase = m.slice(0,2).map(function(x){ return "↳ " + x.cosa + (x.dove === "abbattendolo" ? " (abbattendolo)" : " · " + x.dove); }).join("<br>") + (m.length > 2 ? "<br>…" : "");
        else ok = false;
      }
    }
    trov.innerHTML = frase; trov.hidden = !frase;
    c.classList.toggle("nasc", !ok);
    if(ok) n++;
  });
  $("conta").textContent = n + (n === 1 ? " Behemoth" : " Behemoth");
  $("vuoto").hidden = n > 0;
}

document.querySelectorAll(".ch").forEach(function(b){
  b.addEventListener("click", function(){
    var f = b.dataset.f;
    filtro[f] = b.dataset.v;
    document.querySelectorAll('.ch[data-f="' + f + '"]').forEach(function(x){ x.classList.toggle("on", x === b); });
    applica(); scriviIndirizzo();
  });
});
$("taglia").addEventListener("change", function(e){ filtro.taglia = e.target.value; applica(); scriviIndirizzo(); });
var attesa; cerca.addEventListener("input", function(){ clearTimeout(attesa); attesa = setTimeout(function(){ applica(); scriviIndirizzo(); }, 120); });

/* filtri e scheda aperta restano nell'indirizzo: si può mandare un link a un Behemoth preciso */
function scriviIndirizzo(){
  var p = new URLSearchParams();
  if(q.get("base")) p.set("base", q.get("base"));
  if(filtro.ae) p.set("aether", filtro.ae);
  if(filtro.cat) p.set("cat", filtro.cat);
  if(filtro.taglia) p.set("taglia", filtro.taglia);
  if(cerca.value.trim()) p.set("cerca", cerca.value.trim());
  var h = !$("ov").hidden && lista.length ? "#" + slug(tutti[lista[cur]].n) : "";
  history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : "") + h);
}
function leggiIndirizzo(){
  if(q.get("aether")) clicca("ae", q.get("aether"));
  if(q.get("cat")) clicca("cat", q.get("cat"));
  if(q.get("taglia")){ filtro.taglia = q.get("taglia"); $("taglia").value = filtro.taglia; }
  if(q.get("cerca")) cerca.value = q.get("cerca");
}
function clicca(f, v){ filtro[f] = v; document.querySelectorAll('.ch[data-f="' + f + '"]').forEach(function(x){ x.classList.toggle("on", x.dataset.v === v); }); }
function apriDaIndirizzo(){
  var h = decodeURIComponent(location.hash.slice(1));
  if(!h) return;
  var b = tutti.filter(function(x){ return slug(x.n) === h; })[0];
  if(b) apri(b.i, null);
}

/* ---------- scheda ---------- */
function corpo(b){
  var S = b.S, h = "", t = piano(cerca.value.trim());
  if(!S) return '<p class="ucc">Scheda non ancora disponibile.</p>';
  /* solo i nomi delle abilità: cosa fanno lo si scopre combattendo */
  var ab = S.attacchi.map(function(a){ return '<li>' + esc(a.n) + '</li>'; })
    .concat(S.speciali.map(function(a){ return '<li' + (a.finale ? ' class="fin"' : '') + '>' + esc(a.n) + '</li>'; }));
  if(ab.length) h += '<div class="sez"><h3>Abilità</h3><ul class="abil">' + ab.join("") + '</ul></div>';
  if(S.parti.length) h += '<div class="sez"><h3>Parti e bottino</h3><ul class="parti">' + S.parti.map(function(x){
    var giusto = t && piano(x.loot + " " + x.l).indexOf(t) >= 0;
    return '<li' + (giusto ? ' class="trovato"' : '') + '><span class="pn">' + esc(x.l) + (x.q > 1 ? '<span class="pq">×' + x.q + '</span>' : '') + '</span>' +
      '<span class="pm">' + esc(x.loot) + (x.resa > 1 ? " ×" + x.resa : "") + '<span class="rar ' + rarCls(x.rar) + '">' + esc(x.rar) + '</span></span></li>';
  }).join("") + '</ul></div>';
  if(S.uccisione.length) h += '<div class="sez"><h3>Abbattendolo si ottiene</h3><ul class="parti">' + S.uccisione.map(function(x){
    return '<li><span class="pn">' + esc(x.m) + '</span><span class="pm"><span class="rar ' + rarCls(x.r) + '">' + esc(x.r) + '</span></span></li>';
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
  scriviIndirizzo();
}
function passa(d){
  riempi(cur + d);
  try{ if(!matchMedia("(prefers-reduced-motion: reduce)").matches) $("scheda").animate([{ opacity:.4, transform:"translateX(" + (d * 26) + "px)" }, { opacity:1, transform:"none" }], { duration:200, easing:"ease-out" }); }catch(_){}
}
function apri(i, da){
  lista = [].map.call(griglia.querySelectorAll(".carta:not(.nasc)"), function(c){ return +c.dataset.i; });
  var p = lista.indexOf(i); if(p < 0){ lista = [i]; p = 0; }
  daDove = da; riempi(p);
  var ov = $("ov"); ov.hidden = false; document.body.style.overflow = "hidden";
  requestAnimationFrame(function(){ ov.classList.add("on"); });
  scriviIndirizzo();
  $("chiudi").focus();
}
function chiudi(){
  var ov = $("ov"); ov.classList.remove("on");
  setTimeout(function(){ ov.hidden = true; scriviIndirizzo(); }, 180);
  document.body.style.overflow = "";
  if(daDove) try{ daDove.focus(); }catch(_){}
}
griglia.addEventListener("click", function(e){ var c = e.target.closest(".carta"); if(c) apri(+c.dataset.i, c); });
griglia.addEventListener("keydown", function(e){ var c = e.target.closest(".carta"); if(c && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); apri(+c.dataset.i, c); } });
$("chiudi").addEventListener("click", chiudi);
$("prec").addEventListener("click", function(){ passa(-1); });
$("succ").addEventListener("click", function(){ passa(1); });
$("ov").addEventListener("click", function(e){ if(e.target === $("ov")) chiudi(); });
document.addEventListener("keydown", function(e){
  if($("ov").hidden) return;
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

carica(0, prepara);
})();
