# Home workout

A 7-day home routine with a picture for every exercise, and a private workout log for two people.

- **Page:** plain HTML, CSS and JavaScript. No build step. Open `index.html` through any web server.
- **Publish a change:** GitHub Pages serves the `gh-pages` branch. After pushing to `main`, run `git push origin main:gh-pages`.
- **Change the plan:** edit `data.js`. `EX` holds the exercises and `DAYS` holds the week.
- **Online log:** see [aws/README.md](aws/README.md). Until it is set up, workouts stay on the phone.
- **Stretch and elliptical pictures:** drawn by `python3 tools/draw-stretches.py`.

Workout logs, names and email addresses are never stored in this repository.

## Credits

- Strength drawings (`img/e*.svg`) by [Everkinetic](https://github.com/everkinetic/data), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), unchanged.
- Muscle map shapes (`body.js`) from [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter), MIT, © 2020 GV79.
- [Archivo](https://fonts.google.com/specimen/Archivo) typeface, SIL Open Font License 1.1.
