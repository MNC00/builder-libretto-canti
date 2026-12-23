# Design

## Context

Repository senza codice applicativo né specifiche esistenti. La proposta definisce funzionalità e confini; i servizi gratuiti hanno quote e disponibilità non garantita.

## Goals / Non-Goals

**Goals:** elaborazione locale dei PDF, autorizzazioni verificabili lato database, dati coerenti e output stampabile.

**Non-Goals:** OCR, backend proprietario, registrazione pubblica o garanzia di evitare la sospensione Supabase.

## Decisions

- **Client e distribuzione:** SPA React/Vite/Tailwind, hosting statico su Vercel o GitHub Pages; configurare routing e base path per l'host scelto. Alternativa: server applicativo, escluso per semplicità e costi.
- **Identità e permessi:** Supabase Auth email/password, registrazione pubblica disabilitata e utenti invitati o creati dall'amministratore. RLS concede letture pubbliche all'archivio e ai soli libretti pubblicati, incluse le relative associazioni; modifiche e letture delle bozze richiedono un membro autorizzato. Testare accessi diretti, non solo UI. La chiave anon/publishable è pubblica per definizione; mai esporre la service-role.
- **Modello:** `canti_solo_testo` contiene tutti i canti; `canti_con_accordi` contiene il solo originale dei canti con accordi, collegato 1:1 tramite chiave esterna. Il testo strutturato distingue strofe, ritornelli, parti speciali e frammenti di accordo dai testi, così la rimozione non altera le parole. Un'operazione autorizzata lato database salva atomicamente originale e derivato, generando quest'ultimo dai frammenti tipizzati. L'originale con accordi è l'unica fonte modificabile quando esiste; un canto senza accordi modifica direttamente il solo testo. Alternativa: due copie indipendenti, soggette a divergenza.
- **Libretti:** tabella libretti con stato bozza/pubblicato, due righe configurabili per il titolo e tabella delle associazioni con posizione e versione scelta. L'ordine salvato determina numerazione, lettore e stampa; il toggle nasconde gli accordi solo dove la versione scelta li contiene. Vincoli e transazioni evitano posizioni incoerenti.
- **Importazione:** `pdfjs-dist` estrae localmente testo e posizioni; un parser euristico propone titoli e accordi italiani/anglosassoni, inclusi accordi in parentesi quadre. Il rilevamento è modificabile in revisione; la UI segnala pagine senza testo, errori e potenziali duplicati per confronto esplicito. Ogni canto salvato usa la stessa operazione atomica dell'editor; successi e fallimenti sono distinti e riprovabili senza reinserire i successi. Alternativa: OCR o API esterna, esclusi.
- **Stampa e PDF:** un modello di presentazione comune alimenta CSS `@media print` e un generatore PDF client-side open-source con font incorporati e coordinate testuali, non una semplice chiamata alla finestra di stampa. Entrambi applicano A4, copertina, colonne, stili e indice delle specs; testare esplicitamente resa e paginazione su esempi reali. Una strofa più alta della colonna può proseguire senza perdita di contenuto. L'indice può occupare più pagine finali se necessario. Alternativa: solo «Salva come PDF» del browser, esclusa perché non è un download diretto.
- **Keep-alive:** workflow GitHub Actions con cron `0 3 */3 * *` e richiesta REST autenticata tramite `SUPABASE_URL` e `SUPABASE_ANON_KEY` a una lettura effettiva di tabella pubblica, per esempio `canti_solo_testo?select=id&limit=1`. Verificare risposta HTTP e configurazione senza stampare segreti; documentare la configurazione. Il cron segue i giorni del mese, non intervalli esatti di 72 ore.

## Risks / Trade-offs

- [Estrazione o riconoscimento errati] → Revisione manuale, segnalazione delle pagine non estraibili e nessuna rimozione silenziosa dei contenuti.
- [Motori di stampa e PDF differenti] → Modello comune e confronti di output, inclusi titoli lunghi, accenti, strofe e indici estesi.
- [Accesso non autorizzato o versioni incoerenti] → RLS, vincoli e scritture transazionali con test diretti per ruolo.
- [Pause o quote dei servizi] → Keep-alive best-effort, documentazione dei limiti e procedura manuale di ripristino; il cron può essere ritardato o disattivato e non garantisce di prevenire la pausa.
- [Diritti sui canti] → Documentare che chi pubblica deve verificare i diritti sui contenuti.

## Migration Plan

1. Creare progetto Supabase gratuito, applicare migrazioni e policy; configurare Auth e un utente autorizzato.
2. Configurare variabili pubbliche del client, secrets del workflow e hosting statico; distribuire e verificare accessi, stampa e PDF.
3. In caso di problemi ritirare il deploy o ripristinare la versione precedente; conservare ed esportare i dati prima di eventuali rollback delle migrazioni.
