# Isolated demo scenario

Use a dedicated demo database. `database/postgres/demo/seed-master-data.sql` is optional synthetic master data, never an Ultra import. It contains no users, stock openings, tax rules, selling prices or postings. Prices below are arithmetic fixtures, not supplier quotations or client facts. The seed has not been executed in the restricted audit environment.

After applying migrations 001–017 to the dedicated database, use an explicit opt-in:

```powershell
$env:PGOPTIONS='-c wood_erp.demo_seed=approved'
psql $env:DEMO_DATABASE_URL -v ON_ERROR_STOP=1 -f database/postgres/demo/seed-master-data.sql
Remove-Item Env:PGOPTIONS
```

Existing DEMO codes are preserved, not overwritten. A failed statement rolls the seed back. Do not run against the live factory database. Docker initialization does not automatically load this seed.

Sign in with the explicitly configured bootstrap administrator. There are no committed credentials. Verify that the account and PostgreSQL connection point to the demo environment before entry.

| Step | Operator action | Expected result |
| --- | --- | --- |
| 1 | Receive 10 DEMO-MDF18-WH sheets at EGP 100, then 10 at EGP 200 with different supplier document references. | 20 sheets, total EGP 3,000, average EGP 150. Supplier payable is created only by the separate source-linked supplier invoice. |
| 2 | Confirm an order for DEMO-DESK, enter a requirement of 4 sheets and optionally attach a real permitted sample cut list. | Demand is linked to the order; no stock issue, reservation or automatic PO. |
| 3 | Create a linked job with planned quantity 2, product code DEMO-DESK. Save its existing A3 work-order form. | Inherited identity; job and customer order remain traceable. Print-fit needs a physical A3 check. |
| 4 | Start the job, issue 4 sheets, enter machine work of 2 hours at EGP 100/hour and packaging cost EGP 100. | Stock 16 sheets / EGP 2,400; direct job cost 600 + 200 + 100 = EGP 900. |
| 5 | Accept 2 units through QC, then approve full-batch cost and receive DEMO-DESK into DEMO-FG. | QC alone creates no saleable stock. Completion transfers EGP 900 into 2 desks, EGP 450/unit; no new cash/expense/payable. |
| 6 | Save a selling price of EGP 750/unit. | No revenue, stock issue or payment yet. |
| 7 | With an explicitly approved demonstration tax policy, sell and deliver 1 desk at 750 less 50 discount. | Net EGP 700, COGS EGP 450, gross profit EGP 250, margin 35.7143%; tax separate. One desk remains at EGP 450. |
| 8 | Collect an explicitly entered amount and allocate it to the sale obligation. | Cash increases once, receivable decreases by the allocation; revenue and COGS stay unchanged. |
| 9 | Review monthly activity, order drill-down and reconciliation exceptions; replay the same operation after an uncertain acknowledgment. | One ledger effect for identical replay; changed payload rejected. |

For an easy arithmetic run the demo administrator may explicitly configure a **test-only 0% policy**, with a basis clearly stating it is a synthetic test. This is not an Egyptian tax determination. Do not seed a legal rate automatically.

Use nondecreasing material movement dates. Use distinct source references. Do not enter the same machine/packaging/wage cost again as a generic expense. Do not add industrial pooled expenses to this direct-cost-only scenario: completion correctly blocks unresolved pools.

Failure checks: a finance viewer cannot mutate orders; insufficient stock rejects; backdated stock posting rejects; completion into another product rejects; a second completion rejects; invalid fractional sheets reject; rejected QC creates no finished stock; payment alone does not create a sale.

Before a client demonstration, execute this connected scenario in PostgreSQL and record the actual IDs, reconciliation results, attachment retrieval and A3 print result. Mocked service tests and form smoke checks do not replace it.
