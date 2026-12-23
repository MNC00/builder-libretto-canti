# Spec Delta

## ADDED Requirements

### Requirement: Ricerca nell'archivio di gestione
Il sistema MUST consentire al gestore di cercare i canti per titolo e aprire esplicitamente l'editor del risultato desiderato.

#### Scenario: Ricerca con risultati
- **WHEN** il gestore inserisce parte del titolo
- **THEN** vede i canti corrispondenti e può aprirne uno per modificarlo.

#### Scenario: Nessuna corrispondenza
- **WHEN** la ricerca non trova canti
- **THEN** il sistema mostra uno stato comprensibile senza confonderlo con un archivio vuoto o un errore.
