## MODIFIED Requirements

### Requirement: Stampa e PDF diretto
Il sistema MUST offrire stampa tramite browser e download diretto di PDF, con formato standard A4 verticale o opuscolo, usando ordine, numerazione, formattazione e visibilità degli accordi del lettore.

#### Scenario: Download PDF
- **WHEN** il visitatore seleziona il formato e «Scarica PDF»
- **THEN** riceve direttamente un PDF del formato scelto.

#### Scenario: Errore di generazione
- **WHEN** il PDF non può essere generato
- **THEN** il visitatore riceve un errore esplicito.

### Requirement: Corpo a due colonne
Il corpo standard A4 MUST essere disposto su due colonne senza divisori, con titoli nel formato «NUMERO. TITOLO IN MAIUSCOLO GRASSETTO», strofe sans-serif normali allineate a sinistra, ritornelli in grassetto e parti speciali in corsivo.

#### Scenario: Formattazione del canto
- **WHEN** il libretto standard contiene strofe, ritornelli e parti speciali
- **THEN** stampa e PDF ne conservano ordine e stile richiesti.

### Requirement: Integrità delle strofe
Il sistema MUST evitare di spezzare una strofa quando entra in una colonna o pagina vuota; in A4 MUST preservare il contenuto delle strofe più lunghe, mentre nell'opuscolo MUST adattare le strofe più alte alla pagina A5 senza tagliarle.

#### Scenario: Strofa al fondo della colonna
- **WHEN** una strofa entra in una colonna vuota ma non nello spazio residuo
- **THEN** viene spostata interamente alla colonna successiva.

#### Scenario: Strofa troppo alta nell'opuscolo
- **WHEN** una strofa non entra in una pagina A5 vuota
- **THEN** la strofa viene ridimensionata per occupare una sola pagina senza perdere contenuto.

### Requirement: Indice alfabetico finale
Il libretto MUST terminare con un indice alfabetico con numero del canto in grassetto a sinistra e titolo maiuscolo a destra; in A4 MUST usare due colonne senza divisori. Se non entra in una pagina, continua nelle pagine finali.

#### Scenario: Ordine alfabetico
- **WHEN** i canti nel libretto non sono in ordine alfabetico
- **THEN** l'indice finale li elenca alfabeticamente mantenendo i numeri assegnati nel corpo.

## ADDED Requirements

### Requirement: Opuscolo A5 imposto su A4
L'opuscolo MUST contenere facciate A5 con copertina, canti a una colonna con accordi sopra il testo e ritornelli in grassetto, e indice finale; MUST inserire pagine bianche prima dell'indice fino a un multiplo di quattro e imporre le facciate su A4 orizzontale per fronte-retro lato corto.

#### Scenario: Imposizione
- **WHEN** il totale arrotondato è N
- **THEN** le coppie sono [N, 1], [2, N-1], [N-2, 3], [4, N-3] e successive secondo lo stesso schema.

#### Scenario: Pagine bianche
- **WHEN** il totale delle facciate non è multiplo di quattro
- **THEN** le facciate aggiuntive sono bianche e precedono l'indice.
