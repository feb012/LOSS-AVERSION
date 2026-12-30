# 100 Points

## Run on your computer
1. Install Node.js 24 or newer.
2. In this folder, run `npm start`.
3. Open http://localhost:3000

## Put it online
Use any host that runs a Node.js app **and keeps files on a persistent disk**.
- Start command: `npm start`
- Set `DB_FILE` to a path on the persistent disk, for example `/data/scores.db`.
  Without a persistent disk, rankings can disappear on restart or redeploy.
- The host usually sets `PORT` for you.

Run one copy of the server only, because games in progress are kept in its memory.

## Google Form links
Set `SECRET` to a long random string before `npm start`. Put the same string and your
game address in `google-form-script.js`, then paste it into the Form's Apps Script and add
an "On form submit" trigger for `onSubmit`. Each email address gets one game.
