# Tasks

## 1. Identità e navigazione

- [x] 1.1 Integrare il logo fornito e una palette condivisa sobria; verificare resa e contrasto su mobile e desktop.
- [x] 1.2 Separare navigazione pubblica e sezioni di gestione; verificare percorsi, focus e funzionamento da tastiera.
- [x] 1.3 Proteggere bozze, revisioni e operazioni in corso durante navigazione, uscita e ricarica; verificare conferma, annullamento e blocco delle azioni incompatibili.

## 2. Importazione PDF

- [x] 2.1 Aggiungere conclusione della revisione e nuovo import; verificare reset dopo successo e conferma con proposte, errori o esiti incerti.
- [x] 2.2 Preservare esclusioni, scelte collettive limitate ai duplicati senza scelta e retry idempotente; verificare con test su dati sintetici e salvataggi parziali.

## 3. Archivio canti

- [x] 3.1 Realizzare ricerca e accesso esplicito all'editor di gestione; verificare risultati, nessuna corrispondenza, errore e protezione delle modifiche.
- [x] 3.2 Migliorare ricerca e consultazione pubblica; verificare stati vuoti e accesso anonimo su mobile e desktop.

## 4. Libretti

- [x] 4.1 Realizzare selezione multipla ricercabile, versioni per occorrenza e riordino accessibile; verificare aggiunta multipla, ripetizioni, salvataggio e numerazione.
- [x] 4.1a Creare una migrazione locale con funzione dedicata di eliminazione autenticata, lasciando vietate le modifiche dirette alle tabelle; verificare il risultato con test locali.
- [x] 4.2 Aggiungere eliminazione definitiva con conferma contestuale; verificare bozza e pubblicato, annullamento, errore, esito incerto e conservazione dei canti usando dati sintetici e API simulate.
- [x] 4.3 Verificare che l'eliminazione non autorizzata sia rifiutata con test locali delle autorizzazioni, senza scrivere sulla produzione.
- [x] 4.4 Migliorare indice e controlli del lettore; verificare che una ricerca non cambi il libretto completo stampato o scaricato.

## 5. Integrazione

- [x] 5.1 Verificare ricerca e selezione su archivi oltre i limiti di caricamento del servizio e segnalare eventuali errori esplicitamente.
- [x] 5.2 Aggiornare la documentazione d'uso per navigazione, importazione ripetuta, selezione ed eliminazione; verificare che rispecchi i flussi.
- [x] 5.3 Eseguire i test pertinenti e la build; verificare visivamente flussi, tastiera, stampa e PDF con dati sintetici su mobile, tablet e desktop.

## Workflow follow-up

- Rivedere la change completata rispetto alle specifiche e archiviare quando le verifiche e le condizioni del workflow sono soddisfatte.
- Richiedere approvazione separata prima di eventuale deploy o modifiche ai dati di produzione.
