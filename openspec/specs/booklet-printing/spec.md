# booklet-printing Specification

## Purpose

Produrre libretti stampabili e PDF scaricabili con impaginazione coerente e leggibile.

## Requirements

### Requirement: Stampa e PDF diretto
Il sistema MUST offrire stampa tramite browser e download diretto di un PDF A4 verticale, usando lo stesso ordine, la stessa numerazione, formattazione e visibilità degli accordi del lettore.

#### Scenario: Download PDF
- **WHEN** il visitatore seleziona «Scarica PDF»
- **THEN** riceve direttamente un file PDF senza dover usare il salvataggio della finestra di stampa.

#### Scenario: Errore di generazione
- **WHEN** il PDF non può essere generato
- **THEN** il visitatore riceve un errore esplicito.

### Requirement: Copertina
La prima pagina MUST avere sfondo bianco, intestazione luogo o evento centrata in alto, titolo su due righe centrate a metà pagina e nome del gruppo centrato in basso.

#### Scenario: Copertina generata
- **WHEN** viene stampato o scaricato un libretto
- **THEN** la prima pagina presenta intestazione, titolo su due righe e nome del gruppo nelle posizioni richieste.

### Requirement: Corpo a due colonne
Il corpo MUST essere disposto su due colonne senza divisori, con titoli nel formato «NUMERO. TITOLO IN MAIUSCOLO GRASSETTO», strofe sans-serif normali allineate a sinistra, ritornelli in grassetto e parti speciali in corsivo.

#### Scenario: Formattazione del canto
- **WHEN** il libretto contiene strofe, ritornelli e parti speciali
- **THEN** stampa e PDF ne conservano ordine e stile richiesti.

### Requirement: Integrità delle strofe
Il sistema MUST evitare di spezzare una strofa tra colonne quando questa entra interamente in una colonna; per strofe più lunghe MUST preservare tutto il contenuto.

#### Scenario: Strofa al fondo della colonna
- **WHEN** una strofa entra in una colonna vuota ma non nello spazio residuo
- **THEN** viene spostata interamente alla colonna successiva.

### Requirement: Indice alfabetico finale
Il libretto MUST terminare con un indice alfabetico a due colonne senza divisori, con numero del canto in grassetto a sinistra e titolo maiuscolo a destra; se non entra in una pagina, continua nelle pagine finali.

#### Scenario: Ordine alfabetico
- **WHEN** i canti nel libretto non sono in ordine alfabetico
- **THEN** l'indice finale li elenca alfabeticamente mantenendo i numeri assegnati nel corpo.
