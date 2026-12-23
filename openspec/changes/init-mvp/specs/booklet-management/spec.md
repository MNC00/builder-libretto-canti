# Spec Delta

## Purpose

Comporre e pubblicare libretti ordinati a partire dai canti dell'archivio.

## ADDED Requirements

### Requirement: Composizione del libretto
Il sistema MUST consentire ai gestori di creare e modificare un libretto con titolo disposto su due righe configurabili, intestazione luogo o evento e nome del gruppo, selezionando per ogni canto la versione solo testo o con accordi disponibile.

#### Scenario: Selezione delle versioni
- **WHEN** il gestore aggiunge canti al libretto
- **THEN** può scegliere tra le versioni disponibili e i dati vengono conservati.

### Requirement: Ordinamento e numerazione
Il sistema MUST consentire il riordino dei canti tramite drag & drop e assegnare numeri consecutivi a partire da 1 secondo l'ordine salvato.

#### Scenario: Riordino
- **WHEN** il gestore sposta un canto e salva il libretto
- **THEN** l'ordine persiste e la numerazione viene aggiornata senza lacune.

### Requirement: Pubblicazione
Il sistema MUST consentire ai gestori di pubblicare un libretto; le bozze non MUST essere accessibili ai visitatori pubblici.

#### Scenario: Pubblicazione di una bozza
- **WHEN** il gestore pubblica un libretto salvato
- **THEN** questo compare nell'elenco pubblico ed è consultabile senza login.

#### Scenario: Bozza non pubblicata
- **WHEN** un visitatore tenta di aprire direttamente una bozza
- **THEN** il sistema nega l'accesso anche tramite richiesta diretta ai dati.
