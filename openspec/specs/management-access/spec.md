# management-access Specification

## Purpose

Riservare la gestione dell'archivio e dei libretti ai membri autorizzati del gruppo.

## Requirements

### Requirement: Accesso riservato
Il sistema MUST consentire l'accesso con email e password solo a utenti invitati o creati dall'amministratore, senza registrazione pubblica.

#### Scenario: Accesso valido
- **WHEN** un membro autorizzato inserisce credenziali valide
- **THEN** accede all'ambiente di gestione.

#### Scenario: Accesso non autorizzato
- **WHEN** un visitatore non invitato tenta di registrarsi o di accedere
- **THEN** il sistema nega l'accesso e mostra un messaggio appropriato.

### Requirement: Autorizzazione lato server
Il sistema MUST applicare autorizzazioni lato server a letture e modifiche, indipendentemente dai controlli dell'interfaccia.

#### Scenario: Modifica anonima diretta
- **WHEN** un visitatore non autenticato invia direttamente una richiesta di modifica a canti o libretti
- **THEN** la richiesta viene rifiutata e i dati rimangono invariati.
