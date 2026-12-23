# Design

## Context
- Archivio paginato; contenuti strutturati; libretti con occorrenze e versioni.
- `salva_libretto` ricrea la scaletta; A4 browser e PDF usano percorsi distinti.

## Goals / Non-Goals
- Compatibilità libretti esistenti, RLS e hosting gratuito.
- Nessun ripristino backup o trasposizione permanente.

## Decisions
- Filtri e ricerca client-side su dati paginati: riuso `catalog`; alternativa ricerca server più complessa.
- Conteggi per libretti distinti: pubblicati in pubblico, tutti in gestione; nessuna esposizione bozze.
- `momento` nullable su `libretto_canti`; migrazione compatibile e RPC aggiornata; occorrenze indipendenti.
- Duplicazione tramite salvataggio di nuova bozza, dati e ordine copiati; nessuna pubblicazione implicita.
- QR locale con URL assoluto origin/path/hash effettivo; alternativa servizio esterno esclusa.
- Trasposizione sui soli frammenti accordo e tag riconosciuti, non sui testi; suffissi e bassi conservati; PDF e stampa conservano tonalità originale.
- Leggio: stato temporaneo, wake lock con rilascio/riacquisizione e fallback silenzioso; auto-scroll arrestato all'uscita.
- Backup client-side con paginazione delle quattro tabelle e verifica errori; alternativa dump database non disponibile dal browser.

## Risks / Trade-offs
- [Dati grandi] → paginazione, caricamento e gestione esplicita errori.
- [Backup durante modifiche concorrenti] → non presentarlo come snapshot transazionale.
- [Privacy] → RLS esistente; nessun conteggio pubblico di bozze.
- [Wake lock o QR falliscono] → fallback silenzioso solo per wake lock; errori QR visibili.
- [Migrazione] → applicare prima del frontend; rollback frontend compatibile con colonna opzionale.
