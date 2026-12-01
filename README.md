# Follow the Row

A scroll-driven 3D page about my work. One row of data travels from a messy spreadsheet through every kind of work I do: cleaning, documents, data models, energy data, reports, business apps, search, vision, websites. It has thirteen scenes and ends in a city at night where every project is one light.

Live: https://harispaartan.github.io/follow-the-row/

![The last scene: a city at night, one light for each project](assets/og.png)

## The thirteen scenes

| # | Scene | Kind of work |
|---|-------|--------------|
| 1 | Follow the row | The start: one row of data in a sheet |
| 2 | The mess | Data cleaning and spreadsheets |
| 3 | The inbox | Documents |
| 4 | The model | Data pipelines and models |
| 5 | The grid | Energy data and forecasting |
| 6 | The report | Power BI reports |
| 7 | The site | Business apps |
| 8 | The answer | Assistants and search |
| 9 | The eye | Vision and machine learning |
| 10 | The systems | Websites and systems |
| 11 | The planets | Nine kinds of work and 26 projects, seen as one system |
| 12 | The thread | Every result is made row by row |
| 13 | All of it | Every project, one light each |

## Project stories

Thirteen of the projects have a page of their own. They are in English, German and Italian.

- [Energiewende-Monitor](projects/energiewende-monitor/)
- [ANAC Appalti dbt](projects/anac-appalti-dbt/)
- [Netzlast-Prognose](projects/netzlast-prognose/)
- [QS Baustelle, site inspection app](projects/qs-baustelle/)
- [E-Rechnung-Eingang](projects/e-rechnung-eingang/)
- [Pixels to Islands: DINO, SelfPatch and my thesis rule](projects/pixels-to-islands/)
- [ML demos in the browser](projects/ml-demos/)
- [RAG-Prüfstand](projects/rag-pruefstand/)
- [Support Ticket Analytics](projects/support-ticket-analytics/)
- [Sales Performance Dashboard](projects/sales-performance-dashboard/)
- [Energie-SQL-Bench](projects/energie-sql-bench/)
- [Facial recognition attendance](projects/facial-recognition-attendance/)
- [Excel Reporting Automation](projects/excel-reporting-automation/)

## How it works

- One pool of points (300,000 on a normal screen, 80,000 in the light mode for phones and weaker machines) re-forms from scene to scene.
- three.js 0.170 is stored in `vendor/`. There is no framework and no build tool apart from one Python script.
- `build.py` puts the files in `src/` into one HTML file, `index.html`: the plan of the scenes, the words, the engine, the thirteen scenes, the interface and the start script.
- With reduced motion the clock stands still and the page shows still pictures.
- Without WebGL the page falls back to a plain page with the same text and links.
- Fonts (Inter, JetBrains Mono, Space Grotesk) are served from `assets/fonts/`.

## Run it locally

```
python -m http.server
```

Run it in this folder, then open the address it prints. The page needs a server; opening `index.html` straight from disk does not work, because the browser blocks the script modules.

To rebuild `index.html` from `src/`:

```
python build.py
```

## A note on the content

Company apps are shown as demos under a fictional company name with invented data. Client projects use fictional clients and invented data; the original clients' names and data are not used. The numbers on charts are example data unless a page says otherwise.

## Licences

- The code is MIT, see `LICENSE`.
- three.js is MIT, see `vendor/three.LICENSE.txt`.
- The fonts are under the SIL Open Font License, see `assets/fonts/LICENSES.md`.
- The project pages name their own data sources.

## Contact

- E-mail: harikaranharithas@gmail.com
- LinkedIn: https://www.linkedin.com/in/harikaran-harithas
- GitHub: https://github.com/HARISPAARTAN
