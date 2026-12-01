// Every word of the show page: the person, the scenes, the project list and the small texts of the interface.
// Project names, texts and links follow the live portfolio page. "line" is the live text cut short, for small places;
// "full" is the whole live text for the index, without the names of language-model providers and assistants.
SHOW.content = {
  person: {
    name: 'Harithas Harikaran',
    // Role, lead and place follow the CV.
    role: 'Data Engineer & Power BI Developer',
    lead: 'I build data models, ETL/ELT pipelines and star-schema data warehouses with SQL, SQL Server, Python and dbt, and Power BI reports on top of them.',
    lead2: 'M.Sc. Data Analytics, completed. As a working student I built a live Power Apps inspection app on a SharePoint data model; before that I delivered nine Power BI, Power Apps and Python projects for international clients.',
    availability: 'Open to junior data, BI and Power Platform roles in Germany and Italy.',
    contactTitle: "Let's talk",
    contactLine: 'Based in Heek, Germany, open to relocation. Email is the fastest way to reach me; LinkedIn works too.',
    email: 'harikaranharithas@gmail.com',
    links: [
      { label: 'Email me', href: 'mailto:harikaranharithas@gmail.com' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/harikaran-harithas' },
      { label: 'GitHub', href: 'https://github.com/HARISPAARTAN' }
    ]
  },

  // The groups of the live page, with its own words.
  groups: [
    { id: 'company', label: 'Company work', title: 'Apps that inspectors and project managers use every day',
      note: 'The website demos are public. Most other apps are internal, so where possible they are shown as clickable demos under a fictional company name with invented data.' },
    { id: 'client', label: 'Client projects', title: 'Client projects, rebuilt as tested demos',
      note: "Projects from my freelance work, rebuilt from memory with fictional clients and invented data. The original clients' names and data are not used." },
    { id: 'own', label: 'Own projects', title: 'Things I built on my own time',
      note: 'Source on GitHub, live where a browser is enough.' },
    { id: 'research', label: 'Research', title: "Master's thesis, explained from zero", note: '' }
  ],

  // In the order of the scenes; inside a scene in the order of the live page, new ones last.
  // A project without links is shown as plain text. The finale uses this order for its lights p0, p1 ...
  projects: [
    // cleanup: data cleaning and spreadsheets
    { id: 'data-cleaning-tool', scene: 'cleanup', group: 'client', name: 'Data-Cleaning Tool',
      line: 'Cleans messy CSV and Excel exports reproducibly from a YAML profile, with a rejects file and an HTML report.',
      full: "Cleans messy CSV and Excel exports reproducibly from a YAML profile: encodings, headers, German and English number and date formats, duplicates and missing values, with a rejects file and an HTML report. Tested on five seeded fixtures against an independent oracle, in CI on Windows and Linux.",
      links: [
        { label: 'Live demo', href: 'https://harispaartan.github.io/data-cleaning-tool/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/data-cleaning-tool' }] },
    { id: 'excel-reporting-automation', scene: 'cleanup', group: 'client', name: 'Excel Reporting Automation',
      line: 'Turns twelve weekly branch workbooks of a fictional bakery chain into one checked, formatted Excel report, built every Monday by a scheduled run.',
      full: "Turns twelve weekly branch workbooks of a fictional bakery chain into one checked, formatted Excel report with native charts, a run manifest and an email, built and published every Monday by a scheduled GitHub Actions run. Findings for missing, duplicate and renamed files, byte-identical reruns, and LibreOffice renders of every sheet checked in CI.",
      links: [
        { label: 'Live demo', href: 'https://harispaartan.github.io/excel-reporting-automation/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/excel-reporting-automation' }] },
    { id: 'data-explorer-app', scene: 'cleanup', group: 'client', name: 'Data Explorer App',
      line: 'Upload a CSV or Excel file and get statistics, data quality, filters, charts and downloads.',
      full: "Upload a CSV or Excel file and get statistics, data quality, filters, charts and downloads. One Streamlit code base runs in the browser through stlite and Pyodide and on a server from a Docker image, with a pure pandas core tested on Python 3.11 to 3.14.",
      links: [
        { label: 'Live demo', href: 'https://harispaartan.github.io/data-explorer-app/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/data-explorer-app' }] },

    // inbox: documents
    { id: 'anonymizer', scene: 'inbox', group: 'company', name: 'Document anonymization tool',
      line: 'Offline Windows app that removes client names, personal data, logos and signatures from PDF, Word, PowerPoint and Excel files.',
      full: "Portable, offline Windows app that permanently removes client names, personal data, logos and signatures from PDF, Word, PowerPoint and Excel files before they leave the company: signature lines automatically, signature images on request. Automatic client-name detection, German NLP for person names, an interactive preview to keep or redact single spots, and a four-part quality check, including OCR, that marks every output PASS or FAIL. 106 automated tests.",
      links: [
        { label: 'Case study', href: 'https://harispaartan.github.io/work/anonymizer/' },
        { label: 'Click demo', href: 'https://harispaartan.github.io/demos/anonymizer/' }] },
    { id: 'document-parser', scene: 'inbox', group: 'own', name: 'Document parser',
      line: 'Upload a PDF passport, ID card or driving licence and get surname, given name, dates and document number extracted into an editable form.',
      full: "Upload a PDF passport, ID card or driving licence and get surname, given name, dates and document number extracted into an editable form. Express API with multer uploads and regex extraction over the PDF text layer; React and TypeScript front end with drag-and-drop.",
      links: [
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/document-parser' }] },
    { id: 'e-rechnung-eingang', scene: 'inbox', group: 'own', name: 'E-Rechnung-Eingang',
      line: 'Validation service for German e-invoices: it checks XRechnung XML and ZUGFeRD PDFs with the KoSIT validator, extracts the invoice fields to EN 16931 and proposes an archive name.',
      full: "Validation service for German e-invoices: it checks XRechnung XML and ZUGFeRD PDFs with the KoSIT validator, extracts the invoice fields to EN 16931 and proposes an archive name. It runs in Docker on Azure Container Apps and deploys through GitHub Actions on each release tag; it scales to zero, so the API docs can take about half a minute to wake up. The approval flow in Dataverse and Power Automate and a Power BI page are the next milestones.",
      links: [
        { label: 'API docs', href: 'https://ca-erechnung.icyriver-dc3b68c8.germanywestcentral.azurecontainerapps.io/docs' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/e-rechnung-eingang' }] },
    { id: 'document-register', scene: 'inbox', group: 'company', name: 'Document register',
      line: 'A desktop app that reads a folder of project documents and writes an Excel register of them.',
      full: "A Windows desktop app that reads a folder of project documents and writes an Excel register of them. A local language model runs on the PC by default, so the documents stay on it, and scanned pages are read with OCR. Shown here with invented documents.",
      links: [] },

    // model: data pipelines and models
    { id: 'anac-appalti-dbt', scene: 'model', group: 'own', name: 'ANAC Appalti dbt',
      line: 'Analytics-engineering pipeline for Italian public procurement data: dbt layers with 40 models and contract tests, a star schema and nine marts.',
      full: "Analytics-engineering pipeline for Italian public procurement data (ANAC Open Data, CC BY-SA 4.0): an immutable raw archive with checksums, a landing layer that redacts personal data of natural persons before writing, dbt layers with 40 models and contract tests, a star schema and nine marts for a later Power BI report, a data quality report and Dagster orchestration. The dbt docs are on GitHub Pages. The full 2024 to 2026 run and tag v0.1.0 follow.",
      links: [
        { label: 'dbt docs', href: 'https://harispaartan.github.io/anac-appalti-dbt/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/anac-appalti-dbt' }] },
    { id: 'ki-register', scene: 'model', group: 'own', name: 'KI-Register',
      line: 'EU AI Act register on Microsoft Dataverse for a fictional group with three companies, provisioned as code.',
      full: "EU AI Act register on Microsoft Dataverse for a fictional group with three companies, provisioned as code: tables, choices, relationships, security roles, forms and the model-driven app are built from TOML definitions through the Web API, and GitHub Actions deliver it as a managed solution to a test environment. Milestone 1, the register core, is done; the intake app with its approval flow and the agent come next. All data is invented, and it is not legal advice.",
      links: [
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/ki-register' }] },

    // grid: energy data and forecasting
    { id: 'energiewende-monitor', scene: 'grid', group: 'own', name: 'Energiewende-Monitor',
      line: 'German electricity-market open data as a star schema in SQL Server. A Python pipeline loads the data, and a Power BI project sits on top.',
      full: "German electricity-market open data as a star schema in SQL Server: generation, load and residual load per quarter-hour since January 2023, day-ahead prices, and installed capacity from the Marktstammdatenregister. A Python pipeline loads the data, and a Power BI project in PBIP format sits on top; its model and report were checked in Power BI Desktop against SQL, including row-level security. Publishing the report online is the next milestone.",
      links: [
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/energiewende-monitor' }] },
    { id: 'netzlast-prognose', scene: 'grid', group: 'own', name: 'Netzlast-Prognose',
      line: 'Probabilistic day-ahead forecast of German grid load with LightGBM quantile regression and conformal calibration.',
      full: "Probabilistic day-ahead forecast of German grid load (SMARD, CC BY 4.0) with LightGBM quantile regression and conformal calibration. Pre-registered backtest protocol (tag protocol-v1) over 730 test days: CRPS 42 % below the seasonal-naive baseline, with 80 % and 90 % intervals covering 80.1 % and 89.8 %. FastAPI service in a Docker image and a daily live run into a forecast-log branch. Tag v0.1.0 is still to come.",
      links: [
        { label: 'Plots', href: 'https://harispaartan.github.io/netzlast-prognose/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/netzlast-prognose' }] },
    { id: 'energie-sql-bench', scene: 'grid', group: 'own', name: 'Energie-SQL-Bench',
      line: 'Text-to-SQL benchmark in German and English on a SQL Server energy data warehouse.',
      full: "Text-to-SQL benchmark in German and English on a SQL Server energy data warehouse. 70 reference questions with gold SQL (drafted by a language model, verified by execution), a fail-closed SQL guard with a read-only login, six prompt variants, scoring with an error taxonomy and a DuckDB sample in CI. Live model runs are still pending; until then the results page shows only the pipeline test.",
      links: [
        { label: 'Results page', href: 'https://harispaartan.github.io/energie-sql-bench/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/energie-sql-bench' }] },

    // report: power bi reports
    { id: 'sales-performance-dashboard', scene: 'report', group: 'client', name: 'Sales Performance Dashboard',
      line: 'A Power BI project for a fictional outdoor-equipment wholesaler: a star schema with 22 measures and dynamic row-level security.',
      full: "A Power BI project in PBIP format for a fictional outdoor-equipment wholesaler: a star schema in TMDL with 22 measures, a time-intelligence calculation group, a field parameter and dynamic row-level security, and eight report pages with synced slicers and a tooltip page. Every headline number is reconciled with an independent pandas reference, and an HTML replica on GitHub Pages shows six of the pages with the same filters.",
      links: [
        { label: 'Live demo', href: 'https://harispaartan.github.io/sales-performance-dashboard/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/sales-performance-dashboard' }] },
    { id: 'financial-reporting-dashboard', scene: 'report', group: 'client', name: 'Financial Reporting Dashboard',
      line: 'A management P&L in Power BI for a fictional facility-services company: budget compared with closed months only, and row-level security by department.',
      full: "A management P&L in Power BI (PBIP) for a fictional facility-services company: a TMDL model with the P&L layout as its own table, one sign convention for income and cost lines, budget compared with closed months only, a full-year outlook from actuals and the Q4 forecast, and row-level security by department. The thirteen headline checks are reconciled with an independent pandas reference, and an HTML replica on GitHub Pages shows three of the six content pages.",
      links: [
        { label: 'Live demo', href: 'https://harispaartan.github.io/financial-reporting-dashboard/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/financial-reporting-dashboard' }] },
    { id: 'support-ticket-analytics', scene: 'report', group: 'client', name: 'Support Ticket Analytics',
      line: 'A Power BI project on a help-desk export of a fictional B2B software company: first response and resolution times in business hours, SLA compliance by priority and team, the backlog and its age.',
      full: "A Power BI project in PBIP format on a help-desk export of a fictional B2B software company: first response and resolution times in business hours computed in Power Query and tested against a Python twin on the same 18 cases, SLA compliance by priority and team, the backlog and its age, agent rankings through a field parameter and row-level security for team leads. 31 headline numbers are reconciled with an independent pandas reference, and an HTML replica on GitHub Pages shows four of the pages with the same filters.",
      links: [
        { label: 'Live demo', href: 'https://harispaartan.github.io/support-ticket-analytics/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/support-ticket-analytics' }] },

    // site: business apps
    { id: 'qs-baustelle', scene: 'site', group: 'company', name: 'QS Baustelle, site inspection app',
      line: 'Offline-capable Power Apps canvas app for site inspectors, covering quality inspections and schedule tracking.',
      full: "Offline-capable Power Apps canvas app for site inspectors, covering quality inspections and schedule tracking: photo capture, video upload, automatic SharePoint sync, and 45 app revisions shaped by supervisor feedback. Behind it: a SharePoint data model of 9 lists and a document library, and 11 Power Automate flows for observation numbering, photo and video filing, Excel imports, route export and Word reports emailed to a chosen recipient.",
      links: [
        { label: 'Case study', href: 'https://harispaartan.github.io/work/qs-baustelle/' },
        { label: 'Live demo of the current version', href: 'https://harispaartan.github.io/demos/qs-baustelle/' }] },
    { id: 'crm-web-part', scene: 'site', group: 'company', name: 'CRM as a SharePoint Framework web part',
      line: 'A full CRM built with SPFx in TypeScript on SharePoint lists: leads pipeline, companies, contacts, tasks, reports and OKR scoring.',
      full: "A full CRM built with SPFx in TypeScript on SharePoint lists: leads pipeline, companies, contacts, tasks, reports (hit ratio, activity, quarter results) and OKR scoring, lead creation from a pasted email, CSV, Excel-paste and vCard import, CSV export, English and German interface. Versioned releases that the supervisor deploys by dropping one file into a library.",
      links: [
        { label: 'Case study', href: 'https://harispaartan.github.io/work/crm-web-part/' },
        { label: 'Demo of version 2', href: 'https://harispaartan.github.io/demos/crm/' },
        { label: 'Earlier pitch demo', href: 'https://harispaartan.github.io/demos/nordmark-crm/' }] },
    { id: 'solution-portfolio', scene: 'site', group: 'company', name: 'Solution portfolio: CRM and QA app',
      line: 'Two take-home assignment solutions presented as one interactive page: a sales CRM on SharePoint lists with Power Apps screens, and a construction-site QA app.',
      full: "Two take-home assignment solutions presented as one interactive page: a sales CRM on SharePoint lists with Power Apps screens, and a construction-site QA app that captures photo, defect and comment and generates a structured report. Both are playable inside the presentation.",
      links: [
        { label: 'Open the presentation', href: 'https://harispaartan.github.io/demos/solution-portfolio/' },
        { label: 'All demos', href: 'https://harispaartan.github.io/demos/' }] },

    // answer: assistants and search
    { id: 'standards-assistant', scene: 'answer', group: 'company', name: 'Standards assistant for inspectors',
      line: "Answers inspectors' questions on technical standards and cites chapter and page, built on a self-made chapter index of the standard documents.",
      full: "A Copilot Studio assistant that answers inspectors' questions on technical standards and cites chapter and page, built on a self-made chapter index of the standard documents. Compared five routes against licence and data-residency limits and wrote the decision paper. Also repaired an existing invoice-archiving flow in Power Automate and fixed the root cause of its failures.",
      links: [
        { label: 'Case study', href: 'https://harispaartan.github.io/work/standards-assistant/' }] },
    { id: 'rag-pruefstand', scene: 'answer', group: 'own', name: 'RAG-Prüfstand',
      line: 'Evaluation bench for retrieval-augmented generation on five German energy laws.',
      full: "Evaluation bench for retrieval-augmented generation on five German energy laws (public domain, § 5 UrhG). 240 questions drafted by a language model, human review still pending; six retrieval variants times two chunkings, scored with Recall@k, MRR and nDCG with bootstrap intervals. In the published run, hybrid plus reranker reaches Recall@5 of 0.71 against 0.54 for BM25, and the gain comes from the reranking. LLM layer with record and replay. Results page and tag v0.1.0 follow; answer and judge runs are pending.",
      links: [
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/rag-pruefstand' }] },

    // eye: vision and machine learning
    { id: 'pixels-to-islands', scene: 'eye', group: 'research', name: 'Pixels to Islands: DINO, SelfPatch and my thesis rule',
      line: 'A from-zero course for a reader who has never met a neural network.',
      full: "A from-zero course for a reader who has never met a neural network: numbers and vectors, the Vision Transformer, DINO's student and teacher, SelfPatch's patch-level loss, and the contrastive selection rule my thesis studies. Every equation is walked with numbers you can check, every design decision gets a \"why\" card, and the labs run on real photographs with features from DINO, the released SelfPatch model and my own training runs. Four marks keep facts, real computations, toy simplifications and readings apart.",
      links: [
        { label: 'Open the course', href: 'https://harispaartan.github.io/pixels-to-islands/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/pixels-to-islands' }] },
    { id: 'facial-recognition-attendance', scene: 'eye', group: 'own', name: 'Facial recognition attendance',
      line: 'Desktop tool that recognises known faces from a webcam with OpenCV and dlib, marks attendance with timestamps and exports CSV.',
      full: "Desktop tool that recognises known faces from a webcam with OpenCV and dlib, marks attendance with timestamps and exports CSV, with a Tkinter interface and a dlib-free simple version for machines where dlib will not build.",
      links: [
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/facial-recognition-attendance' }] },
    { id: 'ml-demos', scene: 'eye', group: 'own', name: 'ML demos in the browser',
      line: 'Six small machine-learning demos that run entirely client-side, each on its own page with the interactive part next to the maths.',
      full: "Six small machine-learning demos that run entirely client-side, each on its own page with the interactive part next to the maths: TF-IDF retrieval for RAG, a transformer attention heatmap, a LoRA parameter and memory calculator, an optimiser race on a loss surface, step-by-step k-means, and a naive Bayes sentiment classifier.",
      links: [
        { label: 'Live demo', href: 'https://harispaartan.github.io/ml-demos/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/ml-demos' }] },

    // systems: websites and systems
    { id: 's01-website-demos', scene: 'systems', group: 'company', name: 'S01 website demos',
      line: 'Six fully navigable redesign demos of s01-pm.de in German and English, generated from one bilingual content source.',
      full: "Six fully navigable redesign demos of s01-pm.de in German and English, generated from one bilingual content source by a Node static generator with a component kit and a motion system. Unit tests and an output checker validate links, translations and colour contrast on every push to main; Playwright scripts measure the layout at up to seven viewport widths.",
      links: [
        { label: 'Case study', href: 'https://harispaartan.github.io/work/s01-website-demos/' },
        { label: 'Open the gallery', href: 'https://harispaartan.github.io/s01-demos/' },
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/s01-demos' }] },
    { id: 'orbit-career-workspace', scene: 'systems', group: 'own', name: 'Orbit, a local career workspace',
      line: 'Electron app on top of the open-source Career Ops engine: profiles with isolated workspaces, pipeline, discovery, CV intake, practice interviews and five themes.',
      full: "Electron app on top of the open-source Career Ops engine: profiles with isolated workspaces, pipeline, discovery, CV intake, practice interviews and five themes. React and Vite renderer, Electron main process, 896 unit tests.",
      links: [
        { label: 'Source', href: 'https://github.com/HARISPAARTAN/orbit-career-workspace' }] },
    { id: 'nas-backup', scene: 'systems', group: 'company', name: 'NAS with automatic backup and surveillance',
      line: 'A Synology NAS for the company, which I ordered and set up, with automatic backups, a second copy in the cloud and one surveillance camera.',
      full: 'A Synology NAS for the company, which I ordered and set up, with automatic backups, a second copy in the cloud and one surveillance camera.',
      links: [] }
  ],

  // One entry per scene, in show order. "say" is the caption's headline for the whole scene; "screens" has one
  // short line per screen, shown while that screen is current. "labels" are pinned to the scene's named anchors
  // between u "from" and "to" (the playing part of a scene, u 0.12 to 0.80, is shared evenly by its screens).
  scenes: [
    { id: 'sheet', title: 'Follow the row', rail: 'Start', step: 'Start', kind: '',
      say: 'Follow one row of data from a messy sheet through every kind of work I do.',
      work: 'Each stop on the way is one kind of work, with the projects that show it.',
      screens: [
        'A sheet of cells with one amber row.',
        'The row lifts out of the sheet.',
        'The sheet is a city plan; the row becomes a street.'],
      labels: [
        { anchor: 'row', text: 'one row of data', from: 0.08, to: 0.34 },
        { anchor: 'row', text: 'export.xlsx · example data', from: 0.36, to: 0.58 },
        { anchor: 'city', text: 'the city ahead', from: 0.6, to: 0.84 }] },
    { id: 'cleanup', title: 'The mess', rail: 'The mess', step: 'The mess', kind: 'Data cleaning and spreadsheets',
      say: 'The row arrives crooked and doubled, and a wave of order turns the mess into one clean table.',
      work: 'I build tools that clean messy exports and turn spreadsheets into checked reports.',
      screens: [
        'A table in disorder: doubled, empty and crooked cells.',
        'A wave of order sweeps across it, with the same settings every run.',
        'The table is clean; the rejects land in their own file.',
        'Twelve weekly workbooks become one checked, formatted report.',
        'A table opens in an explorer with filters and charts.'],
      labels: [
        { anchor: 'mess', text: 'doubled · empty · crooked', from: 0.13, to: 0.26 },
        { anchor: 'wave', text: 'same settings, every run', from: 0.26, to: 0.39 },
        { anchor: 'table', text: 'one clean table', from: 0.4, to: 0.53 },
        { anchor: 'tray', text: 'rejects, kept in their own file', from: 0.4, to: 0.53 },
        { anchor: 'merge', text: 'twelve workbooks, one report', from: 0.53, to: 0.66 },
        { anchor: 'explorer', text: 'filters and charts', from: 0.67, to: 0.8 }] },
    { id: 'inbox', title: 'The inbox', rail: 'The inbox', step: 'The inbox', kind: 'Documents',
      say: 'The row arrives on paper, and its fields are lifted out and checked.',
      work: 'I build tools that read, check, anonymize and register documents.',
      screens: [
        'PDFs, scans and invoices land on a desk.',
        'One ID page is read, and its fields lift out as cards.',
        'Names on a page are deleted from the file.',
        'An invoice passes a checking gate and gets an archive name.',
        'A folder becomes a register; by default the documents stay on this computer.'],
      labels: [
        { anchor: 'stack', text: 'PDFs, scans, invoices', from: 0.13, to: 0.26 },
        { anchor: 'fields', text: 'fields read from a PDF', from: 0.26, to: 0.39 },
        { anchor: 'redact', text: 'names removed', from: 0.4, to: 0.53 },
        { anchor: 'check', text: 'e-invoice, checked', from: 0.53, to: 0.66 },
        { anchor: 'register', text: 'one row per document', from: 0.67, to: 0.8 },
        { anchor: 'box', text: 'stays on this computer by default', from: 0.69, to: 0.8 }] },
    { id: 'model', title: 'The model', rail: 'The model', step: 'The model', kind: 'Data pipelines and models',
      say: 'The clean row runs through a chain of tables, with tests on the way.',
      work: 'I build data pipelines and data models with tests and contracts.',
      screens: [
        'Source, staging and final tables, joined by flowing lines.',
        'The row passes the test gates one by one.',
        'A test catches a bad row; the good row reaches the final table.',
        "A register's tables are created from text definitions."],
      labels: [
        { anchor: 'source', text: 'raw source, kept as it came', from: 0.13, to: 0.29 },
        { anchor: 'gate2', text: 'test · no empty keys', from: 0.29, to: 0.46 },
        { anchor: 'mart', text: 'data mart, built for a report', from: 0.5, to: 0.63 },
        { anchor: 'gate3', text: 'test · the contract holds', from: 0.46, to: 0.63 },
        { anchor: 'schema', text: 'tables from text files', from: 0.63, to: 0.8 }] },
    { id: 'grid', title: 'The grid', rail: 'The grid', step: 'The grid', kind: 'Energy data and forecasting',
      say: 'The row becomes one quarter-hour of electricity demand, and a forecast reaches out ahead of it.',
      work: 'I work with open energy-market data and build a forecast that states its own range.',
      screens: [
        'Hills shaped like a day of electricity demand, with turbines.',
        'The forecast opens ahead of the row, with its range.',
        'A benchmark question with its reference query runs on the warehouse.',
        'Looking back along the forecast to the day of demand.'],
      labels: [
        { anchor: 'turbine', text: 'wind power', from: 0.12, to: 0.24 },
        { anchor: 'peak', text: 'evening peak', from: 0.14, to: 0.29 },
        { anchor: 'forecast', text: 'forecast with its range', from: 0.29, to: 0.46 },
        { anchor: 'query', text: 'text-to-SQL benchmark', from: 0.46, to: 0.63 },
        { anchor: 'peak', text: 'one day of demand · example data', from: 0.63, to: 0.8 }] },
    { id: 'report', title: 'The report', rail: 'The report', step: 'The report', kind: 'Power BI reports',
      say: 'The row is now one number on a report, and one click on a slicer regroups every chart.',
      work: 'I build Power BI reports whose numbers are checked against an independent reference.',
      screens: [
        'A dashboard of glass hangs in the dark.',
        'A slicer clicks, and every chart regroups.',
        'Three report pages side by side: sales, finance, support.',
        'Each headline number meets its independent check, and the two match.'],
      labels: [
        { anchor: 'kpi', text: 'headline number · example data', from: 0.13, to: 0.29 },
        { anchor: 'slicer', text: 'slicer', from: 0.29, to: 0.46 },
        { anchor: 'bars', text: 'every chart follows the filter', from: 0.31, to: 0.46 },
        { anchor: 'pages', text: 'sales · finance · support', from: 0.46, to: 0.63 },
        { anchor: 'match', text: 'number and check agree', from: 0.63, to: 0.8 }] },
    { id: 'site', title: 'The site', rail: 'The site', step: 'The site', kind: 'Business apps',
      say: 'On a building site the row becomes one finding, recorded on a phone, filed and sent out as a report.',
      work: 'I build business apps and workflow automation that people use in their daily work.',
      screens: [
        'A building goes up floor by floor under a crane.',
        'A finding is marked on the building and runs to a phone.',
        'It is filed, and the report leaves by email.',
        'Leads move through the stages of a pipeline.'],
      labels: [
        { anchor: 'floor', text: 'the next floor', from: 0.13, to: 0.29 },
        { anchor: 'phone', text: 'works offline', from: 0.29, to: 0.46 },
        { anchor: 'filed', text: 'filed, then sent as a report', from: 0.46, to: 0.63 },
        { anchor: 'board', text: 'leads pipeline', from: 0.63, to: 0.8 }] },
    { id: 'answer', title: 'The answer', rail: 'The answer', step: 'The answer', kind: 'Assistants and search',
      say: 'The row becomes a question, and a beam of light finds the one passage that answers it.',
      work: 'I build a prototype assistant that cites chapter and page, and a bench that tests search.',
      screens: [
        'Hundreds of pages float in the dark.',
        'A beam sweeps the pages and settles on one passage.',
        'The answer appears with its chapter and page.',
        'A test bench asks many questions and compares search methods.'],
      labels: [
        { anchor: 'beam', text: 'the question', from: 0.13, to: 0.29 },
        { anchor: 'page', text: 'the passage', from: 0.29, to: 0.46 },
        { anchor: 'answer', text: 'answer, cited by chapter and page', from: 0.46, to: 0.63 },
        { anchor: 'bench', text: 'which search finds more', from: 0.63, to: 0.8 }] },
    { id: 'eye', title: 'The eye', rail: 'The eye', step: 'The eye', kind: 'Vision and machine learning',
      say: 'The row becomes a picture, and its pixels sort themselves into objects without labels.',
      work: 'My thesis studies finding objects in pictures without labels. I also build small vision and learning demos.',
      screens: [
        'A picture made of pixels: a hill, a sun, a house.',
        'The pixels break apart into separate islands, without labels.',
        'A face is turned into numbers and matched to known faces.',
        'Learning toys: points form groups, a ball finds the valley, a word weighs the others.'],
      labels: [
        { anchor: 'picture', text: 'pixels', from: 0.13, to: 0.29 },
        { anchor: 'islands', text: 'objects found without labels', from: 0.29, to: 0.46 },
        { anchor: 'face', text: 'encoded, then matched', from: 0.46, to: 0.63 },
        { anchor: 'toys', text: 'clustering · gradient descent · attention', from: 0.63, to: 0.8 }] },
    { id: 'systems', title: 'The systems', rail: 'The systems', step: 'The systems', kind: 'Websites and systems',
      say: 'The row ends up on a website, in a desktop app and in a storage box that keeps it safe.',
      work: 'I build websites and desktop apps, and I set up a storage box for the company with automatic backups and a second copy in the cloud.',
      screens: [
        'Six website designs flip past like pages.',
        'A desktop app opens with its pipeline.',
        'Files reach the storage box on their own; a copy goes to the cloud.',
        'One surveillance camera is connected to the box; the row is safe in two places.'],
      labels: [
        { anchor: 'sites', text: 'six demo redesigns', from: 0.13, to: 0.29 },
        { anchor: 'app', text: 'desktop app', from: 0.29, to: 0.46 },
        { anchor: 'nas', text: 'automatic backup', from: 0.46, to: 0.63 },
        { anchor: 'copy', text: 'second copy in the cloud', from: 0.5, to: 0.63 },
        { anchor: 'cams', text: 'one surveillance camera', from: 0.63, to: 0.8 }] },
    { id: 'wall', title: 'All of it', rail: 'All of it', step: 'All of it', kind: 'Every project, one light each',
      say: 'Every stop is a district of one city at night, with one light for each project.',
      work: 'Company apps, client work, my own projects and my research, in one place.',
      screens: [
        'The row rides into the city.',
        'The districts light up, one for each kind of work.',
        'One light for each project, in its district.',
        'The whole city at night, with my name on its tallest tower.'],
      labels: [] }
  ],

  // Small texts of the interface.
  ui: {
    skip: 'Skip to all projects',
    cue: 'Scroll and follow the row',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Select and copy',
    copyLabel: 'Copy the email address',
    allProjects: 'All projects',
    scenesButton: 'Scenes',
    scenesNav: 'Scenes of the show',
    stepOf: '/',
    screenOf: 'of',
    projectsHeading: 'Projects',
    wallLink: 'See all projects, grouped by kind of work',
    indexKicker: 'Index',
    indexTitle: 'All projects',
    indexLead: 'Every project from the scenes above, grouped by the kind of work it shows.',
    filterKind: 'Kind of work',
    filterGroup: 'Where it comes from',
    filterAll: 'All',
    showing: 'Showing',
    showingOf: 'of',
    showingTail: 'projects',
    none: 'No project matches both filters.',
    reset: 'Show all',
    exampleData: 'The scenes on this page use example data.',
    finaleLine: 'DATA · REPORTS · APPS',
    prevScreen: 'Previous screen',
    nextScreen: 'Next screen',
    stepsNav: 'Step through the show'
  }
};
