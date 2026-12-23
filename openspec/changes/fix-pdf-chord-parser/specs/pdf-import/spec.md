# Spec Delta

## MODIFIED Requirements

### Requirement: Suddivisione e accordi euristici
Il sistema MUST proporre la separazione dei canti riconoscendo titoli maiuscoli o numerati e rilevare possibili accordi italiani e anglosassoni su righe dedicate o fra parentesi quadre, senza trattare una riga di accordi come titolo, ricostruendo l'associazione degli accordi alle posizioni dei versi.

#### Scenario: Libretto con più canti
- **WHEN** un PDF testuale contiene più titoli maiuscoli o numerati e accordi come `Do`, `C`, `Rem`, `G7` o `[Do]`
- **THEN** il sistema propone canti separati e indica quelli con possibili accordi.

#### Scenario: Accordi frammentati e sopra il testo
- **WHEN** un accordo come `RE7` è suddiviso in frammenti adiacenti sopra una sillaba
- **THEN** la proposta lo ricompone e lo associa alla posizione della sillaba.

#### Scenario: Accordi maiuscoli
- **WHEN** una riga contiene accordi italiani come `DO SOL`, `SOL7` o `SIm`
- **THEN** il sistema propone gli accordi senza creare nuovi canti per quelle righe.

#### Scenario: Interpretazione incerta
- **WHEN** una riga o un'associazione sono ambigue
- **THEN** il sistema conserva il contenuto dubbio e segnala che occorre controllarlo.

### Requirement: Revisione e conferma
Il sistema MUST mostrare card modificabili per correggere titolo, testo, formattazione dei ritornelli, rilevamento e allineamento degli accordi prima di salvare, usando un editor continuo coerente con quello dell'archivio.

#### Scenario: Correzione prima dell'importazione
- **WHEN** il gestore corregge un canto proposto e seleziona «Importa Tutto»
- **THEN** viene salvata la versione revisionata con le versioni richieste dall'archivio.

#### Scenario: Revisione dell'allineamento
- **WHEN** il gestore sposta, inserisce, modifica o elimina un accordo nella revisione visuale
- **THEN** vede la nuova posizione sopra il testo e può salvarla con il canto.

#### Scenario: Correzione di una classificazione
- **WHEN** un frammento è stato interpretato erroneamente come accordo o testo
- **THEN** il gestore può correggerlo senza riscrivere l'intero canto.

## ADDED Requirements

### Requirement: Elementi marginali
Il sistema MUST escludere dalla proposta i numeri di pagina isolati nel piè di pagina e gli URL identificati come intestazioni o piè di pagina, mantenendo recuperabili gli elementi incerti.

#### Scenario: Numero di pagina e URL
- **WHEN** una pagina contiene un numero isolato in fondo o un URL marginale
- **THEN** tali elementi non sono aggiunti ai canti.

#### Scenario: Elemento dubbio
- **WHEN** un elemento potrebbe essere parte di un verso
- **THEN** il sistema lo conserva o lo rende recuperabile e segnala il dubbio.
