# PDF Form Filler

Open any PDF form or a photo of one, answer plain questions, and get the form filled.

- Finds typing fields, letter boxes, tick boxes, blank boxes and underlined blanks, then turns them into questions.
- Write or say a few sentences about yourself and press **Fill the form**.
- Add text, ticks, symbols, shapes, highlights, pictures and a signature anywhere on the page. Choose the font, size and colour.
- Or chat: it asks one question at a time, and you type or speak.
- Save your own details in your browser, so names are always spelled right.
- Choose a cross or a tick for boxes.
- Mark any question **Not needed** to leave it empty.
- Change words that are already on the page, or cover them.
- Pick dates from a calendar, and common answers from lists.
- Join PDFs and photos. Move, turn, add and delete pages.
- Start from a blank page.
- Download a PDF or pictures, save to a folder you choose, share, print, or save unfinished work and carry on later.
- Reads scanned forms in English.
- Everything runs in the browser. Forms and answers are not uploaded or stored.

It uses set rules, not an AI service, so check every answer before you send a form.

To run it on a computer: `python3 -m http.server`, then open http://localhost:8000. No build step.

Uses [PDF.js](https://mozilla.github.io/pdf.js/) and [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0) and [pdf-lib](https://pdf-lib.js.org/) (MIT). Fonts are Baloo 2 and Mukta (SIL Open Font License). Licences are in `lib/`.
