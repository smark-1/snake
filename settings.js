// Configuration is loaded from config.js (gitignored) or injected at deploy time
// via window.SNAKE_CONFIG. Do not commit your SheetDB API key to source control.
// Note: any key sent to the browser is public. Rotate any key that was ever
// committed to this repo, and proxy writes through a backend if they must be private.
const config = window.SNAKE_CONFIG || {};

const SHEETDB_API_KEY = config.SHEETDB_API_KEY || "";
const SHEETDB_LEADERBOARD_SHEET = config.SHEETDB_LEADERBOARD_SHEET || "Sheet2";

// setting for how many milliseconds till the high scores cache gets updated
// this is per user so the leader board can look very different for different users
// it caches it because SheetDB has a limit for free accounts per month so depending on how often this is used or if you have a paid account you can change this to be real time
// to see changes user must refresh page
const MINUTES = 1000 * 60;
const HOURS = MINUTES * 60;
const SECONDS_TILL_NEXT_REFRESH_SCORE = config.SECONDS_TILL_NEXT_REFRESH_SCORE || HOURS * 24;
