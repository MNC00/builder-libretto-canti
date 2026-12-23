# Spec Delta

## ADDED Requirements
### Requirement: Navigazione archivio pubblico
L'archivio pubblico MUST offrire filtri con contatori, ricerca nel titolo e nel testo, estratti, iniziali A-Z, ordinamento A-Z, più recenti e più usati, badge e conteggi.

#### Scenario: Filtri pubblici
- **WHEN** il visitatore apre l'archivio
- **THEN** vede «Tutti» selezionato, «Con accordi» e «Solo testo» con contatori; le iniziali senza risultati sono disabilitate.

#### Scenario: Ricerca nel testo
- **WHEN** una ricerca corrisponde al testo ma non al titolo
- **THEN** compare un estratto senza accordi o tag.

#### Scenario: Utilizzo pubblico
- **WHEN** vengono mostrati o ordinati i conteggi di utilizzo
- **THEN** sono considerati solo libretti pubblicati distinti, senza rivelare bozze.

### Requirement: QR del libretto pubblicato
Il sistema MUST mostrare e scaricare un PNG con il QR del collegamento diretto al libretto pubblicato, nella vista pubblica e nelle relative card pubblica e di gestione.

#### Scenario: Apertura tramite QR
- **WHEN** un visitatore acquisisce il QR di un libretto pubblicato
- **THEN** apre direttamente la sua vista pubblica anche su un'installazione in sottocartella.

### Requirement: Trasposizione temporanea
Il lettore MUST consentire trasposizione -1, +1 e reset a 0 delle note italiane e anglosassoni, incluse alterazioni e bassi, senza modificare i dati salvati.

#### Scenario: Accordi e basso
- **WHEN** viene applicato +1 a «DOm7/SOL»
- **THEN** radice e basso salgono di un semitono, il suffisso resta invariato e gli accordi restano allineati.

#### Scenario: Reset
- **WHEN** il visitatore seleziona 0
- **THEN** gli accordi originali ricompaiono; i canti solo testo restano invariati.

### Requirement: Modalità leggio
Il lettore MUST offrire un tema scuro ad alto contrasto e scorrimento continuo a velocità regolabile, con richiesta di mantenimento schermo attivo quando supportata.

#### Scenario: Wake lock non disponibile
- **WHEN** il dispositivo rifiuta o non supporta il mantenimento dello schermo
- **THEN** la modalità e lo scorrimento restano utilizzabili senza errore visibile.

#### Scenario: Uscita dalla modalità
- **WHEN** la modalità viene disattivata o il lettore chiuso
- **THEN** lo scorrimento si arresta e l'eventuale blocco schermo viene rilasciato.
