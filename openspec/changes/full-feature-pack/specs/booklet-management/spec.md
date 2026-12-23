# Spec Delta

## ADDED Requirements
### Requirement: Duplicazione libretto
Il gestore MUST poter duplicare un libretto in una nuova bozza indipendente intitolata «Copia di [Titolo]».

#### Scenario: Copia di libretto pubblicato
- **WHEN** il gestore duplica un libretto pubblicato
- **THEN** la copia non è pubblicata e conserva intestazione, gruppo, modalità, scaletta, ordine, versioni e momenti.

### Requirement: Momento per occorrenza
Il gestore MUST poter inserire, modificare o cancellare un momento facoltativo per ogni occorrenza della scaletta.

#### Scenario: Canto ripetuto
- **WHEN** lo stesso canto compare due volte con momenti diversi
- **THEN** entrambi i momenti persistono indipendentemente dopo salvataggio, riapertura e riordino.

#### Scenario: Libretti precedenti
- **WHEN** si apre un libretto salvato prima dell'introduzione dei momenti
- **THEN** le occorrenze rimangono valide senza momento.
