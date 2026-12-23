# Spec Delta

## ADDED Requirements

### Requirement: Conclusione e nuova importazione
Il sistema MUST offrire un'azione esplicita per terminare una revisione PDF e avviare una nuova importazione.

#### Scenario: Revisione completata
- **WHEN** il gestore ha completato la revisione senza errori o esiti incerti e sceglie di importare altri PDF
- **THEN** la revisione si chiude senza una conferma superflua ed è possibile selezionare nuovi file.

#### Scenario: Revisione incompleta
- **WHEN** restano proposte da valutare, errori o esiti incerti e il gestore chiede di iniziare un nuovo import
- **THEN** il sistema richiede conferma prima di perdere la revisione e, se annullata, la conserva.

### Requirement: Gestione delle proposte importate
Il sistema MUST consentire di escludere e reincludere singole proposte non salvate e applicare scelte collettive ai soli duplicati senza scelta.

#### Scenario: Esclusione di una proposta errata
- **WHEN** il gestore esclude una proposta non salvata
- **THEN** questa non viene importata e può essere reinclusa prima del salvataggio.

#### Scenario: Scelta collettiva sui duplicati
- **WHEN** il gestore applica una scelta collettiva ai duplicati
- **THEN** le scelte individuali già effettuate non vengono sovrascritte.
