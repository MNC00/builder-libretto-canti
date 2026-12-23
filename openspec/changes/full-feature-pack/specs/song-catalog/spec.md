# Spec Delta

## ADDED Requirements
### Requirement: Filtri archivio
L'archivio di gestione MUST offrire i filtri con contatore «Tutti», «Con accordi», «Solo testo» e «Mai usati»; «Tutti» è predefinito.

#### Scenario: Canti mai usati
- **WHEN** il gestore seleziona «Mai usati»
- **THEN** vede solo i canti assenti da tutti i libretti, incluse le bozze.

#### Scenario: Versioni e conteggi
- **WHEN** un canto possiede accordi
- **THEN** compare fra «Con accordi» e non fra «Solo testo»; i contatori riflettono i canti distinti.

### Requirement: Ricerca nel testo
La ricerca MUST trovare titolo e parole del testo senza cercare gli accordi e mostrare un estratto per le corrispondenze nel testo.

#### Scenario: Parola nel testo
- **WHEN** il testo di un canto contiene la ricerca e il titolo no
- **THEN** il risultato mostra un estratto leggibile senza tag di accordo.

### Requirement: Navigazione alfabetica e ordinamento
Il gestore MUST poter filtrare per iniziale A-Z e ordinare per titolo, data di creazione o numero di libretti; l'ordine iniziale è A-Z.

#### Scenario: Lettera vuota
- **WHEN** nessun risultato disponibile inizia con una lettera
- **THEN** la lettera è disabilitata.

### Requirement: Anteprima e utilizzo
Ogni canto MUST mostrare il badge della versione e il numero di libretti distinti; il titolo MUST aprire un'anteprima con accordi allineati.

#### Scenario: Anteprima rapida
- **WHEN** il gestore seleziona il titolo di un canto con accordi
- **THEN** si apre una finestra con gli accordi sopra le sillabe e senza modificare il canto.
