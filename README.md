# Satoshi coins model

A model from [Event Neutral](https://eventneutral.com): when will Satoshi Nakamoto's coins move? One curve, the chance the coins have moved by each date to 2075, read off at the dates of Kalshi's `KXSATOSHIBTCYEAR` markets, Polymarket's "Will Satoshi move any Bitcoin by...?" and Metaculus question 3733.

- `index.html`: the Question page (served at satoshi-coins-model.eventneutral.com; pushing `main` publishes). `rules/`: each venue's rules.
- `model/`: the interactive Model page. `model/model.js` holds the maths: owner, theft and tail branches combined as "any one happens", each a chain of conditions.
- `model/inputs.json`: the forecast's inputs, from the workbook `Satoshi curve inputs.xlsx`. Edit inputs here only.
- The look shared by Event Neutral pages (styles, light/dark switch, D3, sliders) is loaded from `https://eventneutral.com/kit/v1/`. Its source is in the `event-neutral-site` repository.

## At each update

1. Check for a quantum-computing milestone, a post-quantum BIP activation, a change to Arkham's Satoshi label, or any sign of life from Satoshi.
2. Add a line to the Model page's update log.

---

Started 2026-12-03. Nothing here is financial advice.

License: MIT, see [LICENSE](LICENSE).
