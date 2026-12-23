# Bestiario · The Careless Journey

Sito del bestiario della campagna: https://zzago-dm.github.io/bestiario/

I dati e le icone dei Behemoth non stanno qui: il sito li scarica dal sito della campagna (repository careless-journey, cartelle dati/, js/ e beh/). Si modificano solo lì.

- **Icone:** l'elenco usa le copie piccole di `beh/p/`, la scheda quelle grandi di `beh/`. Per un'icona nuova: `python3 strumenti/icone_behemoth.py` in careless-journey. Se la copia piccola manca, si vede quella grande.
- **Abilità:** si vedono solo i nomi, effetti secondari compresi (Lava, Colpi dei cloni…): cosa fanno lo si scopre combattendo.
- **Caratteri:** sono i file del sito completo, elencati in cima a `stile.css`.
- **Prove sul computer:** `index.html?base=../careless-journey/`, con le due cartelle una accanto all'altra.
- **Dopo una modifica** a `stile.css` o `bestiario.js`: alzare il numero dopo `?v=` in `index.html`.
