// Runs automatically before `npm run dev`, `build` and `preview`.
// Gives a friendly message if Node.js is too old, instead of a confusing error.
const REQUIRED = [22, 23, 4];
const have = process.versions.node.split('.').map(Number);

const tooOld = (() => {
  for (let i = 0; i < 3; i++) {
    if (have[i] > REQUIRED[i]) return false;
    if (have[i] < REQUIRED[i]) return true;
  }
  return false;
})();

if (tooOld) {
  console.error(`
Your Node.js is v${process.versions.node}, but this project needs v${REQUIRED.join('.')} or newer.

Easiest fix:
  1. Install the latest "LTS" version from https://nodejs.org
  2. Close and reopen VS Code (or your terminal)
  3. Run:  npm install   and then   npm run dev

Can't update Node.js? Open package.json, change  "astro": "7.5.2"  to  "astro": "5.18.2",
run  npm install,  then  npm run dev.  The site works on both versions.
`);
  process.exit(1);
}
