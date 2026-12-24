# Snake
my first javascript game

a simple game of snake with skins, leaderboard and high scores

## Configuration
Copy `config.example.js` to `config.js` (gitignored) and set your SheetDB values:

```js
window.SNAKE_CONFIG = {
    SHEETDB_API_KEY: "your-key-here",
    SHEETDB_LEADERBOARD_SHEET: "Sheet2",
    SECONDS_TILL_NEXT_REFRESH_SCORE: 1000 * 60 * 60 * 24
};
```

For deployments, inject `window.SNAKE_CONFIG` at build/deploy time instead of committing a key.

**Security note:** anything shipped to the browser is public, so a SheetDB API key in client-side code lets anyone write to your sheet. The original key used in this repo is already in git history — **rotate it in SheetDB** before going live. For a private write key, proxy score submissions through a small server endpoint instead.

### messages.html is to display messages to your users right away
put whatever you want in messages.html to be show to your users within a few seconds of saving
