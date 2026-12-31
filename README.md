# PDF Form Filler

Open any PDF form or a photo of one, answer plain questions, and get the form filled.

- Finds typing fields, letter boxes, tick boxes, blank boxes and underlined blanks, then turns them into questions.
- Write or say a few sentences about yourself and press **Fill the form**.
- Add text, ticks and a signature anywhere on the page, then save a new PDF.
- Reads scanned forms in English.
- Everything runs in the browser. Forms and answers are not uploaded or stored.

It uses set rules, not an AI service, so check every answer before you send a form.

To run it on a computer: `python3 -m http.server`, then open http://localhost:8000. No build step.

Uses [PDF.js](https://mozilla.github.io/pdf.js/) and [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0) and [pdf-lib](https://pdf-lib.js.org/) (MIT). Licences are in `lib/`.
