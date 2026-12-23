# Receipts and splitting

## Capture and review

A meal can go straight to Split. One diner enters USD items manually or selects a photo on an approved device. Split checks access automatically without sending a photo. For access instructions or to retry, open **More options → Scan access**. Selecting, trimming and removing a photo are local. Use **Send to OpenAI and scan** only after removing personal details. Scanning requires separate [permission](ACCESS.md). Manual entry and claiming are available without it.

Review the whole check before publication. The private draft survives switching meal tabs, but reloading or leaving can discard it. Other diners only see published check data.

- Enter whole quantities and prices before discounts. Use separate rows for different prices. Check size modifiers and half-glass descriptions against the actual line price to avoid charging twice.
- Enter each discount once. Match both the discounted subtotal and printed total. If the printed subtotal already includes service, check the corresponding box. Service still appears separately on the shared check.
- Mark inclusive tax when appropriate. Check whether gratuity is already covered. An extra tip is optional and applies to the whole check. Percent uses the discounted pretax base. Corrections preserve the dollar tip unless edited.
- Resolve any price or arithmetic warnings and verify the scanned quantities, charges and discounts. Publishing requires a valid bill. **Discard draft** abandons the private edits.

## Recognition and spending

The meal function checks authorization before the browser sends an image. A second server check reserves up to $0.01 before dispatch. The server accepts supported JPEGs up to 2048 pixels per side and removes metadata. It requests structured output from GPT-4.1 mini (2025-04-14) with storage disabled. Provider safety retention may still apply. Forkcast stores neither the photo nor the raw recognition in the published meal.

A dispatched request can count even after cancellation or a lost reply. Check the draft before retrying. The app does not retry paid requests automatically. Usage estimates and grant rules are in [scan administration](ACCESS.md). The [fixture dashboard](tests/receipts/README.md) is separate from the live scanner.

## Claim and reconcile

Use **+** and **−** to claim or release whole units. For shared dishes, choose **Share items**, select equal portions on one or more unclaimed units and **Save splits**. No portions are assigned until claimed. Release all claims on that unit before changing its split or returning it to one portion. Whole units stay grouped. Numbered shared units are distinct.

Claims save individually. The sticky total and **Your breakdown** show the same amount. The breakdown opens when the last portion is claimed. It can be collapsed and claims remain editable. **Group totals** shows participant amounts and any unclaimed amount. Nobody needs to sign off.

Only the original publisher can choose **Correct check** or **Replace check** under **View full receipt**. Compatible corrections retain claims. Review warnings before confirming any release of claims. A replacement resets claims.


The event lock serializes receipt publication and quantity changes. Each write checks the bill version and previous personal quantity. Claims do not advance the bill version. Updates preserve IDs where name, unit price and remaining capacity allow. The server requires explicit acknowledgement before releasing incompatible claims. Replacement clears all claims. Close and expiry cascade. The existing authenticated event implementation moves to the private schema behind a service-only wrapper.

Each line discount is allocated by quantity. Check discounts, service, tax, included gratuity and extra tip use proportional allocation with a provisional bucket for outstanding units. Remainder pennies follow largest fractional remainder then stable participant ID. Included tax appears separately but is never added twice. A percentage sets an amount on the discounted pretax subtotal at publication. Corrections keep the existing dollar tip until explicitly changed. Zero subtotal with nonzero charges needs review. Split evenly is a local alternative. Open Split views refresh every ten seconds while visible.


## Regression examples

- Race two participants for the last unit. Accept exactly one claim and show “That item was just claimed” to the other participant. Repeat with two available units and accept both claims.
- Close a browser after a saved claim. Verify that its saved claims count toward reconciliation. Release one unit after reconciliation and verify that it reappears and totals become provisional.
- With discounted pretax amounts of $30 and $20, the publisher’s 20% tip and a fixed $10 tip both allocate $6 and $4. With gratuity already included, verify the default additional tip is zero.
- For three $12 pizzas, A claims two for their household and B claims one. Expect $24 and $12 before charges. No other participant is required.
- A $3 item discount on A’s $23 and a $3 check discount across A and B’s remaining $20 and $10 give $18 and $9. With $2.70 tax and $5.40 tip, expect $23.40 and $11.70.
- $100 already including tax and gratuity, split three ways with no additional tip, gives $33.34, $33.33 and $33.33.
- Reject reconciliation for missing or excessive quantities. Editing one line must preserve unrelated claims. Test simultaneous claims, removed items and all-zero discount bases. Ask for clarification on ambiguous fee allocation instead of silently assuming a rule.
