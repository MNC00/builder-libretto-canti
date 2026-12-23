# Tasks

## 1. Operazione richiesta prima dell'implementazione

- [x] 1.1 Eliminare una sola volta i canti interi con accordi tramite il percorso autorizzato, senza inventario né nuovo backup come richiesto; fermarsi su errori e verificare assenza dei canti, rinumerazione e integrità dei libretti. Non inserire l'operazione nel deploy.

## 2. Parser PDF spaziale

- [x] 2.1 Ricostruire item per coordinate, clustering Y ≤3 px, ordinamento X, colonne e frammenti adiacenti; verificare soglia, `RE` + `7`, `MI-`, sovrastampe e ordine con test sintetici.
- [x] 2.2 Classificare righe con soglia ≥80%, mantenendo notazioni supportate, titoli, token dubbi e modalità di importazione; verificare soglie, alterazioni, falsi positivi e contenuto non scartato con test sintetici.
- [x] 2.3 Associare accordi a caratteri usando posizione/larghezza e filtrare elementi marginali; verificare più accordi, colonne, pagine e avvisi con test sintetici.
- [ ] 2.4 Verificare su PDF rappresentativi forniti allineamenti, testo e accordi; coprire i difetti con test mirati senza salvare PDF o testi reali nel repository.

## 3. Modello ed editor condiviso

- [x] 3.1 Creare conversioni reversibili tra JSON esistente e sottoinsieme raw ChordPro con escaping e sezioni; verificare round-trip, parentesi letterali, Unicode, accordi multipli, righe legacy e input non rappresentabili.
- [ ] 3.2 Implementare `ChordAlignmentEditor` con posizioni sopra i caratteri e controlli inserimento, spostamento, modifica e rimozione; verificare bordi, wrapping, tastiera e touch.
- [ ] 3.3 Integrare editor e toggle visuale/raw in revisione PDF e archivio, conservando bozze, duplicati, esclusioni, recupero errori e anteprima; verificare entrambi i flussi su mobile e desktop.
- [x] 3.4 Aggiornare le istruzioni d'uso per editor, sintassi supportata, avvisi e normalizzazione; verificare che descrivano i limiti e i controlli disponibili.

## 4. Versioni e integrazione

- [ ] 4.1 Aggiornare atomicamente la derivazione server e l'anteprima con la stessa normalizzazione delle sillabazioni; verificare importazione, modifica, testo tra frammenti, parentesi letterali, autorizzazioni e rollback con test mirati negli ambienti disponibili.
- [ ] 4.2 Verificare che lettore, stampa/PDF, libretti e canti non eliminati restino compatibili; eseguire test mirati, build e controlli di integrazione mobile/desktop.

## Workflow follow-up

- Riconciliare la change precedente `simplify-song-editor-and-pdf-chords` e la nuova eccezione sulla derivata prima di archiviare le specifiche.
