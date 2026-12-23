# Spec Delta

## ADDED Requirements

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
