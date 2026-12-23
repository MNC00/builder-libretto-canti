# Archivio canti

Web app open-source per gestire canti e creare libretti. Il progetto è in
sviluppo: lo stato delle funzionalità è indicato nella change OpenSpec
[`init-mvp`](openspec/changes/init-mvp/tasks.md).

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

## Importare PDF

1. Accedere a **Gestione**, quindi trascinare o selezionare uno o più PDF in
   **Importa da PDF**. Il file viene elaborato nel browser.
2. Controllare il testo estratto di ogni pagina e le card dei canti proposti.
   Titoli e accordi sono riconosciuti con euristiche e possono essere errati.
   Usare la ricerca e i filtri per trovare i canti da rivedere; aprire una card
   con **Rivedi** per correggere testo, titolo e accordi e scegliere
   **Ritornello (grassetto)** o **Parte speciale (corsivo)** per ogni sezione.
3. Usare **Escludi canto** per saltare qualsiasi proposta errata; annullare
   la scelta con **Reincludi canto** o ritrovarla nel filtro **Canti esclusi**.
   I possibili duplicati indicano le corrispondenze nell'archivio e negli
   altri canti proposti. Scegliere per ciascuno se importarlo come nuovo o
   escluderlo; i pulsanti collettivi agiscono su tutti i duplicati senza
   scelta, anche nascosti dai filtri, senza modificare le decisioni già prese.
   Selezionare **Importa Tutto** per salvare. Eventuali errori restano visibili
   e i canti non salvati possono essere riprovati.

Non è previsto OCR: le pagine scansionate senza testo estraibile sono
segnalate e non possono essere importate automaticamente. Un PDF può contenere
testo non riconosciuto correttamente: confrontare sempre la revisione con
l'originale prima di salvare.

## Stampare e scaricare un libretto

Aprire un libretto pubblicato dalla home. **Mostra accordi** determina se gli
accordi delle versioni selezionate sono presenti anche nella stampa e nel PDF.
La ricerca e la dimensione del testo modificano solo la lettura digitale:
stampa e PDF contengono sempre l'intero libretto.

- **Scarica PDF** genera e scarica direttamente `libretto.pdf` nel browser.
- **Stampa Libretto** apre la finestra di stampa del browser. Selezionare A4
  verticale; per una copertina pulita disattivare intestazioni e piè di pagina
  aggiunti dal browser.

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