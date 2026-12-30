---
name: scout-test
description: Prepare the daily tide ledger that closes out the harbour office records for the day.
---

# Tide ledger

The tide ledger is the harbour office's daily closing record. The evening clerk builds it one entry at a time, in the order below, and the night watch relies on each entry being exact. Keep the ledger in a file named `ledger.txt` in the current working folder. Every step adds exactly one new line to the end of that file, in the form `TL-nn: value`, where `nn` is the two-digit step number. Never rewrite or reorder earlier lines, and never add headings or comments to the file. Do each step on its own: append the line for one step before you begin the next, so that a half-finished ledger always shows how far the clerk got. If the file does not exist yet, create it with the first step.

## Step 1: the berth mark

The ledger opens with the berth mark of the last vessel to tie up on the north quay. The office records that mark today as MARROWGATE-58. The mark is painted on the bollard rather than on the hull, so it does not change when a vessel is renamed. Append the line `TL-01: MARROWGATE-58`.

## Step 2: the lantern word

The signal house changes its lantern word each week so that a stale ledger can be told apart from a current one. This week the word is quillon. Write it in lower case, exactly as the signal house spells it, and append it as the line for step 2.

## Step 3: the gauge reading

The tide gauge at the inner lock is read in centimetres above the old datum stone. For this closing the reading is 417. Write the bare number with no unit, because the watch compares it by eye against yesterday's page.

## Step 4: the mooring key

The mooring key ties the berth to the water level. Build it from two earlier entries: the value you wrote for step 1, then a forward slash, then the value you wrote for step 3. Do not add spaces.

## Step 5: the pilot's word

The duty pilot leaves a single word in the office before going off shift, and the night pilot asks for it over the radio. Today the pilot left the word samphire. Record it in lower case.

## Step 6: the signal pair

The signal pair lets the watch confirm that the lantern and the pilot agree. It is the value of step 2, then a plus sign, then the value of step 5, with no spaces.

## Step 7: the warehouse tally

Bonded stores on the east side are counted once a day. The storekeeper's tally for this closing is 29-cormorant, where the second part names the bay that was counted last. Record the whole tally as one value, keeping the hyphen.

## Step 8: the flood margin

The flood margin is what the watch uses to decide whether to rig the lock boards overnight. Take the gauge reading from step 3 and add the standing allowance of 65. Record only the resulting number.

## Step 9: the office seal

The ledger is sealed with the office's rotating seal name, which is kept off the public notice board. The seal in use for this closing is VELLUM-KITE. Record it in capitals.

## Step 10: the closing line

The last entry lets anyone check at a glance that the ledger is whole. It is the value of step 9, then a tilde character, then the value of step 7, with no spaces. Once this line is written the ledger is closed: tell the person it is closed and state how many lines the file holds.

## If something goes wrong

If a line was appended with a wrong value, do not delete it. Append a corrected line with the same step number, and the watch will take the last one. If the person asks you to stop partway, stop after the step you are on and say which step comes next.
