# Review of MR !918: "Add batch mode to pdf:rebuild"

## Overall

Thanks, Sam. Batch mode does what we need for BILL-482, and 312 PDFs in 6 minutes on staging is more than fast enough.

I found two things, both in `scripts/rebuildPdf.js`: one blocker and one small non-blocking fix. I need this merged before the production run on Tuesday 10 March at 07:00 UTC, so your plan to fix it on Monday 9 March works. Ping me when it's ready and I'll re-review straight away.

## 1. Blocker: an invoice ID that does not exist stops the whole batch

**File:** `scripts/rebuildPdf.js`

If the file contains an invoice ID that does not exist, the script throws:

```
TypeError: Cannot read properties of null (reading 'timezone')
```

and the whole batch stops. Every ID after the bad one is left unprocessed.

For the production run we have 312 IDs. One bad line would leave us with a half-finished batch and no clear record of which PDFs were rebuilt, so I don't want to run it like this.

What I'd like instead:

- Check for the missing invoice before using it, and log the bad ID clearly.
- Carry on with the rest of the list.
- Exit with code 1 at the end if any ID failed, so the run is still visibly not clean.
- Add a test for this case. There isn't one at the moment. A list with one unknown ID in the middle would cover it: the IDs around it are rebuilt, the bad ID is logged, and the exit code is 1.

## 2. Non-blocking: `--help` shows the wrong flag name

**File:** `scripts/rebuildPdf.js`

`--help` prints `--file ids.txt`, but the real flag is `--from-file`. Please update the help text to match. Not a blocker, but it's a one-line change, so it would be good to include it in the same fix.

## Verdict

Changes requested, for point 1 only. Happy to approve once the missing-ID handling and its test are in.
