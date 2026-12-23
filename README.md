# Alpha / Beta

A mobile-first, two-page website. No external packages, database, paid API, account system or API keys.

## How it works
- Each IST clock minute gets two deterministic pseudo-random values (₹200–₹1,000), in multiples of ₹10. Exactly 50% of the current value is displayed below it; choose the full or 50% value using the corresponding green button.
- The larger value is strictly greater than twice the smaller value. In every fixed two-minute block each page is higher once, with the order randomized.
- Both values change at the start of the next clock minute; a server time endpoint keeps devices synchronized even if device clocks differ.
- The two green placement buttons add either the full amount or its exact half to Total Bet. They share one placement per page per minute; pressing either locks both until the next minute. If you do nothing, nothing is added.
- Reset clears that page's total and number of placements. It does not enable a second placement in the same minute.
- Totals and placement locks are kept in localStorage, separately for Alpha and Beta, on each browser/device. Refreshing and reopening on the same browser preserves them. Clearing browser storage clears them. Amounts are synchronized across devices, not totals.
- If the clock endpoint cannot be reached, the website uses the last synced clock or the device clock. Devices with incorrect clocks may then differ temporarily. Network latency can also cause brief differences near a minute boundary.

## Run locally
Install Node.js if not already installed. In the project directory:
```bash
npm start
```
Open http://localhost:3000. Run `npm test` to check generation and placement logic.

## Deploy to Vercel
1. Extract this ZIP.
2. Create a GitHub repository and upload the contents of the extracted project directory (the folder containing vercel.json).
3. Go to Vercel, select Add New > Project, and import the GitHub repository.
4. Framework Preset: Other. The included vercel.json specifies public as the output directory and no build command. No environment variables are needed.
5. Deploy. Open the generated URL. Alpha and Beta are also accessible at /alpha and /beta.
6. The /api/time endpoint uses a minimal Vercel Function; it is called when each page loads, every five minutes while visible, and on reconnect/resume. Vercel free-tier limits and eligibility apply. No paid resources are required by this project.

## Files
- public/alpha.html and public/beta.html — pages
- public/index.html — Alpha landing page
- public/assets/style.css — design
- public/assets/app.mjs — clock, interactions and local storage
- public/assets/amounts.mjs — deterministic amount generation and placement logic
- api/time.js — server time endpoint
- vercel.json — deployment configuration
- dev.mjs — local server
- tests/amounts.test.mjs — logic tests
