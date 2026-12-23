# Archivio canti

Web app open-source per gestire canti e creare libretti. Lo stato della
revisione dell'interfaccia è nella change OpenSpec
[`improve-app-ux`](openspec/changes/improve-app-ux/tasks.md).

## Avvio locale

Serve Node.js 20.19+ o 22.12+ e npm.

```sh
npm ci
npm run dev
```

Aprire l'indirizzo mostrato da Vite. Per produrre e verificare la build:

```sh
npm run build
npm run preview
```

Per collegare Supabase, copiare `.env.example` in `.env.local` e compilare
`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` con i valori pubblici
del progetto. Non inserire chiavi segrete o password nelle variabili `VITE_`:
il browser può leggerle. `.env.local` non viene incluso in Git.

## Supabase e accesso alla gestione

1. Creare un progetto Supabase e copiare URL e chiave pubblicabile nelle
   variabili indicate sopra. Non inserire la chiave segreta nel client o nel
   repository.
2. Nella dashboard Supabase, in Authentication, disattivare la registrazione
   pubblica e lasciare abilitato l'accesso con email e password. Creare gli
   utenti autorizzati dalla sezione Users; controllare periodicamente l'elenco.
   Gli utenti creati devono avere una password prima di usare la schermata di
   accesso. La configurazione locale mantiene disabilitata la registrazione.
3. Collegare la CLI al progetto e controllare le migrazioni:

   ```sh
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase migration list --remote
   npx supabase db push --remote --dry-run --skip-vault
   ```

4. Solo dopo aver verificato progetto e anteprima, applicare le migrazioni con
   `npx supabase db push --yes --remote --skip-vault`.

Le migrazioni si trovano in `supabase/migrations`. Non pubblicare l'intera
configurazione locale con `supabase config push` senza prima controllare
`npx supabase config diff`: potrebbe modificare altre impostazioni remote.
Le credenziali privilegiate restano sul server o nella CLI, mai nell'app.
Prima di distribuire le funzionalità dei momenti applicare anche la migrazione
`20261223190003_booklet_moments.sql` seguendo la procedura sopra.

## Navigazione e libretti

- Dalla home aprire un libretto pubblicato oppure **Esplora l'archivio** per
  cercare un canto e leggerne il testo. Nel libretto usare l'indice, la
  ricerca e i controlli di lettura.
- Negli archivi usare filtri con conteggi, ricerca nel titolo o nel testo,
  iniziali A-Z e ordinamento. In gestione è disponibile anche **Mai usati**;
  cliccare un titolo per l'anteprima con accordi. I conteggi dei libretti
  nell'archivio pubblico includono solo quelli pubblicati.
- In **Gestione**, accedere con email e password e scegliere **Archivio
  canti**, **Importa PDF** o **Libretti**. Aprire l'editor con **Modifica**.
- **Esporta Backup JSON** scarica canti, libretti e relative scalette, incluse
  le bozze. L'esportazione non è uno snapshot transazionale: evitare modifiche
  durante il download. Non è previsto il ripristino automatico.
- Nell'editor scrivere o incollare il canto. Selezionare le righe e scegliere
  **Strofa**, **Ritornello** o **Parte speciale**; selezionare un accordo e
  usare **Accordo / testo** per distinguerlo o riportarlo a testo. Usare
  **Anteprima solo testo** per controllare la versione senza accordi.
- Con **Allinea accordi**, selezionare un carattere per inserire un accordo
  prima di esso, oppure selezionare un accordo per rinominarlo, eliminarlo
  o spostarlo di un carattere con le frecce. Le righe di soli accordi legacy
  restano invariate e si possono modificare nella vista testo o raw.
- **ChordPro raw** supporta il sottoinsieme `[Do]testo`, senza direttive.
  Per caratteri letterali usare `\\`, `\[`, `\]`, `\{` e `\}`. Gli errori
  bloccano cambio vista e salvataggio fino alla correzione della bozza.
- Per i canti con accordi, la versione solo testo unisce automaticamente
  sillabazioni come `men - ti` in `menti`; l'originale resta invariato.
  Verificare anche eventuali trattini intenzionali nell'anteprima.
- Per eliminare un canto scegliere **Elimina** e confermare: il canto e le
  sue versioni vengono rimossi definitivamente anche da tutti i libretti,
  inclusi quelli pubblicati; i canti rimanenti sono rinumerati.
- In **Archivio canti**, **Confronta / Unisci** mostra suggerimenti, contenuti
  e utilizzo nei libretti. Scegliere quale canto mantenere: i riferimenti
  vengono trasferiti e i duplicati introdotti nella scaletta rimossi.
  Applicare la migrazione `song_duplicate_management`.
- In **Libretti**, scegliere **Nuovo libretto**, compilare entrambe le righe
  del titolo e cercare e selezionare più canti prima di usare **Aggiungi
  selezionati**. Scegliere **solo testi**, **musicisti** (solo canti con
  accordi) o **misto** (entrambe le versioni). Cambiando modalità, le versioni
  vengono verificate nell'archivio e convertite quando disponibili, mantenendo
  ordine e momenti. I titoli senza la versione richiesta sono rimossi solo
  dopo conferma; passando a misto le versioni restano invariate. Riordinare
  trascinando o con le frecce. Applicare la migrazione `booklet_song_modes`.
  Per ogni canto si può indicare un momento facoltativo. Salvare come bozza
  oppure scegliere **Pubblica libretto**; **Duplica** crea una nuova bozza.
- Su un libretto pubblicato, **QR Code** mostra il collegamento diretto e
  permette di scaricarlo come PNG.
- Per cancellare una bozza o un libretto pubblicato usare **Elimina** e
  confermare: l'operazione è definitiva, ma non elimina i canti. Un libretto
  pubblicato eliminato non è più consultabile pubblicamente. La funzione
  richiede che la migrazione corrispondente sia stata applicata al database.

Le bozze non salvate e le revisioni sono in memoria: navigazione e chiusura
richiedono conferma quando necessario, ma dopo l'abbandono confermato o un
arresto inatteso non sono recuperabili.

## Importare PDF

1. Accedere a **Gestione**, scegliere **Un canto per PDF** oppure lasciare
   **Libretto: suddivisione automatica**, quindi trascinare o selezionare uno
   o più PDF in **Importa da PDF**. I file vengono elaborati nel browser.
2. Controllare il testo estratto di ogni pagina e le card dei canti proposti.
   Titoli e accordi sono riconosciuti con euristiche e possono essere errati.
   Usare la ricerca e i filtri per trovare i canti da rivedere; aprire una card
   con **Rivedi** per correggere titolo, testo, formattazione e accordi nello
   stesso editor dell'archivio.
3. Usare **Escludi canto** per saltare qualsiasi proposta errata; annullare
   la scelta con **Reincludi canto** o ritrovarla nel filtro **Canti esclusi**.
   I possibili duplicati indicano le corrispondenze nell'archivio e negli
   altri canti proposti: sono segnalate somiglianze dal 70% nel titolo o dal
   90% nel testo, dopo la normalizzazione di accordi, numerazione e punteggiatura.
   Confrontare i canti e scegliere se sostituire quello in archivio, mantenerlo
   o importare un nuovo canto. La sostituzione massiva
   seleziona gli abbinamenti non ambigui da solo testo a con accordi, anche
   nascosti dai filtri, e può modificare scelte precedenti.
   Se più proposte sostituiscono lo stesso canto, il filtro **Conflitti**
   mostra le card coinvolte: scegliere una sola sostituzione per canto.
   Selezionare **Importa Tutto** per salvare. Eventuali errori restano visibili
   e i canti non salvati possono essere riprovati.
4. Scegliere **Termina e importa altri PDF** per chiudere la revisione e
   iniziare un'altra importazione. Se restano proposte o errori da recuperare,
   confermare solo dopo aver verificato di non perdere lavoro necessario.

Non è previsto OCR: le pagine scansionate senza testo estraibile sono
segnalate e non possono essere importate automaticamente. Un PDF può contenere
testo non riconosciuto correttamente: confrontare sempre la revisione con
l'originale prima di salvare. Le posizioni degli accordi sono stimate dalle
coordinate; controllare gli avvisi e correggere manualmente l'allineamento.
I ritornelli devono essere contrassegnati manualmente.

## Stampare e scaricare un libretto

Aprire un libretto pubblicato dalla home. **Mostra accordi** determina se gli
accordi delle versioni selezionate sono presenti anche nella stampa e nel PDF.
La ricerca e la dimensione del testo modificano solo la lettura digitale:
stampa e PDF contengono sempre l'intero libretto.
I controlli di trasposizione modificano gli accordi solo nella lettura; **0**
ripristina la tonalità. **Modalità Leggio** mantiene il tema chiaro e permette
di scegliere il tema scuro, tenta di mantenere acceso lo schermo e consente di
regolare lo scorrimento automatico.

- **Stampa / Scarica PDF** apre la scelta fra standard A4 verticale e opuscolo.
- Scegliere la dimensione di stampa (8–13 pt, inizialmente 10 per A4 e 9 per
  opuscolo) e un font per ciascuna sezione della copertina. Le scelte valgono
  per la stampa e il PDF della sessione corrente; non modificano il libretto.
- **Scarica PDF** salva il formato scelto. L'opuscolo usa fogli A4 orizzontali:
  stampare fronte-retro lato corto, piegare e spillare al centro.
- **Stampa libretto** apre la stampa del browser per il formato standard oppure
  il PDF dell'opuscolo nel visualizzatore, da cui avviare la stampa. Consentire
  i popup se necessario; per la copertina standard disattivare intestazioni e
  piè di pagina aggiunti dal browser.

Entrambi includono copertina, canti e indice alfabetico finale. Impaginazione e
numero di pagine possono variare leggermente fra browser e PDF scaricato.

## Hosting statico

La build viene generata in `dist`. Per GitHub Pages:

1. Configurare i repository secrets `SUPABASE_URL` e `SUPABASE_ANON_KEY` come
   descritto nella sezione keep-alive. Sono usati anche per la build pubblica:
   la chiave deve essere esclusivamente anon/publishable.
2. In GitHub, **Settings → Pages → Build and deployment → Source**, selezionare
   **GitHub Actions**.
3. Ogni push su `main` esegue test, build e pubblicazione tramite
   `.github/workflows/deploy-pages.yml`. Controllare l'esito in **Actions**;
   il workflow può anche essere avviato manualmente.

Il workflow imposta automaticamente il percorso base al nome del repository.
Su Vercel configurare `npm run build`, `dist` come directory di output e le
variabili client descritte sopra. Per un dominio alla radice usare il percorso
base predefinito `/`.

Supabase e gli hosting indicati offrono piani gratuiti soggetti a quote e
condizioni variabili; non è garantita disponibilità illimitata. I progetti
Supabase gratuiti possono essere sospesi per inattività.

## Keep-alive Supabase

Nel repository GitHub, in **Settings → Secrets and variables → Actions**,
configurare i repository secrets `SUPABASE_URL` con l'URL del progetto e
`SUPABASE_ANON_KEY` con la chiave anon/publishable, mai con una chiave
privilegiata. Verificare che entrambi i nomi compaiano nell'elenco senza
condividere i valori. Il workflow `.github/workflows/keep-alive.yml` legge un
record dall'archivio pubblico; controllare l'esito nella scheda **Actions**.
Può essere avviato anche manualmente dalla stessa scheda dopo la pubblicazione.

Il cron `0 3 */3 * *` gira alle 03:00 UTC nei giorni del mese selezionati,
non ogni 72 ore esatte. È un tentativo best-effort: non garantisce di evitare
la pausa, e GitHub può ritardare le esecuzioni o disattivare i workflow
programmati nei repository pubblici inattivi. In tal caso riabilitarli dalla
scheda **Actions** e verificare che siano presenti sul branch predefinito.
Se Supabase sospende il progetto, aprirlo nella dashboard e scegliere il
ripristino; verificare le condizioni e i limiti correnti nella
[documentazione Supabase](https://supabase.com/docs/guides/platform/free-project-pausing).

## Contenuti

Chi importa o pubblica canti deve verificare di avere i diritti e le
autorizzazioni necessarie per la riproduzione e la distribuzione.