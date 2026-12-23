# Rebuild an invoice PDF

Use this page when a stored invoice PDF is wrong and you must build it again. The page is for the `invoice-service` team. You need the `billing-admin` role.

The script is `scripts/rebuildPdf.js`. You run it with `npm run pdf:rebuild`.

This page describes the script as it works after the merge of MR !918 ("Add batch mode to pdf:rebuild"). Before the merge, the script has no `--from-file` option.

## What the script does

- It rebuilds the PDF of one invoice, or of each invoice in a list.
- It keeps the old file as `<ID>.v1.pdf`.
- It does not email the customer.

## Options

| Option | What it does |
|---|---|
| `--invoice <ID>` | Rebuilds the PDF of one invoice. |
| `--from-file ids.txt` | Rebuilds the PDF of each invoice in the file. The file has one invoice ID on each line. |
| `--dry-run` | Prints what the script would do. It changes nothing. |
| `--help` | Prints the options. |

## Rebuild one PDF

1. Print what the script will do. This step changes nothing.

   ```sh
   npm run pdf:rebuild -- --invoice <ID> --dry-run
   ```

2. Rebuild the PDF.

   ```sh
   npm run pdf:rebuild -- --invoice <ID>
   ```

3. Open the new PDF and check that it is correct. The old file is now `<ID>.v1.pdf`.
4. If the customer needs the new PDF, send it to them. The script does not do this.

## Rebuild a list of PDFs

1. Put the invoice IDs in a text file, such as `ids.txt`. Write one invoice ID on each line.
2. Run the batch.

   ```sh
   npm run pdf:rebuild -- --from-file ids.txt
   ```

3. Read the exit code. Code 1 means that at least one invoice ID in the file does not exist. The script logs each such ID and still rebuilds the other PDFs.
4. Find the right ID for each logged ID and rebuild those invoices.
5. If the customers need the new PDFs, send them. The script does not do this.

On staging, a list of 312 PDFs took 6 minutes.
