# Proposal

## Why

L'estrazione lineare può spezzare gli accordi e perdere la loro posizione sui versi. Serve correggere visivamente gli allineamenti sia durante l'importazione sia nell'archivio.

## What Changes

- Ricostruire righe e accordi dalle coordinate PDF e associare gli accordi alle sillabe; i ritornelli restano marcabili manualmente.
- Aggiungere un editor condiviso per posizionare e modificare gli accordi, con vista raw del sottoinsieme ChordPro `[accordo]testo`.
- Generare atomicamente la versione solo testo normalizzando automaticamente le sillabazioni come `men - ti`.
- **BREAKING, operazione una tantum richiesta:** prima dell'implementazione eliminare interamente i canti attualmente provvisti di versione con accordi, incluse le versioni solo testo e le occorrenze nei libretti. L'utente dispone già di un backup e richiede di non crearne altri né eseguire un inventario.
- Fuori ambito: riconoscimento automatico dei ritornelli, OCR, ChordPro completo con direttive/metadati e servizi di parsing esterni.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `pdf-import`: estrazione spaziale, riconoscimento e revisione dell'allineamento.
- `song-catalog`: editor visuale e raw, sincronizzazione delle versioni.

## Impact

Parser PDF client-side, editor React, conversione ChordPro/modello JSON, revisione e gestione archivio, RPC Supabase, test e documentazione. L'eliminazione richiesta modifica anche i libretti pubblicati interessati.
