# Spec Delta

## ADDED Requirements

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
