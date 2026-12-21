## fix(pdf): use customer timezone for invoice issue date

### 🔗 Related Ticket

[BILL-482](https://jira.example.com/browse/BILL-482)

### 📝 Summary

This MR fixes a bug where PDF invoices displayed the issue date in **UTC** instead of the **customer's local timezone**. Customers east of UTC (e.g., Cairo, Dubai) were seeing the previous day's date on invoices created shortly after local midnight.

### 🐛 Problem

`renderInvoice.js` computed the issue date with:

```js
invoice.created_at.toISOString().slice(0, 10)
```

Since `toISOString()` always returns UTC, the existing `customers.timezone` column was effectively ignored.

**Example:** An invoice created at `00:30` on 1 March in `Africa/Cairo` (`2026-02-28T22:30:00Z`) was rendered as `2026-02-28`.

Finance has identified **312 invoices** in February affected by this issue.

### ✅ Solution

- Replaced the UTC-based formatting with `Intl.DateTimeFormat`, passing `customer.timezone` as the `timeZone` option.
- Fall back to `'UTC'` when the customer has no timezone configured, preserving existing behavior for those customers.
- Used the `en-CA` locale to keep the `YYYY-MM-DD` output format unchanged.

### 📂 Changes

| File | Change |
|------|--------|
| `src/pdf/renderInvoice.js` | Format issue date in the customer's timezone |
| `test/pdf/renderInvoice.test.js` | Add tests for timezone conversion and UTC fallback |

### 🧪 Testing

- Added unit test: invoice at `2026-02-28T22:30:00Z` for an `Africa/Cairo` customer renders as `2026-03-01`.
- Added unit test: customer with no timezone falls back to the UTC date.
- `npm test` → **128 passing** ✅

### ⚠️ Out of Scope

- **Historical PDFs are not regenerated.** The 312 affected February invoices will require a separate backfill script and a decision from Finance on how to handle corrected invoices. This will be tracked in a follow-up ticket.

### 📋 Checklist

- [x] Code follows project conventions
- [x] Unit tests added/updated
- [x] All tests pass locally
- [ ] Reviewed by at least one team member
- [ ] Follow-up ticket created for regenerating affected PDFs
