# booklet-management Specification

## Purpose

Comporre e pubblicare libretti ordinati a partire dai canti dell'archivio.

## Requirements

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

### Requirement: Selezione multipla dei canti
Il sistema MUST consentire la ricerca per titolo e l'aggiunta di più canti a un libretto in un'unica operazione, mantenendo la scelta della versione per ogni occorrenza.

#### Scenario: Aggiunta multipla
- **WHEN** il gestore seleziona più risultati e li aggiunge
- **THEN** i canti compaiono nell'ordine del libretto e le versioni disponibili sono selezionabili.

#### Scenario: Canto ripetuto
- **WHEN** il gestore aggiunge nuovamente un canto già presente
- **THEN** il libretto conserva entrambe le occorrenze con versione e posizione indipendenti.

#### Scenario: Riordino senza trascinamento
- **WHEN** il gestore usa i controlli di riordino senza mouse
- **THEN** può spostare i canti e vede aggiornata la numerazione.

### Requirement: Eliminazione definitiva del libretto
Il sistema MUST consentire ai gestori autorizzati di eliminare un libretto salvato, pubblicato o bozza, previa conferma esplicita, senza eliminare i canti dall'archivio.

#### Scenario: Eliminazione di libretto pubblicato
- **WHEN** il gestore conferma l'eliminazione di un libretto pubblicato
- **THEN** il libretto non è più accessibile pubblicamente e i suoi canti rimangono nell'archivio.

#### Scenario: Annullamento
- **WHEN** il gestore annulla la conferma di eliminazione
- **THEN** il libretto e i suoi canti restano invariati.

#### Scenario: Errore o risultato incerto
- **WHEN** il sistema non può confermare l'eliminazione
- **THEN** segnala il problema senza dichiarare il libretto eliminato.

#### Scenario: Richiesta non autorizzata
- **WHEN** una persona non autorizzata tenta di eliminare direttamente un libretto
- **THEN** il sistema rifiuta la richiesta e non elimina i dati.
