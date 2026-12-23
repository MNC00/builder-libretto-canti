# Proposal

## Why
- Ricerca rapida, gestione efficiente e consultazione musicale.

## What Changes
- Archivio: filtri, ricerca nel testo, alfabeto, ordinamento, badge e anteprima.
- Libretti: duplicazione in bozza, momenti per occorrenza, QR pubblico.
- Lettore: trasposizione temporanea e modalità leggio.
- Gestione: esportazione backup JSON completa.
- Fuori ambito: ripristino backup, modifica permanente della tonalità, QR delle bozze.

## Capabilities
### New Capabilities
- `data-backup`: esportazione JSON dei dati di gestione.

### Modified Capabilities
- `song-catalog`: navigazione e anteprima dell'archivio.
- `public-reading`: ricerca, QR, tonalità e leggio.
- `booklet-management`: duplicazione e momenti.
- `booklet-printing`: momenti in stampa e PDF.

## Impact
- React, CSS, modello libretto, generazione PDF e test.
- Supabase: migrazione e salvataggio dei momenti.
- Dipendenza client-side QR e lockfile; nessun servizio a pagamento.
