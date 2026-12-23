# Spec Delta

## Purpose
Consentire al gestore di conservare una copia portabile dei dati dell'archivio e dei libretti.

## ADDED Requirements
### Requirement: Esportazione backup
Il gestore autenticato MUST poter scaricare un JSON completo di canti, versioni e libretti con relative scalette.

#### Scenario: Backup completo
- **WHEN** il gestore esporta il backup
- **THEN** il JSON contiene entrambe le tabelle dei canti e tutti i libretti, bozze comprese, con ordine, versioni e momenti.

#### Scenario: Errore di lettura
- **WHEN** una parte dei dati non è disponibile
- **THEN** il sistema segnala l'errore senza scaricare un backup incompleto.
