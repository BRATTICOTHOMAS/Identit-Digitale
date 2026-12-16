# La Chiave Digitale
Guida interattiva su identità digitale, SPID e CIE, per capire a chi consegniamo i nostri dati.
**Sito:** <https://bratticothomas.github.io/Identit-Digitale/>

## Scelte comunicative (Educazione Civica)
- **Target e tono:** utente medio e lettori anziani; linguaggio semplice, su telefono, tablet e PC.
- **Messaggio:** consapevolezza su dati personali, privacy e controllo online.
- **Stile:** computer dei primi anni 2000, con 4 temi e testo ridimensionabile.

## Struttura e interazioni
- **Percorso:** Inizio → Come funziona → Pro e Contro → Legge n. 215 → Si dice che… → Da ricordare.
- **Navigazione:** finestre da ridurre, ingrandire o chiudere; "Scopri di più" apre il menu in stile Whistler.

## Pipeline GitHub Actions (TPSIT)
A ogni push su `main`, `pages-publish.yaml` esegue in ordine; un errore ferma il deploy (salvo il punto 9):
1. `checkout`: scarica il repository, senza cui non si può controllare nulla.
2. `Lorem ipsum`: blocca i testi segnaposto rimasti nei file HTML.
3. `Check Image`: blocca le immagini `.webp` troppo pesanti (limite 500 KB).
4. `Reduction size of HTML`: `html-minifier-terser` fallisce se non riesce a leggere l'HTML (non salva il risultato).
5. `Validate CSS`: `csstree-validator` blocca errori in `style.css`.
6. `Check index.html` e `non-empty`: la pagina principale deve esistere e non essere vuota.
7. `List files`: elenca nel log i file da pubblicare.
8. `Check page title`: richiede il tag `<title>`.
9. `lychee`: segnala i link rotti ma non blocca (`fail: false`).
10. `upload-pages-artifact` e `deploy-pages`: impacchettano `identitDigitale/` e la pubblicano.

## Uso dell'IA
**Strumenti:** Gemini, Google Antigravity, Claude Code.
**Prompt principali:** interfaccia in stile primi anni 2000, contenuti verificati, audit di accessibilità e validazione HTML.
