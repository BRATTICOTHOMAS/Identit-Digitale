# La Chiave Digitale
Guida interattiva su identità digitale, SPID e CIE, per capire a chi consegniamo i nostri dati.
**Sito:** <https://bratticothomas.github.io/Identit-Digitale/>

## Scelte comunicative (Educazione Civica)
- **Target:** utente medio e lettori anziani, da smartphone, tablet o PC.
- **Messaggio:** consapevolezza su dati personali, privacy e controllo online.
- **Stile:** tono accessibile, interfaccia ispirata ai computer dei primi anni 2000, 4 temi e testo ridimensionabile.

## Struttura del sito
1. **Inizio** (Prima/Oggi) → 2. **Come funziona** (sicurezza, SPID, CIE) → 3. **Pro e Contro** (3 + 3)
→ **Legge n. 215** (approfondimento) → 4. **Si dice che…** (3 schede) → 5. **Da ricordare** (3 regole)

## Pipeline GitHub Actions (TPSIT)
A ogni push su `main` parte `pages-publish.yaml`; se uno step fallisce, i successivi non vengono eseguiti:
1. `actions/checkout@v4`: scarica il repository; senza i file non si può controllare né pubblicare.
2. `Check for leftover Lorem ipsum`: cerca "Lorem ipsum" nei file HTML; se lo trova blocca il deploy di testo provvisorio.
3. `actions/upload-pages-artifact@v4`: impacchetta `identitDigitale/`; senza artefatto non c'è nulla da pubblicare.
4. `actions/deploy-pages@v4`: pubblica su GitHub Pages; se fallisce, la nuova versione non va online.

## Uso dell'IA
**Strumenti:** Gemini, Google Antigravity, Claude Code.
**Prompt principali (sintesi):**
- Progettare un'interfaccia in stile primi anni 2000.
- Inserire contenuti verificati.
- Eseguire l'audit di accessibilità e la validazione HTML.
