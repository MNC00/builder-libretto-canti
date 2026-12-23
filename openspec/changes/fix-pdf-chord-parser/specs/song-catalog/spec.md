# Spec Delta

## MODIFIED Requirements

### Requirement: Editor dei canti
Il sistema MUST consentire ai gestori di creare e modificare titolo e testo di un canto in un editor continuo, anche incollando più righe, contrassegnando ritornelli in grassetto e parti speciali in corsivo senza richiedere codice, e di correggere visivamente la posizione degli accordi.

#### Scenario: Canto senza accordi
- **WHEN** un gestore salva un canto con testo e ritornello formattato
- **THEN** il canto e la formattazione sono disponibili nella versione solo testo.

#### Scenario: Inserimento rapido
- **WHEN** un gestore scrive o incolla più strofe
- **THEN** può modificarle senza creare manualmente ogni riga o frammento.

#### Scenario: Correzione degli accordi
- **WHEN** un canto contiene accordi
- **THEN** il gestore li vede distintamente nel testo e può inserirli, correggerli o rimuoverli senza dover usare codice.

#### Scenario: Modifica dell'allineamento
- **WHEN** il gestore apre un canto con accordi dall'archivio
- **THEN** può selezionare un accordo, spostarlo di un carattere a sinistra o destra, rinominarlo o eliminarlo e inserirne uno in un punto del testo.

#### Scenario: Passaggio fra viste
- **WHEN** il gestore passa tra editor visuale e raw nel canto
- **THEN** accordi, posizioni, testo e sezioni restano invariati.

### Requirement: Versioni coerenti
Il sistema MUST conservare le versioni nelle distinte tabelle `canti_solo_testo` e `canti_con_accordi`, collegandole e generando automaticamente la versione senza accordi per ogni canto che li contiene, con normalizzazione delle sillabazioni separate da trattino e spazi.

#### Scenario: Salvataggio con accordi
- **WHEN** un gestore salva un canto con accordi
- **THEN** entrambe le versioni vengono salvate insieme e quella solo testo conserva parole e formattazione senza accordi.

#### Scenario: Modifica di un canto con accordi
- **WHEN** un gestore modifica la versione originale con accordi
- **THEN** la versione solo testo collegata viene aggiornata insieme ad essa.

#### Scenario: Errore di salvataggio
- **WHEN** non è possibile salvare entrambe le versioni
- **THEN** nessuna modifica parziale viene confermata e il gestore riceve un errore.

#### Scenario: Sillabazione allungata
- **WHEN** un canto con accordi viene importato o salvato con `men - ti` nel testo
- **THEN** la versione solo testo contiene automaticamente `menti`, mentre l'originale resta invariato.

## ADDED Requirements

### Requirement: Vista raw degli accordi
Il sistema MUST offrire una vista raw modificabile del sottoinsieme ChordPro `[accordo]testo`, preservando le sezioni; i contenuti non rappresentabili MUST essere segnalati senza salvataggio con perdita.

#### Scenario: Testo letterale e sintassi non valida
- **WHEN** il canto contiene parentesi letterali o la vista raw contiene sintassi non supportata
- **THEN** il sistema preserva le parentesi letterali e segnala eventuali errori prima del salvataggio.

### Requirement: Accessibilità dell'allineamento
Il sistema MUST rendere utilizzabili i controlli di allineamento su mobile e desktop, anche mediante tastiera, senza perdere le modifiche passando da una vista all'altra.

#### Scenario: Controllo al bordo
- **WHEN** un accordo è già all'inizio o alla fine di una riga
- **THEN** uno spostamento oltre il bordo non altera testo, accordo o altre righe.
