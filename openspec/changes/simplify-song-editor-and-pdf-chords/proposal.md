# Proposal

## Why

L'editor richiede un controllo per ogni riga e frammento. Nei PDF forniti il parser scambia accordi maiuscoli per titoli e suddivide impropriamente singoli canti.

## What Changes

- Scrivere e incollare un canto in un editor continuo, con azioni semplici per formattazione e correzione degli accordi visibili.
- Usare lo stesso editor nella revisione PDF; preservare contenuto, sezioni e accordi esistenti.
- Migliorare estrazione e riconoscimento euristico di titoli e accordi, evidenziando i casi dubbi prima dell'importazione.
- Offrire la scelta tra un canto per PDF e suddivisione automatica del libretto.
- Verificare i sei PDF forniti localmente e coprire i casi con esempi sintetici.
- Fuori ambito: OCR, servizi a pagamento, caricamento dei PDF su server e modifica massiva dei canti già salvati.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `song-catalog`: editor continuo e modifica sicura dei canti esistenti.
- `pdf-import`: individuazione degli accordi e correzione delle proposte.

## Impact

Frontend React, estrazione `pdfjs-dist`, modello di editing, revisione PDF, test e documentazione; nessuna migrazione prevista per il formato persistito.
