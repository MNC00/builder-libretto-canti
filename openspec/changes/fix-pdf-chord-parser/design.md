# Design

## Context

Vedi proposta. `pdfLines.js` oggi ricostruisce righe in ordine di estrazione; `pdfSongs.js` conserva frammenti di accordi anche su righe separate. Il DB usa JSON strutturato per sezioni, righe e frammenti; `salva_canto` e `importa_canto` generano già atomicamente la versione derivata.

## Goals / Non-Goals

**Goals:** associazione correggibile accordo/carattere; compatibilità con JSON, modalità di importazione e flussi di revisione esistenti; anteprima coerente con il salvataggio.

**Non-Goals:** coordinate perfette nei PDF senza informazioni sufficienti; OCR; supporto di tutte le direttive ChordPro; modifiche grafiche non necessarie a lettore e stampa.

## Decisions

- **Operazione una tantum prima del codice:** l'utente dispone già di un backup e richiede di non creare backup né inventario. Cancellare i canti con record in `canti_con_accordi` usando il percorso di eliminazione autorizzato che aggiorna i libretti. Verificare esiti e rinumerazione, fermandosi su errori. Nessuna cancellazione in migrazioni, deploy o esecuzioni automatiche.
- **Coordinate:** usare `transform[4]` e `[5]`, `width` e dimensioni; normalizzare le coordinate della pagina e applicare il clustering Y con tolleranza ≤3 px alla scala di riferimento, quindi ordinare per X. Conservare separazione delle colonne, pagine e strofe; unire frammenti ravvicinati solo quando compatibili con un accordo. Numeri isolati in fondo e URL marginali sono esclusi; testo incerto resta recuperabile. Alternativa: ordine dei soli item, insufficiente per colonne e frammenti.
- **Classificazione:** almeno l'80% dei token deve rispettare, senza distinzione di maiuscole, `^(DO|RE|MI|FA|SOL|LA|SI|C|D|E|F|G|A|B)[#b]?(m|-|maj|min|dim|aug|sus|add)?[0-9]*(\/(DO|RE|MI|FA|SOL|LA|SI|C|D|E|F|G|A|B)[#b]?)?$`. Preservare anche le notazioni già supportate; token non riconosciuti e parole isolate ambigue non vengono eliminati e producono un avviso. Proteggere titoli, versi e modalità libretto/canto singolo.
- **Allineamento:** per ogni accordo associare X al carattere più vicino del verso successivo tramite coordinate e larghezze dei frammenti; interpolare quando mancano metriche per carattere e segnalare l'incertezza. Non associare versi attraverso colonne, titoli o pagine senza evidenza. I ritornelli si indicano manualmente nell'editor esistente.
- **Rappresentazione:** mantenere JSON canonico e RPC compatibili; adattatori reversibili per il sottoinsieme raw `[accordo]testo`, con escaping delle parentesi letterali e sezioni preservate separatamente. Rifiutare input non rappresentabili senza perdere la bozza. Convertire le vecchie righe di soli accordi in posizioni modificabili solo quando associazione e round-trip sono sicuri; altrimenti conservare e avvisare. Alternativa: memorizzare ChordPro completo nel DB, esclusa per compatibilità e perimetro.
- **Editor condiviso:** `ChordAlignmentEditor` riceve e aggiorna lo stesso modello in revisione e archivio; accordi sopra i caratteri, selezione, inserimento, rinomina, rimozione e movimento per carattere, anche da tastiera/touch. Gestire inizio/fine riga, più accordi nella stessa posizione, wrapping e ridimensionamento senza sovrapposizioni illeggibili o alterazioni della sequenza. Toggle visuale/raw e protezione bozze; anteprima solo testo.
- **Derivazione server:** continuare a rimuovere i frammenti tipizzati `accordo` invece di cancellare indiscriminatamente parentesi letterali con regex. Applicare automaticamente `lettere + spazi + trattino + spazi + lettere` → parole unite sulla sola versione derivata, anche tra frammenti di testo; preservare originale e tipi di sezione. Usare la stessa regola nell'anteprima. Aggiornare le RPC con autorizzazione e atomicità invariate; nessun servizio a pagamento.

## Risks / Trade-offs

- [Normalizzazione automatica altera trattini intenzionali] → scelta esplicita dell'utente; applicarla solo alla derivata e documentarla.
- [Coordinate o token ambigui] → conservare dati, avvisi e correzione manuale; verificare PDF rappresentativi senza copiarli nel repository.
- [Eliminazione definitiva e libretti pubblicati modificati] → l'utente dispone di un backup separato, non verificato in questa change; controllare esiti e integrità dopo l'operazione.
- [Formato raw incompleto o caratteri Unicode] → escaping, test di round-trip, limiti espliciti e blocco dei casi non rappresentabili.
- [Change precedente implementata ma non archiviata] → mantenere le sue funzionalità e riconciliare le delta spec prima dell'archiviazione. La normalizzazione automatica della derivata è un'eccezione intenzionale alla precedente conservazione invariata della versione solo testo al salvataggio.

## Migration Plan

Eseguire prima la rimozione richiesta secondo le indicazioni sopra, poi sviluppare e verificare il funzionamento negli ambienti già disponibili, senza allestirne di separati; applicare eventuali migrazioni RPC tramite workflow Supabase e distribuire. In caso di regressione ripristinare frontend/RPC compatibili e ricorrere al backup separato dell'utente per i dati eliminati; il rollback del codice da solo non li ripristina.
