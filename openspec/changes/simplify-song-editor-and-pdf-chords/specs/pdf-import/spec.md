# Spec Delta

## MODIFIED Requirements

### Requirement: Suddivisione e accordi euristici
Il sistema MUST proporre la separazione dei canti riconoscendo titoli maiuscoli o numerati e rilevare possibili accordi italiani e anglosassoni su righe dedicate o fra parentesi quadre, senza trattare una riga di accordi come titolo.

#### Scenario: Libretto con più canti
- **WHEN** un PDF testuale contiene più titoli maiuscoli o numerati e accordi come `Do`, `C`, `Rem`, `G7` o `[Do]`
- **THEN** il sistema propone canti separati e indica quelli con possibili accordi.

#### Scenario: Accordi maiuscoli
- **WHEN** una riga contiene accordi italiani come `DO SOL`, `SOL7` o `SIm`
- **THEN** il sistema propone gli accordi senza creare nuovi canti per quelle righe.

#### Scenario: Analisi incerta
- **WHEN** il sistema non può distinguere con sufficiente certezza un accordo da una parola o un titolo da altro testo
- **THEN** conserva il contenuto e segnala la proposta da controllare anziché scartarlo silenziosamente.

### Requirement: Revisione e conferma
Il sistema MUST mostrare card modificabili per correggere titolo, testo, formattazione dei ritornelli e rilevamento degli accordi prima di salvare, usando un editor continuo coerente con quello dell'archivio.

#### Scenario: Correzione prima dell'importazione
- **WHEN** il gestore corregge un canto proposto e seleziona «Importa Tutto»
- **THEN** viene salvata la versione revisionata con le versioni richieste dall'archivio.

#### Scenario: Correzione di una classificazione
- **WHEN** un frammento è stato interpretato erroneamente come accordo o testo
- **THEN** il gestore può correggerlo senza riscrivere l'intero canto.

## ADDED Requirements

### Requirement: Modalità di importazione
Il sistema MUST consentire al gestore di scegliere per ciascuna importazione tra un canto per PDF e suddivisione automatica del libretto; la suddivisione automatica MUST essere predefinita.

#### Scenario: PDF di canti singoli
- **WHEN** il gestore sceglie un canto per PDF e carica più file leggibili, anche multipagina
- **THEN** ogni file produce al massimo una proposta modificabile senza suddivisioni automatiche.

#### Scenario: Libretto multipagina
- **WHEN** il gestore usa la modalità automatica
- **THEN** il sistema propone la suddivisione dei canti e mantiene disponibili la revisione e le segnalazioni di incertezza.

### Requirement: Posizione e conservazione degli accordi
Il sistema MUST mantenere l'ordine del testo e la posizione relativa degli accordi rilevati rispetto ai versi nella proposta, e permettere di verificare la versione senza accordi prima del salvataggio.

#### Scenario: Accordi sopra i versi
- **WHEN** il PDF contiene accordi su righe sopra i versi
- **THEN** la revisione mostra accordi e versi nell'ordine e nella posizione relativa ricostruita senza unirli arbitrariamente.

#### Scenario: Controllo della versione solo testo
- **WHEN** il gestore nasconde gli accordi nella revisione
- **THEN** può verificare che le parole siano conservate senza accordi.
