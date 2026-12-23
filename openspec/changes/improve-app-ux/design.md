# Design

## Context

La gestione monta contemporaneamente editor, importatore e compositore; tornando alla home vengono smontati. Le revisioni PDF e le bozze degli editor vivono in memoria. Il modello dati separa i canti dai libretti e associa questi ultimi ai canti con eliminazione a cascata delle sole associazioni.

## Goals / Non-Goals

**Goals:** ridurre passaggi e perdita accidentale di lavoro, preservando accessibilità, autorizzazioni e comportamento di stampa.

**Non-Goals:** persistenza delle bozze tra ricaricamenti, cestino, modifiche alle tabelle o nuovi servizi.

## Decisions

- **Navigazione e identità:** sezioni riconoscibili per pubblico, archivio, importazione e libretti; logo fornito, blu `#3B5999` e palette chiara. Stili condivisi, contrasto e controlli da tastiera; layout responsive. Alternativa scartata: mantenere tutti gli strumenti visibili insieme.
- **Protezione del lavoro:** ogni editor e la revisione segnalano modifiche o esiti da recuperare; il contenitore chiede conferma prima di navigare, uscire o sostituirli. Durante salvataggio/estrazione blocca azioni incompatibili; la chiusura o ricarica del browser usa l'avviso disponibile nel browser. Nessuna promessa di recupero dopo abbandono confermato.
- **Import PDF:** esporre uno stato di completamento e «Termina e importa altri PDF». Se esistono proposte da valutare, errori o esiti incerti, richiedere conferma prima del reset; mantenere retry idempotente, scelte individuali, esclusioni e azioni collettive limitate ai duplicati senza scelta.
- **Archivio e libretti:** ricerca rapida con risultati, stato vuoto e azioni esplicite; selezione multipla ricercabile per aggiungere canti, mantenendo ripetizioni, scelta della versione per occorrenza e riordino anche da tastiera. Separare lista e modifica per ridurre il rumore visivo.
- **Eliminazione:** una migrazione introduce una funzione dedicata, eseguibile solo da utenti autenticati e con verifica esplicita dell'identità, coerente con `salva_libretto`. Le modifiche dirette alle tabelle restano vietate; la funzione elimina il solo libretto e le associazioni, non i canti. La UI chiede conferma, segnala se il libretto è pubblicato e aggiorna l'elenco solo dopo conferma del server; esiti vuoti, errori ed esiti incerti non sono successi.
- **Stampa e PDF:** confinare il restyling alla vista a schermo e conservare modello e regole di stampa. Testare stampa e download senza filtrare involontariamente il contenuto esportato.
- **Verifica:** usare test mirati e dati sintetici con API simulate; verificare mobile, tablet, desktop e tastiera. Non scrivere dati su Supabase di produzione; qualunque deploy richiede approvazione separata.

## Risks / Trade-offs

- [Bozze in memoria] → segnalare l'abbandono e non promettere persistenza dopo ricarica o crash.
- [Salvataggio parziale o rete incerta] → conservare revisione e identificativi di retry; mostrare errori e non ripetere successi.
- [Cancellazione irreversibile] → conferma contestuale, accesso autenticato e nessuna cancellazione dei canti.
- [Grandi archivi e limiti del servizio] → verificare che ricerca e selezione non nascondano risultati per limiti di caricamento; evitare nuove dipendenze o servizi a pagamento.
- [Conflitto tra change] → `init-mvp` è già sincronizzata ma non archiviata: non risincronizzarne la vecchia baseline sopra le specifiche UX aggiornate.

## Migration Plan

Realizzare e verificare la migrazione e l'app localmente. Prima di applicare la migrazione al database di produzione o pubblicare l'app richiedere approvazioni esplicite separate. In caso di regressioni ripristinare l'app precedente; l'eventuale rimozione della funzione dal database richiede un'ulteriore migrazione approvata.
