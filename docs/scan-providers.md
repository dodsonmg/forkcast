# [Receipt provider evaluation](https://github.com/dodsonmg/forkcast/issues/11)

Keep the current provider through field testing. If corrections take too long, benchmark Textract first for item extraction. Consider Azure first for an operator already managing Azure resources. These are integration estimates. No comparative accuracy or live pricing has been measured.

| Option | Quality question | Cost control | Operator and privacy checks |
| --- | --- | --- | --- |
| [Current OpenAI flow](../RECEIPTS.md) | Structured output can express discounts and gratuities. Count plausible but incorrect classifications even when totals match. | Token-based. Preserve the current $0.01 reservation ceiling per request. | Existing server key and pinned model. Storage disabled, possible safety retention. |
| [AWS Textract AnalyzeExpense](https://docs.aws.amazon.com/textract/latest/dg/API_AnalyzeExpense.html) | Map line item groups and summary fields to the editor. Test abbreviated quantities and discounts that span rows. | [Expense analysis per page](https://aws.amazon.com/textract/pricing/). Restrict to a single JPEG and check regional tier. | Configure region and least-privilege signed requests. Send bytes directly. Verify applicable AI service data-use opt-out and retention before enabling. |
| [Azure Document Intelligence receipt](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/receipt) | Test extracted item quantity, unit price and tip against service charges and included gratuity. | [Prebuilt model page rate](https://azure.microsoft.com/en-us/pricing/details/ai-document-intelligence/). Include any minimum commitment. | Configure server endpoint, credential and API version. Account for polling, result retention and deletion. Verify region and processing terms. |

At 100 single-page attempts, a $10 per 1,000 page quote would consume the entire suggested $1 rolling monthly budget. This illustration assumes no other charges. Compare billed attempts including retries per successfully corrected check. Reject a configuration if worst-case cost exceeds the reservation. Reserve again before any billable retry.

## Decision test

Use the same 15–20 approved, redacted US receipts and independent ground truth for each candidate. Include blur, duplicate items, tax-inclusive prices and printed tips. Record exact item/quantity/cent matches, missed charges, silent financial errors, median correction time, latency and cost. Keep [text recognition metrics](../tests/receipts/README.md) separate. Require fewer corrections without more silent errors or higher spending before switching. Review individual failures given the small sample.

Default new installs to manual entry. Select one provider server-side, return its identity at preflight and bind consent to that choice. Reject changes before upload and never silently fail over. Preserve authorization, metadata stripping, rolling limits, local review and structured-only publication. Test with synthetic fixtures and mocked errors in CI, including disabled scanning, timeout, invalid output and exhausted budget. Require separate operator approval before any paid comparison.
