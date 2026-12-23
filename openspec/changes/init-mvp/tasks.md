# Tasks

## 1. Fondazioni

- [x] 1.1 Inizializzare React, Vite e Tailwind con configurazione per hosting statico; verificare build e avvio locale.
- [x] 1.2 Documentare configurazione locale, deploy gratuito, quote e diritti sui contenuti; verificare i comandi documentati.

## 2. Dati e accesso

- [x] 2.1 Creare migrazioni per le due tabelle canti collegate, libretti e associazioni ordinate; verificare vincoli e applicazione su Supabase remoto.
- [x] 2.2 Implementare salvataggio atomico e derivazione del solo testo dai frammenti di accordo; testare creazione, aggiornamento, formattazione e rollback.
- [x] 2.3 Configurare Auth su invito e RLS per archivio pubblico, libretti pubblicati e gestione riservata; testare richieste dirette anonime e autenticate, incluse bozze e scritture.
- [x] 2.4 Realizzare login email/password e gestione sessione con messaggi di errore; verificare accesso valido, rifiuto e uscita.
- [x] 2.5 Documentare progetto Supabase, inviti, variabili client e migrazioni senza esporre chiavi privilegiate; verificare la procedura.

## 3. Archivio e importazione

- [x] 3.1 Realizzare editor manuale con accordi, ritornelli e parti speciali; testare creazione, modifica e apertura della versione originale.
- [x] 3.2 Integrare `pdfjs-dist` client-side e selezione multipla/drag & drop; testare PDF validi, invalidi e pagine prive di testo.
- [x] 3.3 Implementare euristiche di separazione e rilevamento accordi italiani e anglosassoni, comprese parentesi quadre; testare esempi multipagina e falsi positivi.
- [x] 3.4 Creare revisione con correzione di testo, titolo, accordi e grassetto; testare importazione dei canti revisionati e delle versioni collegate.
- [x] 3.5 Segnalare possibili duplicati e richiedere scelta esplicita; testare importazione come nuovo canto ed esclusione.
- [x] 3.6 Gestire risultati parziali e nuovo tentativo senza duplicare i successi; testare errore di un salvataggio e ripresa.
- [x] 3.7 Documentare uso e limiti dell'importazione, incluso OCR assente; verificare che la procedura coincida con l'interfaccia.

## 4. Libretti e consultazione

- [x] 4.1 Realizzare creazione e modifica dei libretti con titolo su due righe, intestazione, gruppo e scelta delle versioni; testare salvataggio e riapertura.
- [x] 4.2 Implementare riordino drag & drop, numerazione e pubblicazione; testare persistenza, ordine e visibilità delle bozze.
- [x] 4.3 Creare home pubblica, archivio e lettore responsive con indice, ricerca, dimensioni testo e toggle accordi; testare mobile, tablet e desktop e i canti senza accordi.

## 5. Stampa ed esportazione

- [x] 5.1 Creare modello condiviso e layout di stampa A4 con copertina, corpo e indice finale a due colonne; verificare numerazione, stili e interruzioni delle strofe.
- [x] 5.2 Generare e scaricare direttamente il PDF nel browser; verificare contenuti, font, ordine, accordi e impaginazione rispetto alla stampa, inclusi accenti e contenuti lunghi.
- [x] 5.3 Collegare i pulsanti pubblici e mostrare gli errori di generazione; testare stampa, download e errore.
- [x] 5.4 Documentare stampa e download PDF; verificare che la procedura descritta sia riproducibile.

## 6. Operatività e integrazione

- [x] 6.1 Creare `.github/workflows/keep-alive.yml` con cron `0 3 */3 * *`, secrets richiesti e lettura REST reale; verificare configurazione e fallimento esplicito su risposta HTTP non valida.
- [x] 6.2 Documentare limiti del keep-alive, disattivazione dei cron e ripristino Supabase; verificare configurazione dei secrets senza esporli.
- [x] 6.3 Eseguire build e test end-to-end: accesso, importazione revisionata, composizione, pubblicazione, lettura, stampa e download; verificare il flusso su dispositivi di dimensioni diverse.
