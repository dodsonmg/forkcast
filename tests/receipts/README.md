# Forkcast receipt review

These are the regression fixtures introduced for v0.5. The dashboard runs offline and keeps decisions in browser storage. No photos, notes or decisions are sent to Forkcast. Never commit private checks, card details or personal review exports.

## Reproduce the baseline

From this folder with Node 22 or newer, run these commands.

```sh
npm ci --ignore-scripts
npm test
npm run dashboard
```

Open `dist/index.html` directly, or serve only that folder with `python3 -m http.server 3000 --bind 127.0.0.1 --directory dist`. Keep a copy of the HTML and export review JSON before changing devices. Import validates image hashes. A review is a set of human decisions, separate from the OCR baseline. Choose Keep for representative cases, Edge case for useful stress tests, Skip for irrelevant checks. Flag incorrect labels in notes. The pending filter advances when a decision is made.

## Results and limits

| Source | Total appeared | Reference matches |
|---|---:|---:|
| Indonesian restaurant, café and bakery photos | 7/15 | 70/149 |
| Synthetic US checks | 5/5 | 50/50 |

Tesseract.js 6.0.1, English 4.0.0 model, single block, Node 24 on Linux. Dependencies and model are local after install. We compare normalized item name phrases and exact signed amount tokens, with currency symbols ignored and punctuation retained in amounts. Each match consumes one occurrence. Synthetic checks also cover named adjustments by value. Results measure text presence only. Subtotals can match totals by coincidence, names can cross lines, amounts can be on the wrong row, and source labels can be wrong. Missing text is recorded as a failure. No parser, line assignment, reconciliation or field accuracy is implied.

`npm test` reruns recognition, checks input hashes and fails on lost reference hits. Raw text drift is reported. Improvements do not silently replace the baseline. Review changes against the images, then use `npm run baseline` only when intentionally updating expectations. Inspect and commit the diff, then rebuild the dashboard. The Pages workflow also runs this suite before deployment.

Real photos were selected for relevant line items, repeated units, discounts, lighting, tilt and legibility. Crops remove most surrounding context. They cannot measure full-page detection or American tax and tipping conventions. Add permission-cleared US phone photos with whole checks, handwritten tips, glare and long receipts before judging mobile readiness.

## Credits and license

The 15 cord-* JPEGs and associated reference labels are adapted from [CORD v2, NAVER CLOVA / Clova AI](https://huggingface.co/datasets/naver-clova-ix/cord-v2/tree/7f0115a4b758a71d6473b8d085751692da2fef98), test split, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [original project and citation](https://github.com/clovaai/cord). Each ID suffix is the zero-based test row. Images were cropped around food and total rows, resized to at most 1200 pixels wide and re-encoded. Selected labels come from gt_parse menu names, prices and total_price. Preserve attribution with copies.

The five usd-* PNGs are original synthetic Forkcast test cases rendered from controlled text. No real customer, card or venue details are used. The fixtures are outside the app's public directory and excluded from the production bundle.

## RapidOCR comparison

Choose Recognition engine in the dashboard. Both engines use the same source images and score.cjs. Review decisions belong to the image across engines. RapidOCR found 122/149 reference values including 9/15 totals on the real crops, and 49/50 including all five totals on the synthetic set. The first three real crops scored 5/7, 6/13 and 5/5 versus 1/7, 5/13 and 1/5 for Tesseract. Some lines are reordered, so the match count overstates usable item extraction.

Reproduce in an isolated Python 3.12 environment from this directory.

```sh
python -m pip install rapidocr-onnxruntime==1.4.4 onnxruntime==1.32.0 opencv-python==5.1.0.95
python rapid.py > rapid.candidate.json
diff -u rapid.json rapid.candidate.json
```

Inspect changes before replacing rapid.json. Run npm run dashboard to regenerate. This optional CPU benchmark uses bundled models. It does not demonstrate iPhone compatibility. CI recomputes the Tesseract baseline and verifies frozen RapidOCR input hashes without installing Python or making paid API calls.

## Optional OpenAI comparison

Run `node vision.cjs` for an offline preflight and `node --test vision.test.cjs` for scoring tests. CI runs only these offline checks for this provider. No Supabase project is involved.

Only after approving the provider, image transmission, retention policy and budget, supply OPENAI_API_KEY via a secure runtime secret and run `node vision.cjs --live` from this directory. Never commit a key or put it in the frontend. This sends the 20 public fixtures to OpenAI with store disabled. Standard provider abuse-monitoring retention may still apply. The script stops on errors and refuses to overwrite vision-results.jsonl. Inspect any partial run before authorizing more calls.

The [GPT-4.1 mini model page](https://developers.openai.com/api/docs/models/gpt-4.1-mini/) lists $0.40/M input and $1.60/M output tokens. Verify pricing before a paid run. Twenty requests at a 10,000 input token allowance and 1,800 output token limit reserve $0.1376 in the estimate. This is an application check against $1 for one run, not an account billing cap. Compare extracted totals and matched item/line-price pairs separately from raw recognition. Review quantity and charge classification manually because the fixture labels are incomplete.

### Recorded comparison
The dashboard opens on the frozen predictions from [run 50862275600](https://github.com/dodsonmg/forkcast/actions/runs/50862275600). Switch engines to compare the transcription. Expand AI items and charges for extracted fields. In the strict comparison, cord-045 reads 88.000 against 88,000 and usd-03 separates the leading 2 from House pizza into quantity. Both differences count as misses. Inspect the photos before drawing conclusions.

[Benchmark run](https://github.com/dodsonmg/forkcast/actions/runs/50862275600) used GPT-4.1 mini (2025-04-14). The 15 CORD photographs yielded 145/149 reference text matches, 64/67 item-price pairs, 6 unmatched predicted rows and 14/15 correct structured totals. The 5 synthetic USD images yielded 50/50, 15/16, 1 and 5/5 respectively. Mean elapsed time was 3.71 s for photos and 2.84 s for synthetic examples. The token-based estimate was $0.012216 total. These are preliminary matches against fixture annotations. Quantity, discounts, human corrections and representative US photo accuracy still need review.
