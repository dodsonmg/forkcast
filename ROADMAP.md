# Roadmap

- v0.1.1: local prototype and interface refinements.
- v0.2: shared event lifecycle, links and participants. Complete: hosted smoke test passed (11 requests), two-device manual acceptance passed (8/8) on December 20, 2026.
- v0.2.1: local test stack, migration archive and CI gates; verified and promoted to main. Pages deployment and hosted smoke passed in run #40.
- v0.3: collaborative date voting with participant votes, ties and manual confirmation.
- v0.3.1: in-app refresh, compact date voting and date unconfirmation.
- v0.4: shared Places, ranked ballots and instant-runoff results implemented.
- v0.4.1: matching date and restaurant results panels and pasted invitations on Home.
- v0.4.2: independent shared stages for Dates and Places.
- Overview cleanup: keep date reopening controls on Dates.
- v0.5.0 • mobile JPEG compatibility and scan settlement, benchmarked GPT-4.1 mini, added local photo trimming and disabled-scan feedback and implemented [owner-funded receipt scanning, manual entry, review and publication](RECEIPTS.md).
- Receipt editing refinement • support fractional prices, percentage-labeled tax, whole-check review and service-inclusive subtotals.
- v0.5.4 • browser scan grants, compact receipt editing, validation, publisher replacement and release version checks.
- v0.6: whole-item claims for individuals and households, publisher-set tip, proportional charges, automatic reconciliation and split evenly.
- v0.7: security, reliability and usability hardening.
- v1.0: release after acceptance testing.

## Deferred • shared items

Consider letting several participants divide the cost of a single item, such as one appetizer. Keep share controls out of v0.6 so each row needs only a quantity selector. Split evenly remains available for the entire check.
