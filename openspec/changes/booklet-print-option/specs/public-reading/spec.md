## MODIFIED Requirements

### Requirement: Azioni di stampa e download
La vista pubblica MUST offrire «Stampa / Scarica PDF», la scelta tra standard A4 verticale e opuscolo A5 su A4 orizzontale, e le azioni di stampa e download per il formato scelto.

#### Scenario: Azione scelta dal visitatore
- **WHEN** il visitatore sceglie un formato e un'azione
- **THEN** il sistema avvia rispettivamente il download PDF diretto o la stampa del libretto nel formato scelto.

#### Scenario: Indicazioni opuscolo
- **WHEN** il visitatore seleziona l'opuscolo
- **THEN** vede «Stampa A4 Orizzontale, fronte-retro lato corto, piega e spilla al centro.».
