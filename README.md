# Alpha / Beta

A mobile-first, two-page website. No external packages, database, paid API, account system or API keys.

## How it works
- Each IST clock minute gets two deterministic pseudo-random main values (₹200–₹1,000), in multiples of ₹10.
- The higher main amount strictly exceeds twice the lower main amount; each page is higher once in each two-minute block. Both pages have the same main platform, so the strict ratio applies to each corresponding platform.
- Daman normally receives the main amount; DM Win and Raja each receive exactly half. Every 5 or 6 clock minutes, one of DM Win or Raja receives the main amount for one minute, and the other two platforms each receive half. The sequence is deterministic across devices and balances the exception platforms, never repeating one more than twice in a row.
- One green Placed button records all three amounts to separate platform totals, once per page per minute. Reset clears all totals and counts without enabling another placement in the same minute.
- Totals and locks are saved independently per page and browser/device. A previous version's combined total is preserved as a separately labeled unallocated total, because historical platform amounts cannot be reconstructed. Reset clears it too. Clearing browser storage clears saved totals. Current amounts are synchronized across devices, not totals.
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
