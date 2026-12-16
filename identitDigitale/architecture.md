# Architettura — La Chiave Digitale

Guida divulgativa interattiva sull'identità digitale (SPID/CIE e accesso ai social) strutturata in **5 fasce contenutistiche** con interfaccia grafica ispirata ai desktop dei primi anni 2000 e **menu a schermo intero stile schermata di accesso Whistler**, progettata per **GitHub Pages** (percorsi relativi, nessun build step) con alta leggibilità per utenti medi e anziani su smartphone, tablet e PC.

## 1. Alberatura File

```text
identitDigitale/
├── architecture.md
├── index.html
├── css/
│   └── style.css
└── js/
    └── main.js
```

## 2. Design System stile classico (4 Temi, Tipografia e Accessibilità)

### Temi Commutabili (`data-theme` su `<html>`)

Tutti i colori sono governati da token CSS definiti in `:root` e sovrascritti per tema su `html[data-theme="..."]` con contrasti **WCAG AA+** su testi, pulsanti, schede e stati semantici Pro/Contro. Il tema attivo è salvato in `localStorage` (`chiave_digitale_theme`).

| Tema | `data-theme` | Sfondo Desktop (CSS puro) | Barra Titolo | Finestre / Pannelli | Accenti e Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Luna Blu** *(default)* | `luna-blue` | Foto `img/sfondo.webp` (cielo e collina), adattata con `cover` | `#0054E3` → `#245EDC` → `#3C81F3` (testo `#FFFFFF`) | Finestre `#ECE9D8`, pannelli `#FFFFFF`, testo `#141414` | Bottone Start verde (`#2E7D32` → `#388E3C` → `#4CAF50`), hover arancione (`#E59700`) |
| **Verde Oliva** | `olive-green` | Sfondo salvia/oliva caldo in CSS puro | Verde oliva scuro nella fascia testo (`#4F632E` → `#6D8242` → `#556832`, testo `#FFFFFF`) | Finestre `#F2F0E2`, pannelli `#FFFFFF`, testo `#1B2014` | Accento hover arancione caldo (`#D97706`) |
| **Argento** | `silver` | Sfondo grigio-azzurro perla in CSS puro | Argento metallizzato (`#EAECEF` → `#C6CBD6` → `#A6ADBD`) con **testo scuro** (`#141824`) | Finestre `#EFEFF3`, pannelli `#FFFFFF`, testo `#141824` | Massima leggibilità metallizzata, accento `#C97A00` |
| **Alto Contrasto** | `high-contrast` | Sfondo scuro `#0A0E14` | `#151B24` con bordo netto `#F5C542` (testo `#FFFFFF`) | Superfici `#151B24` / `#1E2633`, testo `#FFFFFF` / `#E2E8F0` | Bordi gialli ad alto contrasto `#F5C542`, Pro/Contro adattati su scuro |

### Tipografia ed Ergonomia

- **Titoli**: `--font-title: 'Trebuchet MS', Tahoma, Verdana, sans-serif;`
- **Corpo testo**: `--font-body: Tahoma, Verdana, 'Segoe UI', sans-serif;`
- **Scala ed ergonomia**:
  - `font-size` base `18px` (`1rem`) scalabile con `--font-scale` (`1` = 100%, `1.15` = 115%, `1.3` = 130% tramite `data-font-scale="0|1|2"` su `<html>`, persistita in `localStorage` sotto `chiave_digitale_font_level`).
  - Interlinea `1.6`, `overflow-x: clip`, zero blocco zoom nel viewport (`width=device-width, initial-scale=1.0`).
  - Target cliccabili minimi `>= 48x48px` su bottoni, voci Menu Start, schede taskbar e controlli popup.
  - Focus visibile ad alto contrasto (`3px solid var(--focus-ring)`).
  - Supporto completo `@media (prefers-reduced-motion: reduce)` (animazioni/transizioni disattivate, timeline `#timeline-line-fill` e `.timeline-item` già complete).

## 3. Componenti Riutilizzabili

- **`.frame`**: finestra classica con bordo 3D esterno/interno, barra titolo lucida (`.frame-titlebar`), icona (`.frame-icon`), titolo (`.frame-title`), controlli finestra (`.frame-controls` con pulsantini decorativi `_`, `□`, `×` marcati `aria-hidden="true"` sulle finestre informative, e sola chiusura `×` reale su `#settings-dialog`) e corpo responsive (`.frame-body`). Le 6 finestre informative si estendono a schermo intero (`width: 100%`, zero margini laterali) tramite `.ui-section-wrap > .frame` con contenuti centrati in `.frame-inner` (`max-width: 1120px`) e SVG con `preserveAspectRatio="xMidYMid meet"` e `height: auto`.
- **`.ui-btn`**: pulsante tridimensionale riconoscibile anche da fermo (bordo 3D, sfondo sfumato chiaro, riflesso/bordo arancione su `:hover` e stato `:active` incassato, altezza minima `48px`).

## 4. Shell Interattiva e Breakpoint Responsive (Mobile-First)

### Breakpoint

- **Mobile (`< 768px`)**: Taskbar fissa in basso con pulsante **SCOPRI DI PIÙ** a sinistra, **Impostazioni** nella system tray a destra e **schede-finestra** (`#taskbar-tabs`) a sola icona tematica SVG (`.nav-label` accessibile con `sr-only`, `aria-label` e `title`); layout contenuti a 1 colonna; Menu fullscreen con icona di sottofondo attenuata dietro l'elenco scorrevole ad alto contrasto.
- **Tablet (`>= 768px`)**: Taskbar su singola riga a icone centrate senza testo tagliato; il Menu fullscreen passa al layout Whistler a 2 colonne (stage icona a sinistra + divisore luminoso + opzioni a destra); griglie Pro/Contro e Miti a 2 colonne.
- **Desktop (`>= 1024px`)**: Taskbar con icone + etichette testuali affiancate senza overflow anche al 130%, finestre informative a tutta larghezza con area interna centrata `.frame-inner` (`max-width: 1120px`), Hero split a 2 colonne, Miti e Chiusura a 3 colonne.

### Componenti della Shell

1. **Taskbar fissa (`#site-header.ui-taskbar`)**:
   - `#start-toggle`: pulsante verde con label `SCOPRI DI PIÙ` (senza logo Microsoft).
   - `#taskbar-tabs`: schede-finestra delle sezioni (`#hero`, `#timeline`, `#comparison`, `#myths`, `#takeaways`) con icone SVG tematiche, `.nav-label` (`sr-only` sotto `1024px`) e sincronizzazione dallo **scroll-spy** (`law-focus` evidenzia la scheda `#comparison`).
   - `.ui-systray` / `#settings-toggle`: tasto dedicato **Impostazioni** con icona ingranaggio che apre il popup `#settings-dialog`.
   - `#reading-progress-bar` / `#reading-progress-fill`: barra di avanzamento lettura integrata sul bordo inferiore della taskbar.
   - `scroll-margin-top` dinamico (`--scroll-offset`) calcolato in `js/main.js` affinché nessun titolo venga mai coperto.
2. **Menu a schermo intero stile schermata di accesso Whistler (`#start-menu.whistler-menu`)**:
   - Aperto da `#start-toggle`: fasce blu in alto e in basso, benvenuto a sinistra, elenco di tutti gli argomenti a destra (una colonna su mobile).
   - `role="dialog"`, `aria-modal="true"`, focus trap; chiusura con `#start-close` o `Esc`.
3. **Finestra Popup `"Impostazioni · Schermo e Testo"` (`#settings-backdrop` / `#settings-dialog.frame`)**:
   - Mantiene dimensione fissa compatta (`max-width: 540px`); barra del titolo con sola `×` rossa centrata (`#settings-close`, rimossi `_` e `□`).
   - Aperta da `#settings-toggle` o `#start-open-settings`; chiusa via `#settings-close` (`×`), `#settings-close-footer` (`Chiudi`), tasto `Esc` o clic esterno sul backdrop.
   - Contiene: (1) bottoni grandi **`A-`** (`#font-decrease`) e **`A+`** (`#font-increase`) con indicatore `#font-size-value` (`100%`, `115%`, `130%`) e annuncio `#font-size-status` (`aria-live="polite"`); (2) selettore dei **4 temi** (`.theme-option[data-theme-choice]`) con `aria-pressed` e annuncio `#theme-status` (`aria-live="polite"`).
4. **Footer barra di stato (`#site-footer.ui-statusbar`)**:
   - Riquadri incassati stile barra di stato ad alto contrasto con la riga CI/CD invariata: `Aggiornato il __DATA__ · Commit __COMMIT__`.
   - Piena conformità `html-validate` (`type="button"` su ogni `<button>`, gerarchia `h1 -> h2 -> h3`, nessun whitespace finale).

## 5. ID, Classi e Attributi `data-*` (`index.html` ↔ `js/main.js`)

### Shell, Taskbar, Menu Start e Impostazioni
- `html[data-theme="luna-blue|olive-green|silver|high-contrast"]`, `html[data-font-scale="0|1|2"]`.
- `#site-header`, `#start-toggle`, `#taskbar-tabs`, `#settings-toggle`, `#reading-progress-bar`, `#reading-progress-fill`.
- `#start-menu`, `#start-close`, `#start-open-settings`, `.whistler-option` (`data-section`), `.whistler-welcome`, `.whistler-band`.
- `#settings-backdrop`, `#settings-dialog`, `#settings-close`, `#settings-close-footer`, `#font-decrease`, `#font-increase`, `#font-size-value`, `#font-size-status`, `.theme-option` (`data-theme-choice`, `aria-pressed`), `#theme-status`.

### Fasce Contenutistiche 1–5
- **Fascia 1 — Hero Finestra ("Benvenuti · Identità Digitale") & Pass Prima/Dopo**: `#hero`, `.frame-hero.win-animate`, `#digital-pass` (`data-state="before|after"`), `#pass-tab-before`, `#pass-tab-after`, `#pass-progress-track` (barra a 10 blocchetti verdi `.ui-led-block`), `#pass-before`, `#pass-after`.
- **Fascia 2 — Linea del Tempo Finestra ("Come funziona · Procedura guidata")**: `#timeline`, `.frame-wizard.win-animate`, `#timeline-track`, `#timeline-rail`, `#timeline-line-fill`, `.timeline-item` (`data-moment="1|2|3"`, `.is-visible`), nodi `1-2-3` saldati al percorso senza spazi vuoti laterali.
- **Fascia 3 — Pro vs Contro Finestra ("Confronto · Proprietà di Sistema") & Avviso di Sistema Legge n. 215**: `#comparison`, `.frame-props.win-animate`, `.ui-tabs-bar` / `.ui-tab` (`Vedi insieme`, `Vantaggi (Pro)`, `Attenzioni (Contro)` con `data-filter="all|pro|contro"`, `aria-pressed`, `.is-active`), `.ui-tab-sheet`, `#comparison-grid` (`data-active-filter="all|pro|contro"`, layout responsive zero-buchi), **3 PRO + 3 CONTRO** completi dal documento sorgente con cassetti `.example-toggle`/`.example-box` (`example-1`..`example-6`) e forte risalto visivo sulle card Contro; seguito da `#law-focus` (`.frame-warning.win-animate`, `.ui-warning-panel`, `.ui-warning-tri`, obiettivi `#ddl-goals` apribili, citazione Wikipedia e riquadro finale `.ui-law-verdict`).
- **Fascia 4 — Finestra ("Verifica di Sistema · Si dice che… / Com'è davvero")**: `#myths`, `.frame-myths.win-animate`, 3 schede complete `.myth-card` (`data-myth="1|2|3"`) con contenuti integrali dal PDF, numero `01/02/03`, `.myth-toggle` (`.ui-btn`, `aria-expanded`, `aria-controls`), `.myth-panel` (`hidden`) con micro-animazione di svelamento e `.myth-close` (`.ui-btn`).
- **Fascia 5 — Finestra di Dialogo Finale ("Prima del prossimo clic") & Footer CI/CD**: `#takeaways`, `.frame-final.win-animate`, `.ui-security-dialog` centrale con domanda clou e icona sicurezza `.ui-security-icon`, 3 riquadri di uguale altezza `.takeaway-item` (`data-takeaway="1|2|3"`) completi dal PDF (nessun testo segnaposto residuo), `#back-to-top`, `#site-footer`, `#build-date` (`__DATA__`), `#build-commit` (`__COMMIT__`).
