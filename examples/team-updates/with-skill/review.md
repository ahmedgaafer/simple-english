Review of MR !918 "Add batch mode to pdf:rebuild"

I found one blocker and one nit, both in `scripts/rebuildPdf.js`. I need the merge before Tuesday 10 March at 07:00 UTC, because I run the batch on production then.

## Comment 1: an unknown invoice ID stops the batch (blocks the merge)

An invoice ID that does not exist makes the script throw `TypeError: Cannot read properties of null (reading 'timezone')`, and the whole batch stops. The production list has 312 IDs, so one bad ID would stop the run before the end. Please log the bad ID, go on with the rest, and exit with code 1 at the end. There is no test for this case, so please add one.

## Comment 2: wrong flag name in the help text (nit)

Nit: `--help` prints `--file ids.txt`, but the real flag is `--from-file`. Please change the help text. This does not block the merge.
