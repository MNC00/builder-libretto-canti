# Design

## Context
- Esistono export A4, stampa browser e imposizione A5; le pagine bianche attuali seguono l'indice.

## Goals / Non-Goals
- Riutilizzare generatore e modello; nessuna modifica a dati o servizi.
- Preservare impaginazione e stampa standard.

## Decisions
- Un selettore accessibile espone formati, istruzioni e azioni stampa/download.
- Standard: stampa browser esistente; opuscolo: PDF imposto apribile e stampabile nel browser.
- Generare corpo e indice separatamente; inserire bianchi prima dell'indice, anche multipagina.
- Imporre facciate A5 su A4 secondo le coppie richieste; evitare duplicazione del generatore.
- Strofe A5 indivise: spostamento o ridimensionamento proporzionale se troppo alte.
- Alternative: CSS opuscolo e pagine bianche dopo l'indice, scartate per imposizione e ordine.

## Risks / Trade-offs
- Strofe eccezionalmente lunghe → caratteri ridotti; nessun contenuto omesso.
- Visualizzatori PDF diversi → istruzioni esplicite e download disponibile.
- Elaborazione locale → nessun costo API o trasferimento aggiuntivo.

## Migration Plan
- Nessuna migrazione; rollback ripristinando la versione precedente.
