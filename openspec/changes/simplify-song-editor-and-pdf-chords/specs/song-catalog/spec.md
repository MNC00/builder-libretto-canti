# Spec Delta

## MODIFIED Requirements

### Requirement: Editor dei canti
Il sistema MUST consentire ai gestori di creare e modificare titolo e testo di un canto in un editor continuo, anche incollando più righe, contrassegnando ritornelli in grassetto e parti speciali in corsivo senza richiedere codice.

#### Scenario: Canto senza accordi
- **WHEN** un gestore salva un canto con testo e ritornello formattato
- **THEN** il canto e la formattazione sono disponibili nella versione solo testo.

#### Scenario: Inserimento rapido
- **WHEN** un gestore scrive o incolla più strofe
- **THEN** può modificarle senza creare manualmente ogni riga o frammento.

#### Scenario: Correzione degli accordi
- **WHEN** un canto contiene accordi
- **THEN** il gestore li vede distintamente nel testo e può inserirli, correggerli o rimuoverli senza dover usare codice.

## ADDED Requirements

### Requirement: Conservazione del contenuto nell'editor
Il sistema MUST preservare parole, ordine, interruzioni, sezioni, formattazione e accordi dei canti esistenti durante apertura e salvataggio senza modifiche.

#### Scenario: Riapertura di un canto con accordi
- **WHEN** un gestore apre e salva senza modifiche un canto con accordi, ritornelli e parti speciali
- **THEN** le versioni con e senza accordi mantengono il contenuto e la formattazione precedenti.

#### Scenario: Contenuto non rappresentabile
- **WHEN** l'editor non può rappresentare fedelmente il contenuto esistente
- **THEN** informa il gestore e impedisce un salvataggio che lo altererebbe silenziosamente.
