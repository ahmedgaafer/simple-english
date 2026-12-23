# Before and after

Each pair shows text as an AI writes it by default, then the same message in
simple English. The simple versions hold numbers and names that the first
versions lack. Take those facts from the real work: the diff, the logs or the
ticket. If a fact is missing, ask for it. Never invent it.

## Sentence by sentence

| Before | After |
|---|---|
| This change leverages a caching layer to significantly enhance performance. | The cache cuts the p95 response time from 900 ms to 120 ms. |
| It's worth noting that the migration is not reversible. | You cannot undo the migration. |
| In order to ensure a seamless experience, the service has been updated to utilize retries. | The service now retries a failed call 3 times. |
| This isn't just a bug fix, it's a fundamental improvement to reliability. | This fixes the crash on an empty list. |
| I've gone ahead and made some improvements to the error handling. | The API now returns 404, not 500, when the user does not exist. |
| There may potentially be some edge cases that could possibly cause issues. | The upload fails for files over 2 GB. I did not test other limits. |

## Commit message

Before:

```text
fix(auth): Enhance authentication module with comprehensive token refresh handling

This commit introduces a robust token refresh mechanism that seamlessly handles token expiration scenarios, ensuring a smoother user experience. Additionally, error handling has been improved across the module and tests were updated accordingly.
```

After:

```text
fix(auth): refresh expired token before API calls

API calls failed with 401 when the access token expired during a
long session. Check the expiry before each call and refresh the
token once. If the refresh fails, sign the user out.

Refs: PROJ-311
```

The word count is the same. The body now says what failed and what the code
does. The subject is a command.

## MR description

Before:

```text
## 🚀 Overview
This MR introduces a comprehensive refactor of the caching layer, leveraging Redis to significantly enhance performance and scalability across the application.

## ✨ Key Changes
- **Improved Caching:** Seamlessly integrates Redis caching into the product lookup flow.
- **Better Performance:** Dramatically reduces database load.
- **Enhanced Reliability:** Robust cache invalidation ensures data consistency.

## 📝 Summary
Overall, this MR lays the groundwork for a more scalable and maintainable architecture.
```

After:

```text
Cache product lookups in Redis

## Why
/products runs 40 database queries for each request. The p95 response time is 900 ms.

## What changed
- ProductRepo.get_by_id caches each product for 5 minutes.
- An update to a product clears its cache entry.

## How to test
Run `make test`. Then call `curl localhost:8000/products/42` twice. The second call must log `cache=hit`.

## Risk
After an admin edits a price, users can see the old price for up to 5 minutes.

Ticket: PROJ-311
```

## Bug report

Before:

```text
It appears that users may be experiencing a significant issue whereby the export functionality is not working as expected in certain scenarios. This could potentially impact a wide range of workflows and should be investigated as a priority to ensure a seamless experience.
```

After:

```text
Title: CSV export returns an empty file for reports over 10,000 rows

Environment: production, v4.12.1, Chrome 131

Steps:
1. Open Reports > Sales.
2. Set the date range to 2025.
3. Click Export CSV.

Expected: a CSV file with 14,203 rows.
Actual: a 0-byte file. No error is shown.

How often: every time, for reports over about 10,000 rows.
Log: `ExportTimeout after 30s`
```

The simple version is longer. Simple English is not short English. It adds
the steps and the results, because the reader needs them.

## Code review comment

Before:

```text
Great work on this overall! 🎉 One small thought, it might potentially be worth considering whether this loop could perhaps be optimized, as it may lead to performance issues down the line. Not a blocker though, just something to think about!
```

After:

```text
This loop runs one database query for each user (N+1). Can you load all users in one query? For example: `User.objects.filter(id__in=ids)`. This does not block the merge.
```

## Code comment

Before:

```js
// This function is responsible for handling the retry logic. It's worth
// noting that we leverage exponential backoff in order to ensure robust
// behavior. Updated to fix the issue where it would retry forever.
async function fetchWithRetry(url) {
```

After:

```js
// Retry a failed request up to 3 times. Wait 1 s, 2 s, then 4 s, because
// the billing API allows only 10 calls a second for each key.
async function fetchWithRetry(url) {
```

The first version says what the reader can see in the code, and it tells
the story of a fix. The simple version gives the limit and the reason. The
story of the fix belongs in the commit message.

## Status update

Before:

```text
Hey team! Just wanted to give a quick update on where things stand with the migration effort. We've been making great progress and things are moving along nicely. There are a few minor blockers we're working through, but overall we're in a good place and hope to wrap things up soon!
```

After:

```text
Migration status: 7 of 9 services are moved. billing-svc is blocked. It needs database credentials from Ops, and I asked Sam for them on Monday. I will finish on Thursday if the credentials arrive tomorrow.
```

## Chat message

Before:

```text
Hey team! 👋 Just wanted to flag that we've rolled out the new rate limiter to production. It's worth noting that some users might potentially see a few 429 errors while things settle. Feel free to reach out if you notice anything weird! 🙏
```

After:

```text
The new rate limiter is live in production since 14:00 UTC. Each API key now gets 100 requests a minute. If a customer reports 429 errors, send me the API key and I will check its limit today.
```

The first sentence is the news, because a chat preview shows only that. The
last sentence says what the reader must do, and what happens next.

## Email

Before:

```text
Subject: Important Update Regarding Upcoming Scheduled Maintenance

Dear Mr. Okafor,

I hope this email finds you well. I am writing to inform you that we will be performing essential maintenance on our platform in the near future in order to enhance performance and reliability. During this time, you may experience some disruption to certain services. We apologize for any inconvenience this may cause and appreciate your patience and understanding. Please do not hesitate to reach out should you have any questions.

Best regards,
Dina
```

After:

```text
Subject: The dashboard will be offline on 9 June, 02:00 to 04:00 UTC

Dear Mr. Okafor,

The dashboard and the API will be offline on 9 June from 02:00 to 04:00 UTC. We are moving the database to a larger server.

Your data is safe. Payments from your customers still work during this time. You will see them in the dashboard after 04:00 UTC.

Please do not start an export between 02:00 and 04:00 UTC, because it will fail. If this time is a problem for you, reply by 6 June and we will agree on another time.

Regards,
Dina
```

The reader is a customer, not an engineer. The simple version says what
stops, what still works, what the reader must not do, and the date for a
reply. The subject alone gives the news.

## Document or page

Before:

```text
## Introduction

This document aims to provide a comprehensive overview of the API key rotation process. In today's fast-paced security landscape, it is crucial to ensure that credentials are rotated on a regular basis. The rotation tool leverages the existing secrets pipeline and can be utilized by team members in order to seamlessly update keys as needed.
```

After:

````text
# Rotate an API key

Use this page when a key leaks, or when a key is 90 days old. You need the `secrets-admin` role.

1. Create the new key: `make key-create SERVICE=billing`.
2. Deploy the service. It reads the new key when it starts.
3. Check the log for `auth=ok key=new`.
4. Delete the old key: `make key-delete SERVICE=billing KEY=old`.

Both keys work until step 4. If the service fails after step 2, deploy the last version again. The old key still works.
````

The title names the task. The first paragraph says when to use the page and
what the reader needs. Each step holds one action, and the last paragraph
says how to go back.
