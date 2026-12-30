const SECRET = 'PUT-YOUR-SECRET-HERE';
const GAME_URL = 'https://PUT-YOUR-GAME-ADDRESS-HERE/';

function sign(text) {
  return Utilities.computeHmacSha256Signature(text, SECRET)
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}

function onSubmit(e) {
  const email = e.response.getRespondentEmail();
  const id = sign(email.toLowerCase());
  MailApp.sendEmail(email, 'Your 100 Points game link',
    'You get one game. If the page closes, open this link again to continue:\n' +
    GAME_URL + '?t=' + id + '.' + sign(id));
}
