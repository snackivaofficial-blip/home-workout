# Home workout

A 7-day home routine with a picture for every exercise, and a private workout log for two people.

- **Page:** plain HTML, CSS and JavaScript. No build step. Open `index.html` through any web server.
- **Publish a change:** GitHub Pages serves the `gh-pages` branch. After pushing to `main`, run `git push origin main:gh-pages`.
- **Change the plan:** edit `data.js`. `EX` holds the exercises and `DAYS` holds the week.
- **Online log:** see [aws/README.md](aws/README.md). Until it is set up, workouts stay on the phone.
- **Exercise pictures:** rendered from a posed 3D figure in `tools/figure`. Poses are in `poses.js`. To redraw: `cd tools/figure && npm install && python3 serve.py`, then in a second terminal `node render.mjs ../../img 720` (add exercise ids to redraw only those).

Workout logs, names and email addresses are never stored in this repository.

## Credits

- The 3D body and its rig come from [MakeHuman](https://github.com/makehumancommunity/makehuman), CC0. The figure is computer-made, not a real person.
- Muscle map shapes (`body.js`) from [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter), MIT, © 2020 GV79.
- [Archivo](https://fonts.google.com/specimen/Archivo) typeface, SIL Open Font License 1.1.
