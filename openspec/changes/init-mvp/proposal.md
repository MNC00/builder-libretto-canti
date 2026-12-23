# Proposal

## Why

Il gruppo ha bisogno di un archivio condiviso e di libretti consultabili e stampabili, recuperando i canti dai PDF esistenti senza servizi a consumo.

## What Changes

- Creare una web app pubblica responsive e una gestione protetta riservata agli invitati.
- Importare PDF nel browser con riconoscimento euristico, revisione e gestione dei possibili duplicati; consentire l'editing manuale.
- Conservare versioni collegate con e senza accordi; comporre, riordinare e pubblicare libretti.
- Offrire lettura digitale, stampa A4 e download diretto del PDF con impaginazione coerente.
- Predisporre deploy gratuito, configurazione Supabase e keep-alive best-effort.
- Fuori ambito: OCR, registrazione pubblica, servizi a pagamento e garanzie di disponibilità illimitata.

## Capabilities

### New Capabilities

- `management-access`: accesso su invito e autorizzazione alle operazioni di gestione.
- `song-catalog`: archivio canti, editor e versioni collegate con e senza accordi.
- `pdf-import`: estrazione, revisione e importazione massiva da PDF.
- `booklet-management`: composizione, ordinamento e pubblicazione dei libretti.
- `public-reading`: consultazione pubblica di archivio e libretti.
- `booklet-printing`: stampa e download PDF dei libretti.

### Modified Capabilities

Nessuna.

## Impact

Nuova app React/Vite/Tailwind, `pdfjs-dist`, generazione PDF client-side, Supabase Auth/Postgres/RLS, hosting statico e GitHub Actions. I piani gratuiti sono soggetti a quote e sospensione.
