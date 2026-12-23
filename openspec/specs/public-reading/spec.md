# public-reading Specification

## Purpose

Consentire la consultazione pubblica dell'archivio e la lettura digitale dei libretti pubblicati.

## Requirements

### Requirement: Accesso pubblico
Il sistema MUST mostrare senza login la lista dei libretti pubblicati e consentire la consultazione dell'archivio generale.

#### Scenario: Visitatore anonimo
- **WHEN** un visitatore apre la home
- **THEN** vede i libretti pubblicati e può accedere all'archivio dei canti.

### Requirement: Lettore responsive
Il sistema MUST fornire un lettore utilizzabile su mobile, tablet e PC con indice cliccabile, ricerca rapida e controlli della dimensione del testo.

#### Scenario: Ricerca e navigazione
- **WHEN** il visitatore cerca o seleziona un canto nell'indice
- **THEN** può raggiungere il canto corrispondente e modificare la dimensione del testo.

### Requirement: Visibilità degli accordi
Il lettore MUST consentire di mostrare o nascondere gli accordi delle versioni con accordi selezionate nel libretto; i canti selezionati solo testo rimangono senza accordi.

#### Scenario: Nascondere gli accordi
- **WHEN** il visitatore disattiva gli accordi
- **THEN** vede i testi senza accordi mantenendo ordine e formattazione dei canti.

#### Scenario: Canto privo di accordi
- **WHEN** il visitatore attiva gli accordi per un canto disponibile solo come testo
- **THEN** il testo rimane leggibile senza accordi aggiunti.

### Requirement: Azioni di stampa e download
La vista pubblica del libretto MUST offrire le azioni «Scarica PDF» e «Stampa Libretto».

#### Scenario: Azione scelta dal visitatore
- **WHEN** il visitatore seleziona una delle due azioni
- **THEN** il sistema avvia rispettivamente il download PDF diretto o la stampa del libretto.

### Requirement: Consultazione chiara dell'archivio pubblico
Il sistema MUST rendere ricercabile l'archivio pubblico per titolo e distinguere risultati, assenza di risultati, caricamento ed errori.

#### Scenario: Ricerca pubblica
- **WHEN** un visitatore cerca parte del titolo di un canto
- **THEN** vede i risultati corrispondenti e può consultarli senza autenticazione.

#### Scenario: Nessuna corrispondenza pubblica
- **WHEN** la ricerca non trova canti
- **THEN** il visitatore riceve un'indicazione chiara senza confonderla con un errore.

### Requirement: Navigazione del lettore
Il sistema MUST presentare indice, ricerca e azioni di lettura in modo utilizzabile sui diversi dispositivi senza alterare il contenuto stampato o esportato.

#### Scenario: Esportazione dopo una ricerca
- **WHEN** il visitatore filtra i canti nel lettore e scarica o stampa il libretto
- **THEN** stampa e PDF contengono l'intero libretto nell'ordine salvato.
