# Design

## Context

Vedi proposta. L'archivio memorizza sezioni tipizzate, righe e frammenti testo/accordo; il salvataggio genera sul server la versione solo testo. `SongFields` è condiviso da archivio e revisione. Il parser attuale appiattisce posizione e spazi, tratta gli accordi italiani maiuscoli come potenziali titoli e perde i confini delle strofe.

## Goals / Non-Goals

**Goals:** editing accessibile e continuo; conversione reversibile con il modello corrente; riconoscimento euristico verificabile su esempi reali; conservazione del flusso di revisione e delle versioni derivate.

**Non-Goals:** nuova struttura DB, trascrizione musicale, ricostruzione perfetta dell'impaginazione originale o garanzie di riconoscimento universale.

## Decisions

- **Editor condiviso:** superficie continua per digitare/incollare e strumenti per applicare il tipo di sezione e classificare/correggere accordi su selezioni; accordi distinguibili e modificabili, anteprima senza accordi. Alternativa: mantenere campi per riga, esclusa per la complessità d'uso.
- **Modello canonico invariato:** convertire senza perdite tra editor e sezioni/righe/frammenti esistenti, preservando spazi, righe vuote, testo letterale tra parentesi e confini di sezione. Non reinterpretare silenziosamente testo esistente; se la conversione non è fedele, bloccare il salvataggio e mostrare l'errore. Mantenere RPC e generazione atomica delle versioni. Alternativa: un formato DB nuovo, escluso per compatibilità e migrazione.
- **Parser contestuale:** classificare accordi prima dei titoli, supportare maiuscole/minuscole italiane e inglesi e notazioni presenti negli esempi; usare posizione e contesto, separazione delle strofe e indizi tipografici quando disponibili. Conservare posizione relativa rispetto al testo, senza promettere coordinate perfette. Le euristiche incerte restano correggibili e segnalate; non eliminare testo dubbio. Alternativa: sola regex globale, troppo fragile.
- **Modalità di importazione:** un selettore per l'intera importazione distingue «un canto per PDF» da «libretto / suddivisione automatica», predefinita per mantenere il comportamento esistente. Nel primo caso un file leggibile produce al massimo una proposta, anche se multipagina; gli errori restano separati e il contenuto dubbio è rivedibile. Alternativa: affidarsi soltanto alle euristiche, meno prevedibile per i PDF singoli.
- **Verifica reale e sintetica:** analizzare localmente i sei PDF forniti come singoli canti, confrontando i risultati con gli originali, e creare test sintetici senza incorporare testi o PDF dell'utente nel repository. Misurare separazione, accordi, righe e parole mancanti; indicare esplicitamente eventuali limiti residui.
- **Sicurezza e costi:** il parsing rimane nel browser; non inviare PDF a servizi esterni né introdurre dipendenze/servizi a pagamento. Validare input e rendering senza eseguire HTML arbitrario; mantenere autenticazione, RPC e protezione delle bozze.

## Risks / Trade-offs

- [Parole come «La» possono sembrare accordi] → combinare contesto e correzione manuale; preservare e segnalare l'incertezza.
- [Coordinate, colonne o PDF scansionati limitano l'estrazione] → segnalare errori e incertezze; OCR escluso.
- [Conversione dell'editor può alterare dati esistenti] → test di round-trip, casi limite e blocco esplicito quando non rappresentabili.
- [Migliorare un layout può peggiorarne altri] → test di regressione su libretti multipagina, titoli numerati, false corrispondenze e i sei esempi.
- [Il piano Free limita risorse e dimensioni gestibili] → nessun servizio aggiuntivo; estrazione locale con errori espliciti, senza promettere limiti superiori.

## Migration Plan

Distribuire senza migrazioni: i dati esistenti restano nel formato corrente. Verificare anteprima, lettore e stampa/PDF; in caso di regressione ripristinare il frontend precedente senza riscrivere i dati.
