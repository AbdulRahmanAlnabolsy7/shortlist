# Shortlist | Smart Shopping Assistant

Shortlist is a local portfolio demo for comparing fictional headphones. Pick two or three products, compare their sample specs, and open the exact review supporting each takeaway.

## Run locally

Requires Node.js 22 or newer. No npm dependencies, API keys, or network services.

```sh
npm test
npm start
```

Open <http://127.0.0.1:3030>. To use another local port: `PORT=3031 npm start`.

## Demo in 30 seconds

1. Pick **Drift Air** and **Halo Quiet**.
2. Select **Compare picks** and read the spec table.
3. Open a citation beside Halo Quiet's noise-cancellation takeaway. It shows one of the exact sample reviews behind the count.
4. Add **Pixel Loop** and repeat. Its microphone can appear under both liked features and trade-offs because reviewers tagged different experiences.

## Implementation

- The frontend uses plain HTML/CSS and JavaScript with an accessible native dialog for review citations.
- Node's HTTP server serves the interface and the two read-only endpoints, `GET /api/catalog` and `GET /api/compare?id=drift&id=halo`.
- The comparison groups **human-authored theme labels** by sentiment and sorts them by mention count. It does not run a model, infer sentiment from free text, or fetch reviews. Every displayed mention links to its same-product evidence.
- Product names, prices, specifications, and reviews are fictional. The app does not offer buying advice, scrape websites, or collect personal information. A model-backed summarizer could be added later only with licensed reviews and checks that every claim cites real supporting evidence.

The integration tests cover rendering the HTTP entry point, catalog metadata, two- and three-item comparisons, contradictory review signals, citation integrity, and input errors. The demo is designed to run on localhost; it has not been deployed.

For an optional desktop and mobile UI smoke test with Chromium installed: `node scripts/smoke-ui.mjs`. Set `CHROMIUM` to the binary path if it is not on your PATH.
