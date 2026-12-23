# Proposal

## Why

L'esperienza attuale rende faticosi importazione ripetuta, consultazione dell'archivio e composizione dei libretti. Navigazione, identità visiva e protezione delle modifiche richiedono una revisione coerente su tutti i dispositivi.

## What Changes

- Separare chiaramente le aree pubbliche e di gestione, con identità grafica sobria ispirata al logo fornito.
- Rendere ricercabili e consultabili gli archivi; semplificare ricerca, selezione multipla e riordino dei canti nei libretti.
- Consentire di terminare una revisione PDF e avviare un nuovo import, proteggendo risultati incompleti e modifiche non salvate.
- Permettere ai gestori di eliminare definitivamente libretti salvati o pubblicati, previa conferma, senza cancellare i canti.
- Migliorare stati vuoti, caricamento, errori, accessibilità e uso mobile, preservando stampa e PDF.

## Capabilities

### New Capabilities

- `app-navigation`: navigazione responsive, identità condivisa e protezione del lavoro non salvato.

### Modified Capabilities

- `pdf-import`: conclusione della revisione e importazioni successive sicure.
- `song-catalog`: archivio di gestione ricercabile e accesso chiaro all'editor.
- `booklet-management`: composizione più rapida ed eliminazione confermata dei libretti.
- `public-reading`: archivio e consultazione pubblica più chiari.

## Impact

- Componenti React, stili, logo locale, test e documentazione; migrazione Supabase per una funzione autorizzata di eliminazione dei libretti.
- Fuori ambito: OCR, nuove funzioni di parsing, nuovi servizi, modifiche al layout di stampa/PDF, cancellazione dei canti e deploy o modifiche ai dati di produzione senza approvazione separata.
- La change `init-mvp` rimane aperta per il blocco di archiviazione; le sue specifiche principali sono già sincronizzate.
