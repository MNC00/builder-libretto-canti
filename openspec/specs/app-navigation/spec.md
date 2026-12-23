# app-navigation Specification

## Purpose

Rendere chiara e accessibile la navigazione pubblica e di gestione, proteggendo il lavoro in corso.

## Requirements

### Requirement: Navigazione e identità coerenti
Il sistema MUST distinguere le sezioni pubbliche e le aree di gestione e presentare un'identità visiva coerente con il logo del gruppo.

#### Scenario: Navigazione su dispositivi diversi
- **WHEN** una persona usa l'app su mobile, tablet o desktop
- **THEN** riconosce le sezioni disponibili e può accedervi con controlli leggibili e utilizzabili.

### Requirement: Protezione delle modifiche in corso
Il sistema MUST avvisare prima che navigazione, uscita o sostituzione eliminino modifiche non salvate o risultati di importazione recuperabili.

#### Scenario: Abbandono annullato
- **WHEN** il gestore annulla l'abbandono di un editor o di una revisione incompleta
- **THEN** rimane nella sezione e conserva il lavoro.

#### Scenario: Ricarica della pagina
- **WHEN** il gestore tenta di chiudere o ricaricare la pagina con lavoro non salvato
- **THEN** il browser riceve la richiesta di mostrare un avviso prima dell'abbandono.

### Requirement: Interazioni accessibili
Il sistema MUST rendere navigabili da tastiera i controlli principali e mostrare chiaramente focus, caricamento, assenza di risultati ed errori.

#### Scenario: Uso da tastiera
- **WHEN** una persona naviga senza mouse
- **THEN** può raggiungere e attivare i controlli principali identificando l'elemento attivo.
