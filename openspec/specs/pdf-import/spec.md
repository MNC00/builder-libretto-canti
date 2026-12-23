# pdf-import Specification

## Purpose

Trasformare PDF testuali di canti o libretti in canti verificati prima del salvataggio.

## Requirements

### Requirement: Estrazione locale
Il sistema MUST accettare uno o più PDF tramite selezione o drag & drop ed estrarne il testo nel browser, senza caricare i file su un servizio di parsing.

#### Scenario: PDF senza testo estraibile
- **WHEN** un PDF o una sua pagina non contiene testo estraibile
- **THEN** il sistema segnala file e pagine interessati, senza dichiararli importati né eseguire OCR.

#### Scenario: File non valido
- **WHEN** un file non è un PDF leggibile o l'estrazione fallisce
- **THEN** il sistema segnala il file e l'errore, preservando gli altri risultati.

### Requirement: Suddivisione e accordi euristici
Il sistema MUST proporre la separazione dei canti riconoscendo titoli maiuscoli o numerati e rilevare possibili accordi italiani e anglosassoni su righe dedicate o fra parentesi quadre.

#### Scenario: Libretto con più canti
- **WHEN** un PDF testuale contiene più titoli maiuscoli o numerati e accordi come `Do`, `C`, `Rem`, `G7` o `[Do]`
- **THEN** il sistema propone canti separati e indica quelli con possibili accordi.

### Requirement: Revisione e conferma
Il sistema MUST mostrare card modificabili per correggere titolo, testo, formattazione dei ritornelli e rilevamento degli accordi prima di salvare.

#### Scenario: Correzione prima dell'importazione
- **WHEN** il gestore corregge un canto proposto e seleziona «Importa Tutto»
- **THEN** viene salvata la versione revisionata con le versioni richieste dall'archivio.

### Requirement: Revisione dei duplicati
Il sistema MUST segnalare i possibili duplicati e richiedere per ciascuno una scelta esplicita di importazione come nuovo canto oppure esclusione.

#### Scenario: Canto già presente
- **WHEN** un canto estratto risulta simile a uno esistente
- **THEN** il gestore vede il possibile duplicato e decide se importarlo o escluderlo prima della conferma.

### Requirement: Esito dell'importazione
Il sistema MUST distinguere canti salvati, esclusi e non salvati, mostrando gli errori senza perdere la revisione dei canti falliti.

#### Scenario: Salvataggio parziale
- **WHEN** alcuni canti non possono essere salvati
- **THEN** il sistema identifica i fallimenti e conserva i dati revisionati per un nuovo tentativo senza duplicare i successi.

### Requirement: Conclusione e nuova importazione
Il sistema MUST offrire un'azione esplicita per terminare una revisione PDF e avviare una nuova importazione.

#### Scenario: Revisione completata
- **WHEN** il gestore ha completato la revisione senza errori o esiti incerti e sceglie di importare altri PDF
- **THEN** la revisione si chiude senza una conferma superflua ed è possibile selezionare nuovi file.

#### Scenario: Revisione incompleta
- **WHEN** restano proposte da valutare, errori o esiti incerti e il gestore chiede di iniziare un nuovo import
- **THEN** il sistema richiede conferma prima di perdere la revisione e, se annullata, la conserva.

### Requirement: Gestione delle proposte importate
Il sistema MUST consentire di escludere e reincludere singole proposte non salvate e applicare scelte collettive ai soli duplicati senza scelta.

#### Scenario: Esclusione di una proposta errata
- **WHEN** il gestore esclude una proposta non salvata
- **THEN** questa non viene importata e può essere reinclusa prima del salvataggio.

#### Scenario: Scelta collettiva sui duplicati
- **WHEN** il gestore applica una scelta collettiva ai duplicati
- **THEN** le scelte individuali già effettuate non vengono sovrascritte.
