# Receipt implementation plan

[Product rules](SPEC.md#3-financial-and-receipt-rules) apply to all paths. Keep Split available without a date or restaurant.

## v0.5 • Capture, review and publish

1. Establish an OCR baseline. [Review the sample set](tests/receipts/README.md), verify expected text against images and record raw recognition separately from parsing. Validate on 15–20 representative real checks before claiming field accuracy.
2. Build a local receipt draft with stable line IDs, integer cents and editable item names, quantities, unit prices, line totals, discounts, tax, charges, gratuity and printed total. Manual entry works with OCR unavailable.
3. Lazy-load Tesseract.js on scan. Support camera and photo library, orientation correction, progress, cancellation and retry. Keep images and raw text in memory on the scanning device. Release resources on discard. No uploads, diagnostics or logs containing receipt images or OCR text.
4. Parse deterministically. Merge identical items only when prices and discounts match. Preserve uncertain rows. Show a zoomable original alongside the editable draft or toggle on narrow screens. Never overwrite manual corrections. Highlight subtotal and total differences in cents and require charge classification.
5. Publish only confirmed structured data via the existing authenticated meal API. Validate payloads server-side, check receipt version, reject stale edits and cascade cleanup on close or expiry. Other participants see the clean itemized check on refresh. Only the scanner edits the receipt.
6. Exercise two independent sessions on disposable Supabase. Check no draft data leaves the device, offline retry, invalid credentials, stale edits, cross-meal isolation and deletion. Test real iPhone Safari and Home Screen capture, long and faint checks, glare, abbreviated lines, discounts, included tips and service charges. Run all repository gates before release.

## v0.6 • Claim and reconcile

Add per-participant claims, household quantities, shared units, correction warnings and provisional totals. Keep Split evenly secondary. No payments or payer tracking.

- Two $12 pizzas, one claimed by A and one shared by A and B, give $18 and $6 before charges.
- A $3 item discount on A’s $23 and a $3 check discount across A and B’s remaining $20 and $10 give $18 and $9. With $2.70 tax and $5.40 tip, expect $23.40 and $11.70.
- $100 already including tax and gratuity, split three ways with no additional tip, gives $33.34, $33.33 and $33.33.
- Reject reconciliation for missing or excessive quantities. Editing one line must preserve unrelated claims. Test simultaneous claims, removed items and all-zero discount bases. Ask for clarification on ambiguous fee allocation instead of silently assuming a rule.
