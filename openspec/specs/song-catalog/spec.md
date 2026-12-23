# song-catalog Specification

## Purpose

Gestire canti modificabili e mantenere coerenti le versioni con e senza accordi.

## Requirements

### Requirement: Editor dei canti
Il sistema MUST consentire ai gestori di creare e modificare titolo e testo di un canto, contrassegnando ritornelli in grassetto e parti speciali in corsivo senza richiedere codice.

#### Scenario: Canto senza accordi
- **WHEN** un gestore salva un canto con testo e ritornello formattato
- **THEN** il canto e la formattazione sono disponibili nella versione solo testo.

### Requirement: Versioni coerenti
Il sistema MUST conservare le versioni nelle distinte tabelle `canti_solo_testo` e `canti_con_accordi`, collegandole e generando automaticamente la versione senza accordi per ogni canto che li contiene.

#### Scenario: Salvataggio con accordi
- **WHEN** un gestore salva un canto con accordi
- **THEN** entrambe le versioni vengono salvate insieme e quella solo testo conserva parole e formattazione senza accordi.

#### Scenario: Modifica di un canto con accordi
- **WHEN** un gestore modifica la versione originale con accordi
- **THEN** la versione solo testo collegata viene aggiornata insieme ad essa.

#### Scenario: Errore di salvataggio
- **WHEN** non è possibile salvare entrambe le versioni
- **THEN** nessuna modifica parziale viene confermata e il gestore riceve un errore.

### Requirement: Origine della versione derivata
Il sistema MUST modificare i canti con accordi attraverso la versione originale; la versione solo testo derivata non è modificabile separatamente.

#### Scenario: Apertura della versione derivata
- **WHEN** un gestore sceglie di modificare la versione solo testo di un canto con accordi
- **THEN** l'editor apre la versione originale con accordi.

### Requirement: Ricerca nell'archivio di gestione
Il sistema MUST consentire al gestore di cercare i canti per titolo e aprire esplicitamente l'editor del risultato desiderato.

#### Scenario: Ricerca con risultati
- **WHEN** il gestore inserisce parte del titolo
- **THEN** vede i canti corrispondenti e può aprirne uno per modificarlo.

#### Scenario: Nessuna corrispondenza
- **WHEN** la ricerca non trova canti
- **THEN** il sistema mostra uno stato comprensibile senza confonderlo con un archivio vuoto o un errore.
