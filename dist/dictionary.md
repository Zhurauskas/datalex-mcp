# DataLex · Database dictionary

The examples illustrate the methods. Follow each reference for the original documentation or published case. SQL targets PostgreSQL.

## Data Modeling

<a id="entry-data-model"></a>
### Data Model · term

A description of entities, their attributes, and the rules that connect them.

Start with the meaning of one record before choosing storage types.

**Illustration**  An enrollment links one student to one course offering. A student can enroll again in a later offering.

Related — [Schema](#entry-schema), [Grain](#entry-grain)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-schema"></a>
### Schema · term

A formal specification of tables, fields, types, and constraints in a database.

In PostgreSQL, a schema also names a namespace. Qualify objects in shared environments.

```sql
CREATE SCHEMA sales;
CREATE TABLE sales.orders (id bigint PRIMARY KEY);
SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema='sales';
```

Related — [Primary Key](#entry-primary-key), [Online Schema Migration](#entry-online-schema-migration)

[PostgreSQL · Schemas](https://www.postgresql.org/docs/current/ddl-schemas.html)

<a id="entry-primary-key"></a>
### Primary Key · term

A column or set of columns that uniquely identifies each row and disallows nulls.

Prefer stable identifiers. Changing a widely referenced key can trigger expensive cascading updates.

```sql
CREATE TABLE items (id bigint PRIMARY KEY, label text);
INSERT INTO items VALUES (1,'Ink'),(2,'Ink');
SELECT * FROM items ORDER BY id;
```

Related — [Foreign Key](#entry-foreign-key), [Candidate Key](#entry-candidate-key)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-foreign-key"></a>
### Foreign Key · term

A constraint that requires non-null key values to match a referenced row in the same table or another table.

For a mandatory relationship use NOT NULL on the referencing columns too. Choose delete behavior and consider indexing the referencing columns.

```sql
CREATE TABLE category (id int PRIMARY KEY, parent_id int REFERENCES category(id));
INSERT INTO category VALUES (1,NULL),(2,1);
SELECT id,parent_id FROM category ORDER BY id;
```

Related — [Primary Key](#entry-primary-key), [Referential Integrity](#entry-referential-integrity)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-temporal-foreign-key"></a>
### Temporal Foreign Key · term

A reference constraint that requires a row's time period to be covered by periods belonging to the referenced key.

PostgreSQL 18 supports PERIOD foreign keys with a referenced WITHOUT OVERLAPS key. For mandatory coverage, make both the referencing key and period NOT NULL. A gap in parent coverage is a violation.

**Illustration**  A project assignment spans three months. Two consecutive parent rows cover its interval; a one-day gap makes the temporal reference invalid.

Related — [Foreign Key](#entry-foreign-key), [As-Of Join](#entry-as-of-join), [Referential Integrity](#entry-referential-integrity)

[PostgreSQL 18 · CREATE TABLE temporal constraints](https://www.postgresql.org/docs/18/sql-createtable.html)

<a id="entry-candidate-key"></a>
### Candidate Key · term

A minimal set of attributes that uniquely identifies a record.

Minimal means that dropping any attribute loses uniqueness. Enforce every candidate key even after selecting a primary key.

**Illustration**  A seat number repeats across flights. Flight instance and seat number together identify a seat assignment.

Related — [Primary Key](#entry-primary-key), [Composite Key](#entry-composite-key)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-composite-key"></a>
### Composite Key · term

A key formed from two or more columns used together.

Order the supporting index to match common lookup prefixes.

```sql
CREATE TABLE seat (flight int, seat text, PRIMARY KEY (flight,seat));
INSERT INTO seat VALUES (42,'1A'),(43,'1A');
SELECT * FROM seat;
```

Related — [Composite Index](#entry-composite-index), [Junction Table](#entry-junction-table)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-junction-table"></a>
### Junction Table · term

A table that represents a many-to-many relationship between two entities.

Give each pair a unique constraint when membership can occur only once. Store relationship attributes on the link.

**Illustration**  A membership row stores user_id, team_id and joined_at. A team has many users and each user may join many teams.

Related — [Foreign Key](#entry-foreign-key), [Composite Key](#entry-composite-key), [Property Graph](#entry-property-graph)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-surrogate-key"></a>
### Surrogate Key · term

An identifier assigned by the system with no business meaning of its own.

Keep a separate unique constraint for the source identity to avoid duplicates on replay.

```sql
CREATE TABLE source_item (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, sku text UNIQUE NOT NULL);
INSERT INTO source_item(sku) VALUES ('AB24'),('QR10') RETURNING *;
```

Related — [Candidate Key](#entry-candidate-key), [Slowly Changing Dimension](#entry-slowly-changing-dimension)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-decimal-precision"></a>
### Decimal Precision · term

The maximum number of significant decimal digits supported by a numeric type.

Use exact numeric storage for currency. Specify scale and rounding policy at each conversion boundary.

```sql
SELECT 123.456::numeric(8,2) AS rounded, 0.1::numeric + 0.2::numeric AS total;
```

Related — [Decimal Scale](#entry-decimal-scale), [ROUND()](#entry-round)

[PostgreSQL · Numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html)

<a id="entry-decimal-scale"></a>
### Decimal Scale · term

The number of decimal places relative to the decimal point in a fixed-scale number.

PostgreSQL rounds excess fractional digits on assignment. Ensure the rounded integer part fits.

```sql
SELECT 19.995::numeric(6,2) AS price, 19.995::numeric(6,3) AS raw;
```

Related — [Decimal Precision](#entry-decimal-precision), [ROUND()](#entry-round)

[PostgreSQL · Numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html)

## Normalization

<a id="entry-normalization"></a>
### Normalization · term

Organizing data into related tables to reduce redundancy and prevent update anomalies.

Identify functional dependencies first. Verify that joining the decomposed relations recovers exactly the original facts.

**Illustration**  An order stores customer_id. A separate customer record holds the current name, so one edit updates the name for every order.

Related — [Functional Dependency](#entry-functional-dependency), [Third Normal Form (3NF)](#entry-third-normal-form-3nf), [Denormalization](#entry-denormalization), [Normalize an Order Table](#entry-normalize-an-order-table)

[Microsoft · Database normalization](https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description)

<a id="entry-unicode-normalization"></a>
### Unicode Normalization · term

Converting canonically or compatibly equivalent Unicode strings to a chosen normalization form.

In UTF-8 PostgreSQL, normalize(text, NFC) can standardize canonically equivalent text. Preserve raw input and check for collisions. NFKC also folds compatibility characters, which can merge values that were previously distinct.

**Illustration**  Two spellings of an accented name use different code-point sequences but compare alike after NFC. Keep the original value for audit.

Related — [Normalization](#entry-normalization), [Entity Resolution](#entry-entity-resolution), [Referential Integrity](#entry-referential-integrity)

[PostgreSQL · String functions and Unicode normalization](https://www.postgresql.org/docs/current/functions-string.html)

<a id="entry-functional-dependency"></a>
### Functional Dependency · term

A rule that one set of attributes determines exactly one value for another.

Check business rules across time. A dependency observed in a small sample can be coincidental.

**Illustration**  If each department has one current manager, department_id determines manager_id. Historical assignments also require a time dimension.

Related — [Third Normal Form (3NF)](#entry-third-normal-form-3nf), [Boyce–Codd Normal Form](#entry-boyce-codd-normal-form)

[Database System Concepts · Relational database design](https://www.db-book.com/slides-dir/PDF-dir/ch7.pdf)

<a id="entry-first-normal-form-1nf"></a>
### First Normal Form (1NF) · term

A relation has a single value from the declared domain at each row and column intersection.

Choose atomic values according to the operations you need. Repeating groups make independent checks difficult.

**Illustration**  Replace phone_1, phone_2 and phone_3 with a contact_phone table containing one number per record.

Related — [Second Normal Form (2NF)](#entry-second-normal-form-2nf), [Junction Table](#entry-junction-table)

[Microsoft · Database normalization](https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description)

<a id="entry-second-normal-form-2nf"></a>
### Second Normal Form (2NF) · term

A relation in 1NF where each non-prime attribute depends on the whole of every candidate key.

Look for dependencies on proper subsets of composite candidate keys. A prime attribute belongs to some candidate key.

**Illustration**  In order_line(order_id, product_id, product_name, qty), product_name depends only on product_id. Move it to product.

Related — [First Normal Form (1NF)](#entry-first-normal-form-1nf), [Third Normal Form (3NF)](#entry-third-normal-form-3nf), [Composite Key](#entry-composite-key)

[Microsoft · Database normalization](https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description)

<a id="entry-third-normal-form-3nf"></a>
### Third Normal Form (3NF) · term

Every nontrivial functional dependency has a superkey on the left or a prime attribute on the right.

A superkey uniquely identifies a row. A prime attribute belongs to at least one candidate key.

**Illustration**  In employee(id, dept_id, dept_name), dept_id determines a non-prime dept_name. Store the department name in its own relation.

Related — [Boyce–Codd Normal Form](#entry-boyce-codd-normal-form), [Second Normal Form (2NF)](#entry-second-normal-form-2nf), [Normalize an Order Table](#entry-normalize-an-order-table)

[Microsoft · Database normalization](https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description)

<a id="entry-boyce-codd-normal-form"></a>
### Boyce–Codd Normal Form · term

A stronger normal form requiring every determinant of a nontrivial functional dependency to be a superkey.

A lossless BCNF decomposition may require a join to enforce an original dependency.

**Illustration**  In class(student, subject, tutor), suppose tutor determines subject and each student has one tutor per subject. Split into tutor_subject and student_tutor, then check the per-subject rule across the join.

Related — [Third Normal Form (3NF)](#entry-third-normal-form-3nf), [Lossless Join](#entry-lossless-join)

[Database System Concepts · Relational database design](https://www.db-book.com/slides-dir/PDF-dir/ch7.pdf)

<a id="entry-lossless-join"></a>
### Lossless Join · term

A decomposition whose parts can be joined to reconstruct the original relation exactly.

For a binary decomposition under functional dependencies, the shared attributes must determine at least one side.

**Illustration**  Splitting city and street lists by country can invent city–street pairs. Keep an address key to preserve the original pairings.

Related — [Functional Dependency](#entry-functional-dependency), [Normalization](#entry-normalization)

[Database System Concepts · Relational database design](https://www.db-book.com/slides-dir/PDF-dir/ch7.pdf)

<a id="entry-denormalization"></a>
### Denormalization · term

Intentionally duplicating or precomputing data to serve a measured read pattern.

Define the source of truth, how copies refresh, and how much lag callers can tolerate.

**Illustration**  Store a product’s review count on the product row. Compare it with a fresh count and repair drift after failures.

Related — [Materialized View](#entry-materialized-view), [Normalization](#entry-normalization), [Reconcile Two Datasets](#entry-reconcile-two-datasets)

[Microsoft · Database normalization](https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description)

<a id="entry-referential-integrity"></a>
### Referential Integrity · term

The rule that references point to existing records whenever a match is required.

Use non-null foreign keys for mandatory relationships. Check historical imports for orphan rows.

```sql
WITH orders(customer) AS (VALUES (1),(3)), customers(id) AS (VALUES (1),(2)) SELECT * FROM orders o WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.id=o.customer);
```

Related — [Foreign Key](#entry-foreign-key), [Audit Foreign Keys](#entry-audit-foreign-keys)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-check-constraint"></a>
### Check Constraint · term

A condition evaluated on inserted or updated rows to reject invalid values.

In SQL, a check passes on true or unknown. Add NOT NULL when missing values must also fail.

```sql
CREATE TABLE samples (value numeric NOT NULL CHECK (value BETWEEN 0 AND 1));
INSERT INTO samples VALUES (0.25),(1) RETURNING *;
```

Related — [Referential Integrity](#entry-referential-integrity), [Data Contract](#entry-data-contract)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

<a id="entry-normalize-an-order-table"></a>
### Normalize an Order Table · workflow

Separate order, customer, and line-item facts without losing history.

Start with a frozen export and a stated business key. Preserve the shipping address recorded at purchase.

1. Identify the grain and test uniqueness of order ID plus line number.
2. List dependencies, including which attributes describe the purchase and which describe the current customer.
3. Create customer, order and line tables with primary and foreign keys.
4. Load parents before children and reconstruct the original export with a join.
5. Compare both directions with EXCEPT ALL. Investigate any extra or missing row before switching readers.

Related — [Normalization](#entry-normalization), [Third Normal Form (3NF)](#entry-third-normal-form-3nf), [Lossless Join](#entry-lossless-join)

[Microsoft · Database normalization](https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description)

<a id="entry-audit-foreign-keys"></a>
### Audit Foreign Keys · workflow

Detect invalid references in an imported dataset before enforcing constraints.

Work on a consistent snapshot so concurrent inserts do not skew the audit.

1. Identify mandatory keys and count missing values separately.
2. Find unmatched non-null references with NOT EXISTS against the parent key.
3. Quarantine exceptions with source IDs. Restore verified parents or correct mappings.
4. Add the foreign key and validate it against existing rows. Repeat the orphan count and require zero.

Related — [Foreign Key](#entry-foreign-key), [Referential Integrity](#entry-referential-integrity)

[PostgreSQL · Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

## Indexing

<a id="entry-b-tree-index"></a>
### B-tree Index · term

A balanced tree that keeps keys in order for fast lookups and range scans.

Each branch narrows the search to a smaller range of keys. High fan-out keeps the path from root to leaf short.

```sql
CREATE TABLE readings AS SELECT n AS id FROM generate_series(1,10000) AS n;
CREATE INDEX reading_id ON readings USING btree(id);
ANALYZE readings;
EXPLAIN SELECT id FROM readings WHERE id BETWEEN 80 AND 90;
```

Related — [Composite Index](#entry-composite-index), [Selectivity](#entry-selectivity), [Query Plan](#entry-query-plan)

[PostgreSQL · Index types](https://www.postgresql.org/docs/current/indexes-types.html)

<a id="entry-hash-index"></a>
### Hash Index · term

An index that routes an exact-match lookup to a bucket computed from the key.

Hash collisions require equality checks. PostgreSQL hash indexes support equality and cannot satisfy ordered scans.

```sql
CREATE TABLE directory (code text);
CREATE INDEX by_code ON directory USING hash(code);
INSERT INTO directory VALUES ('AX'),('BY');
SELECT * FROM directory WHERE code='BY';
```

Related — [B-tree Index](#entry-b-tree-index), [Consistent Hashing](#entry-consistent-hashing)

[PostgreSQL · Index types](https://www.postgresql.org/docs/current/indexes-types.html)

<a id="entry-composite-index"></a>
### Composite Index · term

An index that stores multiple fields in a specified order.

For B-trees, put frequently tested equality columns before the first range column. Check the actual plan for skipped prefixes.

```sql
CREATE TABLE events (tenant int, at_time date);
CREATE INDEX timeline ON events (tenant, at_time DESC);
SELECT indexdef FROM pg_indexes WHERE tablename='events';
```

Related — [B-tree Index](#entry-b-tree-index), [Keyset Pagination](#entry-keyset-pagination)

[PostgreSQL · Multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html)

<a id="entry-partial-index"></a>
### Partial Index · term

An index containing only rows that meet a defined predicate.

The planner needs to establish that the query implies the predicate. Parameterized conditions can prevent this.

```sql
CREATE TABLE jobs (id int, done boolean);
CREATE INDEX pending ON jobs(id) WHERE NOT done;
SELECT indexdef FROM pg_indexes WHERE tablename='jobs';
```

Related — [Selectivity](#entry-selectivity), [Query Plan](#entry-query-plan)

[PostgreSQL · Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html)

<a id="entry-covering-index"></a>
### Covering Index · term

An index containing all columns needed to answer a particular query.

PostgreSQL may still visit the heap to check row visibility. Wide included values increase write cost.

```sql
CREATE TABLE stock (sku text, qty int);
CREATE INDEX stock_read ON stock(sku) INCLUDE (qty);
SELECT indexdef FROM pg_indexes WHERE tablename='stock';
```

Related — [B-tree Index](#entry-b-tree-index), [MVCC](#entry-mvcc)

[PostgreSQL · Index-only scans](https://www.postgresql.org/docs/current/indexes-index-only-scans.html)

<a id="entry-inverted-index"></a>
### Inverted Index · term

A mapping from component values, such as words or tags, to the records containing them.

PostgreSQL GIN maintains postings for each key. Budget for index maintenance when documents change often.

```sql
CREATE TABLE docs (tags text[]);
CREATE INDEX by_tag ON docs USING gin(tags);
INSERT INTO docs VALUES (ARRAY['db','sql']), (ARRAY['web']);
SELECT * FROM docs WHERE tags @> ARRAY['sql'];
```

Related — [Full-Text Search](#entry-full-text-search), [Vector Search](#entry-vector-search)

[PostgreSQL · Index types](https://www.postgresql.org/docs/current/indexes-types.html)

<a id="entry-block-range-index"></a>
### Block Range Index · term

A compact index that summarizes groups of physical pages so scans can skip irrelevant ranges.

BRIN works best when values correlate with physical location. PostgreSQL 14 and later also provide minmax-multi operator classes, which keep multiple intervals per page range for outliers. Compare rechecks and index size; widely scattered data can defeat both forms.

**Illustration**  An append-only log stores timestamps in arrival order. A daily filter can discard months of pages using minimum and maximum timestamps.

Related — [Partitioning](#entry-partitioning), [B-tree Index](#entry-b-tree-index)

[PostgreSQL · BRIN index types](https://www.postgresql.org/docs/current/brin.html)

<a id="entry-selectivity"></a>
### Selectivity · term

The fraction of rows that a predicate is expected to return.

A small matching fraction can favor an index. Estimates depend on statistics, skew and column relationships.

**Illustration**  A filter matching 50 of 100,000 rows has selectivity 0.0005. Reading most of the table can favor a sequential scan.

Related — [Planner Statistics](#entry-planner-statistics), [Query Plan](#entry-query-plan)

[PostgreSQL · Planner statistics](https://www.postgresql.org/docs/current/planner-stats.html)

<a id="entry-hnsw"></a>
### HNSW · term

A layered proximity graph for approximate nearest-neighbor search over vectors.

Hierarchical Navigable Small World search starts on sparse layers and refines candidates near the bottom. Larger search budgets generally improve recall. With pgvector 0.8 or newer, iterative scans can continue after filters reject candidates; search caps still apply. Compare recall and latency against exact results using the same filter.

**Illustration**  Compare a candidate list against an exact top 10. Finding 9 of those neighbors gives recall@10 of 0.9.

Related — [Vector Search](#entry-vector-search), [Recall](#entry-recall), [Property Graph](#entry-property-graph)

[pgvector 0.8 · Iterative index scans](https://github.com/pgvector/pgvector/blob/v0.8.0/README.md#iterative-index-scans)

<a id="entry-write-amplification"></a>
### Write Amplification · term

The ratio of physical bytes written to logical bytes changed.

Measure over sustained traffic so checkpoints and background compaction are represented.

**Illustration**  A 2 GB ingest causes 8 GB of device writes across tables and indexes. At that boundary write amplification is 4×.

Related — [LSM Tree](#entry-lsm-tree), [Covering Index](#entry-covering-index)

[RocksDB · Tuning guide](https://github.com/facebook/rocksdb/wiki/RocksDB-Tuning-Guide)

## Querying

<a id="entry-join"></a>
### Join · term

An operation that combines rows according to a relationship between inputs.

Check the cardinality on both sides. Duplicate keys on both sides can multiply measures unexpectedly.

```sql
WITH a(id) AS (VALUES (1),(2)), b(id,v) AS (VALUES (1,'x'),(1,'y')) SELECT * FROM a LEFT JOIN b USING(id) ORDER BY id,v;
```

Related — [Grain](#entry-grain), [Hash Join](#entry-hash-join)

[PostgreSQL · Table expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html)

<a id="entry-query-plan"></a>
### Query Plan · term

The sequence of scans, joins, and other operations chosen to execute a query.

EXPLAIN shows estimates. EXPLAIN ANALYZE runs the statement, including any side effects.

```sql
EXPLAIN ANALYZE SELECT n % 3 AS bucket, count(*) FROM generate_series(1,500) n GROUP BY 1;
```

Related — [Planner Statistics](#entry-planner-statistics), [Tune a Slow Query](#entry-tune-a-slow-query), [B-tree Index](#entry-b-tree-index)

[PostgreSQL · Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)

<a id="entry-hash-join"></a>
### Hash Join · term

A join that builds a hash table from one input and probes it with the other.

Watch memory use and batch counts. A build side larger than available memory may spill to disk.

**Illustration**  Build a lookup for 2,000 stores, then stream a million sales through it using store_id.

Related — [Join](#entry-join), [Query Plan](#entry-query-plan)

[PostgreSQL · Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)

<a id="entry-common-table-expression"></a>
### Common Table Expression · term

A named query defined with WITH for use inside a larger statement.

A CTE can make stages readable. Materialization and inlining depend on the engine, query and number of references.

```sql
WITH sales(amount) AS (VALUES (5),(8),(12)), big AS (SELECT * FROM sales WHERE amount>6) SELECT sum(amount) FROM big;
```

Related — [Recursive Query](#entry-recursive-query), [Materialized View](#entry-materialized-view)

[PostgreSQL · Recursive queries](https://www.postgresql.org/docs/current/queries-with.html)

<a id="entry-window-function"></a>
### Window Function · term

A calculation over a set of related rows that preserves each result row.

Specify an explicit frame and deterministic ordering for running calculations, especially when timestamps tie.

```sql
SELECT n, sum(n) OVER (ORDER BY n ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running FROM generate_series(1,4) n;
```

Related — [LAG()](#entry-lag), [RANK()](#entry-rank), [ROW_NUMBER()](#entry-row-number)

[PostgreSQL · Window functions](https://www.postgresql.org/docs/current/functions-window.html)

<a id="entry-keyset-pagination"></a>
### Keyset Pagination · term

Retrieving the next page using the last observed sort key as a boundary.

Use a unique tie-breaker and define null handling. Mutable sort keys can still cause gaps between requests.

**Documented use**  GitLab provides keyset pagination for traversing ordered database results using cursors. Its guide discusses tie-breaking and support for reverse navigation.

```sql
WITH events(t,id) AS (VALUES (2,1),(2,2),(3,3),(4,4)) SELECT * FROM events WHERE (t,id)>(2,1) ORDER BY t,id LIMIT 2;
```

Related — [Composite Index](#entry-composite-index), [MVCC](#entry-mvcc)

[GitLab · Keyset pagination](https://docs.gitlab.com/development/database/keyset_pagination/)

<a id="entry-full-text-search"></a>
### Full-Text Search · term

Retrieving documents by matching normalized words or phrases against a query.

Keep the tokenizer and language configuration consistent between indexing and querying.

```sql
SELECT to_tsvector('english','Running queries efficiently') @@ plainto_tsquery('english','run query') AS matches;
```

Related — [Inverted Index](#entry-inverted-index), [Vector Search](#entry-vector-search)

[PostgreSQL · Text search](https://www.postgresql.org/docs/current/textsearch-intro.html)

<a id="entry-vector-search"></a>
### Vector Search · term

Retrieving items near a query vector according to a distance or similarity measure.

Use the same embedding model and preprocessing on both sides. Benchmark against exact search with real filters.

**Documented use**  Facebook AI released Faiss for finding similar multimedia documents by comparing vectors. Its engineering article discusses how index choice affects memory, accuracy and search speed.

**Illustration**  For unit vectors, a dot product of 1 means the same direction. Search product descriptions by ranking the largest dot products first.

Related — [HNSW](#entry-hnsw), [Recall](#entry-recall)

[Meta · Image similarity search with Faiss](https://engineering.fb.com/2017/03/29/data-infrastructure/faiss-a-library-for-efficient-similarity-search/)

<a id="entry-materialized-view"></a>
### Materialized View · term

A stored query result that trades refresh work and storage for faster reads.

Publish a freshness timestamp. PostgreSQL concurrent refresh requires a qualifying unique index and an already populated view.

```sql
CREATE MATERIALIZED VIEW totals AS SELECT sum(n) AS total FROM generate_series(1,5) n;
REFRESH MATERIALIZED VIEW totals;
SELECT * FROM totals;
```

Related — [Denormalization](#entry-denormalization), [Data Freshness](#entry-data-freshness)

[PostgreSQL · Materialized views](https://www.postgresql.org/docs/current/rules-materializedviews.html)

<a id="entry-predicate-pushdown"></a>
### Predicate Pushdown · term

Evaluating filters closer to the data source to reduce work and transfer.

Check which predicates the source can execute. A type conversion or custom function may prevent pushdown.

**Illustration**  A warehouse reads only files with a matching event date before sending records to the join stage.

Related — [Partitioning](#entry-partitioning), [Query Plan](#entry-query-plan)

[BigQuery · Optimize query computation](https://cloud.google.com/bigquery/docs/best-practices-performance-compute)

<a id="entry-multirange-coverage"></a>
### Multirange Coverage · term

A normalized set of non-overlapping ranges that can represent disjoint periods.

Union observed intervals, then subtract them from expected coverage to find gaps. Include entities with no observations and treat a missing aggregate as an empty multirange.

**Illustration**  For a device expected online all day, union its observed intervals and compare them with that day. A quiet device must still appear in the expected-device input.

Related — [As-Of Join](#entry-as-of-join), [GENERATE_SERIES()](#entry-generate-series), [Data Freshness](#entry-data-freshness)

[PostgreSQL · Aggregate functions and range_agg](https://www.postgresql.org/docs/current/functions-aggregate.html)

<a id="entry-iejoin"></a>
### IEJoin · term

A join algorithm for conditions that compare two columns with inequalities.

For nonempty half-open intervals, overlap requires a.start < b.end and b.start < a.end. DuckDB may use IEJoin for these two inequalities; inspect the plan. A large result still takes time to produce.

**Illustration**  Join reservation intervals to maintenance windows only when the two half-open ranges overlap.

Related — [Join](#entry-join), [As-Of Join](#entry-as-of-join), [Query Plan](#entry-query-plan)

[DuckDB · IEJoin range joins](https://duckdb.org/2022/05/27/iejoin)

<a id="entry-dynamic-filtering"></a>
### Dynamic Filtering · term

A runtime filter built from one side of a join and applied while reading the other side.

Check whether the connector can push the filter into the scan. Compare bytes read and plan details; dynamic filtering has little value when the build side is large or the source cannot apply it.

**Illustration**  A query joins a huge fact table to a small list of active products. The engine can use product IDs from the build side to reduce fact-side reads.

Related — [Predicate Pushdown](#entry-predicate-pushdown), [Join](#entry-join), [Query Plan](#entry-query-plan)

[Trino · Dynamic filtering](https://trino.io/docs/current/admin/dynamic-filtering.html)

<a id="entry-coalesce"></a>
### COALESCE() · function

Returns the first non-null value from a list of expressions.

Use it for display fallbacks. Treating a missing measurement as zero changes an average.

```sql
SELECT COALESCE(NULL, 'Warehouse 4', 'Unknown') AS location;
```

Related — [NULLIF()](#entry-nullif), [Check Constraint](#entry-check-constraint)

[PostgreSQL · Conditional expressions](https://www.postgresql.org/docs/current/functions-conditional.html)

<a id="entry-nullif"></a>
### NULLIF() · function

Returns null when two expressions are equal and the first value otherwise.

Use a null denominator to distinguish undefined ratios from measured zero rates.

```sql
SELECT sales, visits, sales::numeric / NULLIF(visits,0) AS rate FROM (VALUES (3,10),(0,0)) AS t(sales,visits);
```

Related — [COALESCE()](#entry-coalesce), [Weighted Mean](#entry-weighted-mean)

[PostgreSQL · Conditional expressions](https://www.postgresql.org/docs/current/functions-conditional.html)

<a id="entry-row-number"></a>
### ROW_NUMBER() · function

Assigns a sequential number to each row within an ordered partition.

Specify a unique tie-breaker when choosing one record per business key.

```sql
WITH events(id,rev) AS (VALUES ('a',1),('a',2),('b',1)) SELECT *,row_number() OVER (PARTITION BY id ORDER BY rev DESC) AS position FROM events;
```

Related — [RANK()](#entry-rank), [Window Function](#entry-window-function)

[PostgreSQL · Window functions](https://www.postgresql.org/docs/current/functions-window.html)

<a id="entry-rank"></a>
### RANK() · function

Assigns equal ranks to peers and leaves gaps after ties.

Use DENSE_RANK when the next distinct value must have a consecutive rank.

```sql
SELECT score,rank() OVER (ORDER BY score DESC) AS place FROM (VALUES (7),(9),(9),(5)) AS t(score);
```

Related — [Window Function](#entry-window-function), [ROW_NUMBER()](#entry-row-number)

[PostgreSQL · Window functions](https://www.postgresql.org/docs/current/functions-window.html)

<a id="entry-lag"></a>
### LAG() · function

Reads a preceding row’s value within an ordered window.

The previous record may be several periods old. Check for gaps before interpreting the change.

```sql
SELECT day,qty,qty-lag(qty) OVER (ORDER BY day) AS delta FROM (VALUES (1,8),(2,12),(3,9)) AS t(day,qty);
```

Related — [Window Function](#entry-window-function), [Cohort Analysis](#entry-cohort-analysis)

[PostgreSQL · Window functions](https://www.postgresql.org/docs/current/functions-window.html)

<a id="entry-lead"></a>
### LEAD() · function

Reads a later row’s value without joining the table to itself.

Use the next change as the exclusive end of the current interval. Handle the open last interval explicitly.

```sql
SELECT start_day,lead(start_day) OVER (ORDER BY start_day) AS end_before FROM (VALUES (1),(5),(11)) AS t(start_day);
```

Related — [LAG()](#entry-lag), [Slowly Changing Dimension](#entry-slowly-changing-dimension)

[PostgreSQL · Window functions](https://www.postgresql.org/docs/current/functions-window.html)

<a id="entry-unnest"></a>
### UNNEST() · function

Expands an array into a set of rows.

Use WITH ORDINALITY to preserve element positions. Empty arrays generate no rows.

```sql
SELECT tag,position FROM unnest(ARRAY['urgent','paid']) WITH ORDINALITY AS t(tag,position);
```

Related — [First Normal Form (1NF)](#entry-first-normal-form-1nf), [Inverted Index](#entry-inverted-index)

[PostgreSQL · Array functions](https://www.postgresql.org/docs/current/functions-array.html)

<a id="entry-string-agg"></a>
### STRING_AGG() · function

Combines non-null strings into one delimited value.

Put the ordering inside the aggregate to make the output reproducible.

```sql
SELECT string_agg(name, ', ' ORDER BY name) AS labels FROM (VALUES ('red'),('blue'),(NULL)) AS t(name);
```

Related — [Join](#entry-join), [First Normal Form (1NF)](#entry-first-normal-form-1nf)

[PostgreSQL · Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html)

<a id="entry-tune-a-slow-query"></a>
### Tune a Slow Query · workflow

Identify expensive operations and verify a change against a representative workload.

Use a safe replica or test dataset and fixed parameters. EXPLAIN ANALYZE executes the statement.

1. Record baseline p50 and p95 latency, result counts, and concurrency.
2. Inspect EXPLAIN (ANALYZE, BUFFERS) for row estimate errors, repeated scans, disk spills and reads.
3. Try one targeted change, such as fresh statistics or an index matching a selective predicate.
4. Compare results including duplicate counts. Rerun with common and rare values under load.
5. Measure write overhead and storage growth before rollout. Revert if agreed budgets are exceeded.

Related — [Query Plan](#entry-query-plan), [Planner Statistics](#entry-planner-statistics), [Tail Latency](#entry-tail-latency)

[PostgreSQL · Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)

## Data Ingestion

<a id="entry-etl"></a>
### ETL · term

Extract, transform, load is a pipeline that prepares source records before writing them into a target system.

Keep replayable source batches and version the transformations. Account for rejected rows.

**Illustration**  A billing export is validated, converted to a common currency and loaded into a monthly revenue table.

Related — [ELT](#entry-elt), [Staging Table](#entry-staging-table), [Bulk Data Load](#entry-bulk-data-load)

[AWS · How ETL works](https://aws.amazon.com/what-is/etl/)

<a id="entry-elt"></a>
### ELT · term

Extract, load, transform is a pipeline that lands data first and transforms it inside the destination.

Restrict access to raw data and isolate transformation workloads from interactive queries.

**Illustration**  Land immutable daily files in a warehouse, then use SQL to derive reporting tables.

Related — [ETL](#entry-etl), [Data Lineage](#entry-data-lineage)

[AWS · How ETL works](https://aws.amazon.com/what-is/etl/)

<a id="entry-staging-table"></a>
### Staging Table · term

A temporary landing area for inspecting incoming records before publication.

Attach batch and source identifiers. Validate type conversions and uniqueness before merging.

**Illustration**  Import date strings as text, quarantine impossible dates and cast only accepted records into the target.

Related — [Data Contract](#entry-data-contract), [Bulk Data Load](#entry-bulk-data-load)

[Amazon Redshift · Staging tables](https://docs.aws.amazon.com/redshift/latest/dg/merge-create-staging-table.html)

<a id="entry-change-data-capture"></a>
### Change Data Capture · term

A technique for propagating inserts, updates, and deletes from a source to downstream systems.

Coordinate the initial snapshot and log position. Preserve source ordering where updates depend on one another.

**Illustration**  After a snapshot at offset 420, apply subsequent events in order. Record progress only after the target commit.

Related — [Write-Ahead Log](#entry-write-ahead-log), [Idempotency](#entry-idempotency), [Incremental Replication](#entry-incremental-replication)

[Debezium · PostgreSQL connector](https://debezium.io/documentation/reference/stable/connectors/postgresql.html)

<a id="entry-idempotency"></a>
### Idempotency · term

The property that applying the same operation repeatedly has the same effect as applying it once.

Use a stable event identifier and commit deduplication together with the effect. Compare payloads for conflicting reuse.

```sql
CREATE TABLE inbox (event_id int PRIMARY KEY);
INSERT INTO inbox VALUES (1),(1),(2) ON CONFLICT DO NOTHING;
SELECT count(*) FROM inbox;
```

Related — [Upsert](#entry-upsert), [Change Data Capture](#entry-change-data-capture)

[Amazon Builders’ Library · Idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)

<a id="entry-upsert"></a>
### Upsert · term

A write that inserts a new row or updates an existing one when a key conflicts.

Guard against late events overwriting newer versions. Deduplicate a batch before updating a key twice.

```sql
CREATE TABLE prices (id int PRIMARY KEY, rev int, price numeric);
INSERT INTO prices VALUES (1,1,7);
INSERT INTO prices VALUES (1,2,9) ON CONFLICT(id) DO UPDATE SET rev=excluded.rev, price=excluded.price WHERE excluded.rev>prices.rev RETURNING *;
```

Related — [Idempotency](#entry-idempotency), [Incremental Replication](#entry-incremental-replication)

[PostgreSQL · INSERT](https://www.postgresql.org/docs/current/sql-insert.html)

<a id="entry-watermark"></a>
### Watermark · term

A progress marker expressing how far a stream processor expects event time to have advanced.

Define a late-arrival policy. Idle partitions can hold back progress across a stream.

**Documented use**  Apache Beam uses watermarks to estimate event-time progress. A pipeline can emit a window result and later refine it as delayed records arrive.

**Illustration**  A watermark of noon lets the system close a morning window. A late 11:58 record goes to a correction path.

Related — [Late Data](#entry-late-data), [Data Freshness](#entry-data-freshness)

[Apache Beam · Watermarks and late data](https://beam.apache.org/documentation/programming-guide/#watermarks-and-late-data)

<a id="entry-late-data"></a>
### Late Data · term

Events that arrive after the processing boundary for their event time.

Retain enough history to correct affected windows. Publish revisions with stable keys.

**Illustration**  A mobile purchase syncs a day later. Update yesterday’s sales totals and refresh dependent reports.

Related — [Watermark](#entry-watermark), [Backfill](#entry-backfill)

[Apache Beam · Watermarks and late data](https://beam.apache.org/documentation/programming-guide/#watermarks-and-late-data)

<a id="entry-backpressure"></a>
### Backpressure · term

A signal to slow producers when consumers cannot keep up.

Bound the queue and monitor the age of its oldest item. Avoid retry loops that amplify overload.

**Illustration**  At 8,000 arrivals and 6,000 completions per second, the backlog grows by 2,000 every second until the rate changes.

Related — [Queue Time](#entry-queue-time), [Result Streaming](#entry-result-streaming)

[Apache Flink · Back pressure](https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/monitoring/back_pressure/)

<a id="entry-backfill"></a>
### Backfill · term

A load that populates missing historical records or recomputes them under changed logic.

Process bounded ranges, checkpoint after commit and monitor replica lag during the run.

**Documented use**  Apache Airflow supports creating runs for earlier intervals of a time-based DAG, with controls for reprocessing and concurrency.

**Illustration**  Recompute tax totals for January in daily batches. Compare each day with the source ledger before advancing.

Related — [Idempotency](#entry-idempotency), [Online Schema Migration](#entry-online-schema-migration)

[Apache Airflow · Backfill](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/backfill.html)

<a id="entry-jsonb-to-recordset"></a>
### JSONB_TO_RECORDSET() · function

Converts an array of JSON objects into rows with declared column types.

Missing fields become null. Validate required fields before merging the results.

```sql
SELECT * FROM jsonb_to_recordset('[{"id":7,"qty":2},{"id":9}]'::jsonb) AS t(id int,qty int);
```

Related — [Staging Table](#entry-staging-table), [Data Contract](#entry-data-contract)

[PostgreSQL · JSON functions](https://www.postgresql.org/docs/current/functions-json.html)

<a id="entry-regexp-replace"></a>
### REGEXP_REPLACE() · function

Replaces text matched by a regular expression.

Preserve raw values and record the rule version. Removing punctuation can collapse distinct identifiers.

```sql
SELECT regexp_replace('AB- 102-XY','[[:space:]-]','','g') AS cleaned;
```

Related — [Entity Resolution](#entry-entity-resolution), [Crosswalk Table](#entry-crosswalk-table)

[PostgreSQL · Pattern matching](https://www.postgresql.org/docs/current/functions-matching.html)

<a id="entry-bulk-data-load"></a>
### Bulk Data Load · workflow

Stage, validate, and publish large files in repeatable batches.

Use a manifest with immutable file IDs, expected row counts and a schema version. Keep live readers on the last approved batch.

1. Register a batch ID and reject already published file IDs.
2. Load into a staging table with COPY and explicit encoding, delimiter and null rules.
3. Validate required fields and keys. Record rejected rows and reasons.
4. Match input count to accepted plus rejected counts. Compare control totals by source.
5. Publish accepted records and mark the batch complete in one transaction. Rehearse replay and verify counts stay unchanged.

Related — [Staging Table](#entry-staging-table), [ETL](#entry-etl), [Idempotency](#entry-idempotency), [Reconcile Two Datasets](#entry-reconcile-two-datasets)

[PostgreSQL · Populating a database](https://www.postgresql.org/docs/current/populate.html)

<a id="entry-incremental-replication"></a>
### Incremental Replication · workflow

Start with a snapshot and keep a destination current from the change log.

Use a connector that coordinates the snapshot with a durable log offset. Some incremental snapshot protocols use low and high log watermarks to reconcile a chunk with concurrent changes; these are distinct from event-time watermarks. Monitor retained log storage during the initial copy.

**Documented use**  Netflix's DBLog paper presents incremental snapshots combined with log-based CDC and reports a production deployment. Its snapshot protocol coordinates chunks with concurrent changes.

1. Establish a consistent snapshot and log boundary before copying.
2. Load the snapshot and retain changes that arrive during the copy.
3. Apply inserts, updates and deletes in source order per key. Store the consumed offset with the commit.
4. Simulate a restart and confirm replay causes no duplicate effects.
5. Compare source and destination at a common position before directing traffic to the copy.

Related — [Change Data Capture](#entry-change-data-capture), [Upsert](#entry-upsert), [Replication Lag](#entry-replication-lag)

[Debezium · PostgreSQL connector](https://debezium.io/documentation/reference/stable/connectors/postgresql.html)

<a id="entry-reconcile-two-datasets"></a>
### Reconcile Two Datasets · workflow

Locate missing, duplicate, or changed records between source and target.

Align snapshot time, time zones, null handling, decimal scale and business keys.

1. Compare row counts, distinct keys and totals by partition.
2. Check duplicate keys on both sides before attempting a join.
3. Use a full outer join on required keys. Test values using IS DISTINCT FROM for null-safe comparisons.
4. Classify missing, extra and changed rows. Repair from the authoritative record.
5. Repeat comparisons and record unresolved exceptions with owners.

Related — [Grain](#entry-grain), [Decimal Precision](#entry-decimal-precision), [Crosswalk Table](#entry-crosswalk-table)

[PostgreSQL · Comparison predicates](https://www.postgresql.org/docs/current/functions-comparison.html)

## Storage & Caching

<a id="entry-columnar-storage"></a>
### Columnar Storage · term

A layout that stores values from the same column together for efficient analytical scans.

Project only the required fields. Narrow scans and similar adjacent values favor compression.

**Documented use**  Google’s Dremel combined columnar storage of nested records with a tree of workers to aggregate data across trillion-row tables. Its paper reports results for that architecture and workload.

**Illustration**  A report needs two of 80 Parquet columns. A projection-aware reader can skip the other 78 column chunks.

Related — [Dictionary Encoding](#entry-dictionary-encoding), [Partition Pruning](#entry-partition-pruning)

[Google Research · Dremel at web scale](https://research.google/pubs/dremel-interactive-analysis-of-web-scale-datasets-2/)

<a id="entry-dictionary-encoding"></a>
### Dictionary Encoding · term

Replacing repeated values with small integer codes and a lookup dictionary.

Estimate distinct values per block. A large dictionary of unique strings can exceed the original size.

**Illustration**  Map open and closed to 0 and 1, then pack repeated status values into bits.

Related — [Columnar Storage](#entry-columnar-storage), [Row Group](#entry-row-group)

[Apache Parquet · Encodings](https://parquet.apache.org/docs/file-format/data-pages/encodings/)

<a id="entry-row-group"></a>
### Row Group · term

A horizontal partition of a Parquet file with a separate column chunk for each field.

Balance sequential reads against the ability to skip groups. Sorting by frequent filters can improve statistics. A supporting reader can also use page indexes to skip pages inside a group; confirm the file contains the index and the reader uses it.

**Illustration**  A group spans March 1–8. File statistics let an April query skip the entire group. A page index may narrow a qualifying group further when the query's column predicate matches its page bounds.

Related — [Columnar Storage](#entry-columnar-storage), [Partition Pruning](#entry-partition-pruning)

[Apache Parquet · File format](https://parquet.apache.org/docs/file-format/)

<a id="entry-lazy-materialization"></a>
### Lazy Materialization · term

Deferring reads of wide or expensive columns until after filters and top-k selection reduce the candidate rows.

Rank candidates using narrow columns, then fetch large payloads for the winners. Columns needed for filtering or sorting must be read earlier. Compare bytes read with identical output and ordering.

**Illustration**  A search ranks ten million rows by timestamp and returns ten descriptions. The engine can rank IDs and timestamps first, then read the ten description payloads.

Related — [Columnar Storage](#entry-columnar-storage), [Query Plan](#entry-query-plan), [Predicate Pushdown](#entry-predicate-pushdown)

[ClickHouse · Lazy materialization](https://clickhouse.com/blog/clickhouse-gets-lazier-and-faster-introducing-lazy-materialization)

<a id="entry-partition-pruning"></a>
### Partition Pruning · term

Skipping data partitions whose bounds cannot satisfy a query predicate.

Use predicates compatible with the partition key and check the plan for excluded partitions.

**Documented use**  PostgreSQL supports partition pruning during planning and execution, including when a bound becomes known only at execution time.

**Illustration**  A February query over monthly partitions uses a half-open date range from February 1 to March 1.

Related — [Partitioning](#entry-partitioning), [Predicate Pushdown](#entry-predicate-pushdown)

[PostgreSQL · Table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html)

<a id="entry-lsm-tree"></a>
### LSM Tree · term

A log-structured merge tree buffers writes in memory and flushes them into sorted runs.

Background merges reclaim obsolete versions. Monitor compaction debt and read amplification. Key-value separation such as RocksDB BlobDB can reduce compaction writes for large values, at the cost of extra reads and blob garbage collection.

**Illustration**  A key may have several versions across runs. Readers use visible sequence numbers to choose the right one.

Related — [Compaction](#entry-compaction), [Bloom Filter](#entry-bloom-filter)

[RocksDB · Tuning guide](https://github.com/facebook/rocksdb/wiki/RocksDB-Tuning-Guide)

<a id="entry-compaction"></a>
### Compaction · term

Rewriting stored segments to consolidate data, reclaim space, or improve read locality.

Reserve temporary disk space. Drop deletion markers only when older values cannot reappear.

**Illustration**  Merge several sorted runs while retaining versions required by active snapshots.

Related — [LSM Tree](#entry-lsm-tree), [Write Amplification](#entry-write-amplification)

[RocksDB · Tuning guide](https://github.com/facebook/rocksdb/wiki/RocksDB-Tuning-Guide)

<a id="entry-bloom-filter"></a>
### Bloom Filter · term

A compact probabilistic membership test that can rule out absent keys.

A standard correctly maintained filter can return false positives. Confirm positives in the underlying records.

**Illustration**  A negative check skips a disk read. A positive check sends the lookup to the sorted file.

Related — [LSM Tree](#entry-lsm-tree), [Hash Index](#entry-hash-index)

[RocksDB · Bloom filters](https://github.com/facebook/rocksdb/wiki/RocksDB-Bloom-Filter)

<a id="entry-buffer-pool"></a>
### Buffer Pool · term

A memory region that holds frequently accessed database pages.

Measure physical reads alongside hit rate. A high overall hit rate can hide costly misses for a single query.

**Illustration**  The first lookup loads an index page into memory. Nearby lookups can reuse it without another disk read.

Related — [Result Cache](#entry-result-cache), [Tail Latency](#entry-tail-latency)

[PostgreSQL · Memory resources](https://www.postgresql.org/docs/current/runtime-config-resource.html)

<a id="entry-result-cache"></a>
### Result Cache · term

A store of previous query results for serving repeated requests quickly.

Include user permissions, parameters and dataset versions in the key. Define invalidation on policy or data changes.

**Illustration**  Keep a dashboard result for 30 seconds per tenant. A role change invalidates affected entries immediately.

Related — [Materialized View](#entry-materialized-view), [Cache Stampede](#entry-cache-stampede), [Row-Level Security](#entry-row-level-security)

[BigQuery · Using cached query results](https://cloud.google.com/bigquery/docs/cached-results)

<a id="entry-cache-stampede"></a>
### Cache Stampede · term

A surge of concurrent recomputations when a widely used cache entry expires.

Coalesce simultaneous misses per key and stagger expiry. Serve stale data only within an explicit freshness budget.

**Documented use**  Cloudflare describes collapsing concurrent requests behind a cache lock to keep an expired object from generating many simultaneous origin fetches.

**Illustration**  One request refreshes a popular report while the other 99 requests wait for that result.

Related — [Result Cache](#entry-result-cache), [Queue Time](#entry-queue-time)

[Cloudflare · Cache revalidation at scale](https://blog.cloudflare.com/sometimes-i-cache/)

<a id="entry-rollup"></a>
### Rollup · term

A stored aggregation at a coarser level of detail for faster queries.

Keep mergeable components. Combine sums and counts to calculate a weighted overall mean.

```sql
WITH daily(s,n) AS (VALUES (100,10),(60,2)) SELECT sum(s)::numeric/sum(n) AS overall_mean FROM daily;
```

Related — [Grain](#entry-grain), [Materialized View](#entry-materialized-view)

[Apache Druid · Data rollup](https://druid.apache.org/docs/latest/ingestion/rollup/)

<a id="entry-data-lake"></a>
### Data Lake · term

A repository of diverse data in native or open formats for reuse across workloads.

Catalog schemas, partitions, owners and access rules. Keep validated datasets distinguishable from raw files.

**Illustration**  Store raw click logs and cleaned Parquet sessions in separate locations. Analysts query the sessions and investigators can reprocess raw events.

Related — [Data Warehouse](#entry-data-warehouse), [Row Group](#entry-row-group)

[AWS · Data lakes](https://aws.amazon.com/what-is/data-lake/)

<a id="entry-data-warehouse"></a>
### Data Warehouse · term

A curated analytical store that integrates historical data for reporting and analysis.

Define shared dimensions, refresh schedules and measure semantics before combining sources.

**Illustration**  A retailer integrates store sales, web orders and returns so finance can reconcile daily net sales by channel.

Related — [Data Lake](#entry-data-lake), [Star Schema](#entry-star-schema)

[AWS · Data warehousing](https://aws.amazon.com/what-is/data-warehouse/)

<a id="entry-table-snapshot"></a>
### Table Snapshot · term

A versioned view of a table at a specific commit, often described by metadata and file references.

Retain files referenced by snapshots that readers still need. Expiration can remove the ability to reproduce older reads.

**Illustration**  An analyst pins a table version for a monthly report while ingestion publishes new files for the next period.

Related — [Data Lake](#entry-data-lake), [Retention Policy](#entry-retention-policy)

[Apache Iceberg · Snapshot expiration](https://iceberg.apache.org/docs/latest/maintenance/)

<a id="entry-accelerate-a-dashboard"></a>
### Accelerate a Dashboard · workflow

Reduce repeated scans while keeping reported metrics accurate and fresh.

Document the acceptable delay for each metric and preserve tenant boundaries.

1. Trace the slowest panels and separate queue, scan and rendering time.
2. Restrict projected columns and filter on partition keys. Check bytes read.
3. Precompute common groupings with sums and counts. Recompute affected windows after late events.
4. Cache by tenant, authorization scope, filters and source version. Expire or invalidate on change.
5. Compare cached and raw results at the same snapshot. Test cold and warm latency and stale-data behavior.

Related — [Result Cache](#entry-result-cache), [Rollup](#entry-rollup), [Partition Pruning](#entry-partition-pruning)

[BigQuery · Optimize query computation](https://cloud.google.com/bigquery/docs/best-practices-performance-compute)

## Scaling & Distribution

<a id="entry-sharding"></a>
### Sharding · term

Splitting a dataset across multiple database nodes to distribute storage and workload.

Choose a routing key that spreads traffic while keeping common transactions on one node.

**Illustration**  Route tenants to shards by a stable mapping. A tenant lookup hits one shard, while a global report must combine results from all shards.

Related — [Partitioning](#entry-partitioning), [Consistent Hashing](#entry-consistent-hashing), [Data Skew](#entry-data-skew), [Rebalance Shards](#entry-rebalance-shards)

[MongoDB · Sharding](https://www.mongodb.com/docs/manual/sharding/)

<a id="entry-partitioning"></a>
### Partitioning · term

Dividing a logical table into smaller physical pieces by range, list, or hash.

Choose boundaries that align with filters and retention rules. Multiple partitions can reside on a single server.

```sql
CREATE TABLE events (day date) PARTITION BY RANGE(day);
CREATE TABLE jan PARTITION OF events FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
INSERT INTO events VALUES ('2026-01-15');
SELECT tableoid::regclass AS target, day FROM events;
```

Related — [Partition Pruning](#entry-partition-pruning), [Sharding](#entry-sharding)

[PostgreSQL · Table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html)

<a id="entry-consistent-hashing"></a>
### Consistent Hashing · term

A placement scheme that limits how many keys move when nodes join or leave.

Virtual nodes improve balance. Plan transfer, replica placement and failure recovery separately.

**Documented use**  Amazon’s Dynamo distributed keys over a ring and used virtual nodes to move a share of the data as capacity changed.

**Illustration**  Place nodes at positions 20, 60 and 90 on a ring. Key 44 belongs to 60 until node 50 joins and takes that interval.

Related — [Sharding](#entry-sharding), [Rebalance Shards](#entry-rebalance-shards)

[Amazon Science · Dynamo key-value store](https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store)

<a id="entry-data-skew"></a>
### Data Skew · term

Uneven distribution of data or requests across parallel workers.

Measure the busiest worker, sizes of individual keys and task completion times. A single hot key may dominate the job.

**Illustration**  A tenant owns 60% of all rows. Hashing only by tenant leaves one worker with at least 60% of the scan.

Related — [Sharding](#entry-sharding), [Shuffle](#entry-shuffle)

[Amazon Redshift · Distribution styles](https://docs.aws.amazon.com/redshift/latest/dg/t_Distributing_data.html)

<a id="entry-data-locality"></a>
### Data Locality · term

Placing computation near the data it needs, or keeping related records together.

Co-locate frequently joined tables on the same distribution key when skew permits.

**Illustration**  Orders and payments are distributed by customer with matching shard placement. An equality join on that customer key can run locally on each worker.

Related — [Shuffle](#entry-shuffle), [Sharding](#entry-sharding)

[Amazon Redshift · Distribution styles](https://docs.aws.amazon.com/redshift/latest/dg/t_Distributing_data.html)

<a id="entry-shuffle"></a>
### Shuffle · term

A redistribution of records between workers, often by a grouping or join key.

Filter and aggregate locally before sending partial results. Inspect exchanged bytes and spill volume.

**Illustration**  Each worker sends a subtotal per store to the worker responsible for that store, reducing network volume.

Related — [Data Locality](#entry-data-locality), [Data Skew](#entry-data-skew)

[Amazon Redshift · Distribution styles](https://docs.aws.amazon.com/redshift/latest/dg/t_Distributing_data.html)

<a id="entry-read-replica"></a>
### Read Replica · term

A secondary copy that serves read queries and offloads the primary.

Route operations requiring immediate visibility to a sufficiently current node. Monitor replay position.

**Illustration**  Serve catalog browsing from replicas, then send the first read after a price update to the primary.

Related — [Replication Lag](#entry-replication-lag), [Eventual Consistency](#entry-eventual-consistency)

[PostgreSQL · Log shipping and standby servers](https://www.postgresql.org/docs/current/warm-standby.html)

<a id="entry-replication-lag"></a>
### Replication Lag · term

The gap between a source commit and its visibility on a replica.

Measure both time and position when possible. Time since the last replay can mislead during quiet periods.

**Illustration**  A replica receiving 18 MB/s and replaying 15 MB/s accumulates another 3 MB of backlog every second.

Related — [Read Replica](#entry-read-replica), [Write-Ahead Log](#entry-write-ahead-log)

[PostgreSQL · Log shipping and standby servers](https://www.postgresql.org/docs/current/warm-standby.html)

<a id="entry-quorum"></a>
### Quorum · term

A required set or count of participants for a distributed operation to proceed.

Overlapping read and write sets help expose recent writes. Correctness also depends on version ordering and the replication protocol.

**Illustration**  With three replicas, any pair intersects every other pair. A majority of two can still respond after one failure.

Related — [Eventual Consistency](#entry-eventual-consistency), [Failover](#entry-failover)

[Amazon Science · Dynamo key-value store](https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store)

<a id="entry-eventual-consistency"></a>
### Eventual Consistency · term

A guarantee that replicas converge if updates stop and propagation completes.

Define conflict resolution and acceptable staleness. Convergence alone provides no fixed time bound.

**Documented use**  Amazon’s Dynamo accepted concurrent versions during failures and allowed application-level reconciliation, including merging shopping cart updates.

**Illustration**  Two regions briefly show different profile photos. Once updates drain, both resolve to the same version.

Related — [Read Replica](#entry-read-replica), [Quorum](#entry-quorum)

[Amazon Science · Dynamo key-value store](https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store)

<a id="entry-merkle-tree-repair"></a>
### Merkle Tree Repair · term

Comparing compact tree summaries to locate ranges that differ between replicas.

Cassandra repair uses Merkle trees to find mismatching ranges before streaming repair data. Tree construction reads data. A mismatch locates divergence; it does not decide which value is correct for the business.

**Illustration**  Two replicas compare range summaries and descend into a mismatching branch before transferring the differing rows.

Related — [Reconcile Two Datasets](#entry-reconcile-two-datasets), [Read Replica](#entry-read-replica), [Quorum](#entry-quorum)

[Apache Cassandra · Repair](https://cassandra.apache.org/doc/latest/cassandra/managing/operating/repair.html)

<a id="entry-rebalance-shards"></a>
### Rebalance Shards · workflow

Move a portion of live data off an overloaded node while preserving write order.

Use a supported migration protocol with a single authoritative writer per key and a tested cutback procedure.

1. Measure hot key ranges and provision destination capacity.
2. Copy a consistent range snapshot while capturing subsequent writes.
3. Replay through a recorded boundary and verify counts and row contents.
4. Fence old writers, drain remaining changes and atomically update routing ownership.
5. Reject stale routes. Monitor errors and latency before deleting old data. Reverse-sync before any rollback after new writes.

Related — [Sharding](#entry-sharding), [Data Skew](#entry-data-skew), [Change Data Capture](#entry-change-data-capture)

[MongoDB · Sharding](https://www.mongodb.com/docs/manual/sharding/)

## Transactions

<a id="entry-acid"></a>
### ACID · term

Atomicity, consistency, isolation, and durability describe core transaction guarantees.

Choose an isolation level that protects business invariants. Consistency depends on correct constraints and transaction logic.

**Illustration**  A transfer debits and credits together. On failure before commit, neither change becomes permanent.

Related — [Isolation Level](#entry-isolation-level), [Write-Ahead Log](#entry-write-ahead-log)

[PostgreSQL · Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)

<a id="entry-mvcc"></a>
### MVCC · term

Multiversion concurrency control lets readers see consistent snapshots while other transactions write new versions.

Long-lived snapshots delay version cleanup. Snapshot scope depends on the isolation level.

**Illustration**  A report keeps reading yesterday’s price from its snapshot while another session commits today’s price.

Related — [Vacuum](#entry-vacuum), [Isolation Level](#entry-isolation-level)

[PostgreSQL · Concurrency control](https://www.postgresql.org/docs/current/mvcc-intro.html)

<a id="entry-isolation-level"></a>
### Isolation Level · term

A transaction setting that controls which effects of concurrent work can become visible.

In PostgreSQL READ COMMITTED, each statement takes a fresh snapshot. REPEATABLE READ keeps a stable snapshot for ordinary reads.

**Illustration**  Two counts in one READ COMMITTED transaction can differ when another session inserts and commits a row between them.

Related — [Serializability](#entry-serializability), [MVCC](#entry-mvcc)

[PostgreSQL · Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)

<a id="entry-serializability"></a>
### Serializability · term

A guarantee that committed transactions have the same effect as some serial execution.

Retry the entire transaction on serialization failure. Defer irreversible external effects until success.

**Illustration**  Two doctors each try to leave the last shift to the other. A serializable check of staffing can prevent both from committing.

Related — [Isolation Level](#entry-isolation-level), [Write Skew](#entry-write-skew)

[PostgreSQL · Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)

<a id="entry-write-skew"></a>
### Write Skew · term

An anomaly where transactions read overlapping state and update different rows, violating a shared rule.

In PostgreSQL, run the invariant check and write together at SERIALIZABLE in every participating transaction. Retry the entire transaction on a serialization failure.

**Illustration**  Two transactions can both take FOR SHARE on the same event row, see one seat left and insert separate bookings. Under SERIALIZABLE, one must retry if both bookings would violate the checked capacity.

Related — [Serializability](#entry-serializability), [Row Lock](#entry-row-lock)

[PostgreSQL · Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)

<a id="entry-row-lock"></a>
### Row Lock · term

A mechanism that restricts conflicting operations on selected rows until a transaction releases them.

Keep lock duration short. Ordinary MVCC reads can continue through most row locks.

```sql
CREATE TABLE jobs (id int PRIMARY KEY);
INSERT INTO jobs VALUES (5),(8);
SELECT * FROM jobs ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;
```

Related — [Deadlock](#entry-deadlock), [MVCC](#entry-mvcc)

[PostgreSQL · Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)

<a id="entry-deadlock"></a>
### Deadlock · term

A cycle of transactions that each wait for a resource held by another.

Acquire locks in a consistent order and retry the aborted transaction with bounded backoff.

**Illustration**  Transaction A holds row 1 and requests row 2. B holds row 2 and requests row 1. One must release its locks.

Related — [Row Lock](#entry-row-lock), [Serializability](#entry-serializability)

[PostgreSQL · Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)

<a id="entry-optimistic-concurrency-control"></a>
### Optimistic Concurrency Control · term

Detecting conflicting updates by checking whether a version changed since the read.

Match the primary key and expected version in the same update. If no row changes, check for a stale version, a missing item or insufficient stock before retrying.

```sql
CREATE TABLE inventory (sku text PRIMARY KEY, qty int NOT NULL, rev int NOT NULL);
INSERT INTO inventory VALUES ('A',7,2),('B',4,2);
UPDATE inventory SET qty=qty-1, rev=rev+1 WHERE sku='A' AND rev=2 AND qty>0 RETURNING sku,qty,rev;
SELECT sku,qty,rev FROM inventory ORDER BY sku;
```

Related — [Row Lock](#entry-row-lock), [Upsert](#entry-upsert)

[PostgreSQL · Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)

<a id="entry-write-ahead-log"></a>
### Write-Ahead Log · term

A record of changes written to stable storage before corresponding dirty data pages are persisted.

With durable synchronous commit, log flush latency affects commit time. Archive the log for point-in-time recovery.

**Illustration**  After a crash, the engine can redo logged changes whose table pages were still in memory.

Related — [Checkpoint](#entry-checkpoint), [Point-in-Time Recovery](#entry-point-in-time-recovery)

[PostgreSQL · WAL configuration](https://www.postgresql.org/docs/current/wal-configuration.html)

<a id="entry-heap-only-tuple-update"></a>
### Heap-Only Tuple Update · term

A PostgreSQL update that can avoid adding ordinary index entries for the new row version.

The new tuple must fit on the same heap page. Columns used by non-summarizing indexes must not change; BRIN and other summarizing indexes do not impose that restriction. Compare n_tup_hot_upd with n_tup_upd and leave page space where updates are frequent.

**Illustration**  Lowering a fillfactor leaves room for updated rows on their original page. A price change can then avoid new B-tree entries if indexed columns stay unchanged.

Related — [MVCC](#entry-mvcc), [Write Amplification](#entry-write-amplification), [Block Range Index](#entry-block-range-index)

[PostgreSQL · Heap-only tuple updates](https://www.postgresql.org/docs/current/storage-hot.html)

<a id="entry-checkpoint"></a>
### Checkpoint · term

A recovery milestone that bounds how far back log replay must start after a crash.

Space checkpoints to balance recovery time, background writes and log volume.

**Illustration**  After flushing required dirty pages and recording a checkpoint, recovery can start from its redo position.

Related — [Write-Ahead Log](#entry-write-ahead-log), [Buffer Pool](#entry-buffer-pool)

[PostgreSQL · WAL configuration](https://www.postgresql.org/docs/current/wal-configuration.html)

## Analytics

<a id="entry-grain"></a>
### Grain · term

The business event or level of detail represented by one fact row.

State the grain before defining measures. Aggregating after a one-to-many join may double-count facts.

**Illustration**  An order worth $60 has three line items. Summing a repeated order total over those lines incorrectly reports $180.

Related — [Star Schema](#entry-star-schema), [Join](#entry-join), [Rollup](#entry-rollup)

[Kimball Group · Dimensional modeling](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/)

<a id="entry-star-schema"></a>
### Star Schema · term

A dimensional model with a central fact table linked to descriptive dimensions.

Store measures at a consistent grain. Maintain stable dimension keys across reporting periods.

**Illustration**  For retail reporting, each receipt line references date, product and store dimensions and records units and net revenue.

Related — [Grain](#entry-grain), [Slowly Changing Dimension](#entry-slowly-changing-dimension)

[Kimball Group · Dimensional modeling](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/)

<a id="entry-slowly-changing-dimension"></a>
### Slowly Changing Dimension · term

A method for handling changes to descriptive attributes over time.

Type 1 overwrites old values. Type 2 adds a version with a new surrogate key and validity interval.

**Illustration**  A customer moves in June. A Type 2 dimension lets a May invoice keep the former region for historical revenue reporting.

Related — [Star Schema](#entry-star-schema), [As-Of Join](#entry-as-of-join), [Surrogate Key](#entry-surrogate-key)

[Kimball Group · Dimensional modeling](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/)

<a id="entry-as-of-join"></a>
### As-Of Join · term

A join matching each event to the nearest qualifying record in an ordered sequence.

Match by entity before ordering by time. Define tie-breaking and a maximum age for stale observations.

**Documented use**  DuckDB documents joining financial events to corresponding prices using a time inequality and an instrument key.

```sql
WITH quotes(t,price) AS (VALUES (1,10),(4,12),(8,9)), trades(t) AS (VALUES (3),(6)) SELECT t,(SELECT price FROM quotes q WHERE q.t<=trades.t ORDER BY q.t DESC LIMIT 1) AS price FROM trades;
```

Related — [Slowly Changing Dimension](#entry-slowly-changing-dimension), [Composite Index](#entry-composite-index)

[DuckDB · As-of joins](https://duckdb.org/docs/stable/guides/sql_features/asof_join.html)

<a id="entry-random-sampling"></a>
### Random Sampling · term

Selecting a random subset of records to estimate properties of the population.

Choose the sampling unit deliberately. Sampling pages can correlate observations when rows are physically clustered.

**Illustration**  Audit a random set of invoices rather than individual invoice lines so large invoices are not overrepresented.

Related — [HyperLogLog](#entry-hyperloglog), [Percentile](#entry-percentile)

[PostgreSQL · TABLESAMPLE](https://www.postgresql.org/docs/current/sql-select.html)

<a id="entry-hyperloglog"></a>
### HyperLogLog · term

A probabilistic sketch for estimating distinct counts with bounded memory.

Merge compatible sketches for overlapping populations. The classic relative standard error is approximately 1.04 divided by the square root of the register count.

**Documented use**  Redis implements PFADD and PFCOUNT for approximate unique counts. PFMERGE combines sets represented by compatible HyperLogLog sketches.

**Illustration**  Estimate unique visitors across daily partitions. Adding daily distinct counts would count repeat visitors more than once.

Related — [Random Sampling](#entry-random-sampling), [Rollup](#entry-rollup)

[Redis · HyperLogLog](https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/)

<a id="entry-cohort-analysis"></a>
### Cohort Analysis · term

Comparing groups that share a starting event over equal elapsed intervals.

Align observation windows. Recent groups may have incomplete later periods.

**Illustration**  Compare 30-day return rates by signup month. Exclude users whose first 30 days are still in progress.

Related — [Window Function](#entry-window-function), [Grain](#entry-grain)

[Google Analytics · Cohort exploration](https://support.google.com/analytics/answer/9670133)

<a id="entry-percentile"></a>
### Percentile · term

A cut point in an ordered distribution associated with a chosen fraction of observations.

State the interpolation convention. A percentile of pooled events generally differs from the mean of batch percentiles.

**Illustration**  Compare median response time with p99 to reveal a small population of slow requests.

Related — [PERCENTILE_CONT()](#entry-percentile-cont), [Tail Latency](#entry-tail-latency)

[PostgreSQL · Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html)

<a id="entry-weighted-mean"></a>
### Weighted Mean · term

An average in which each observation contributes in proportion to its weight.

When combining group means, weight by valid observation counts and guard against zero total weight.

```sql
WITH groups(avg_x,n) AS (VALUES (8,100),(20,5)) SELECT sum(avg_x*n)::numeric/nullif(sum(n),0) AS weighted_mean FROM groups;
```

Related — [Rollup](#entry-rollup), [NULLIF()](#entry-nullif)

[NumPy · Weighted averages](https://numpy.org/doc/stable/reference/generated/numpy.average.html)

<a id="entry-correlation"></a>
### Correlation · term

A measure of association between variables. Pearson correlation measures linear association.

Check scatter, outliers, missing pairs and confounders. A high correlation alone cannot establish cause.

**Illustration**  Compare queue depth and response time across the same one-minute intervals. Inspect load before attributing delays to queueing.

Related — [CORR()](#entry-corr), [Queue Time](#entry-queue-time)

[PostgreSQL · Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html)

<a id="entry-bitemporal-data"></a>
### Bitemporal Data · term

A history that records both when a fact applied in the modeled world and when the system knew that version.

Keep valid time separate from recorded transaction time. This supports reproducing a report as it was known then and correcting it later. Database-record time may differ from when a model could access a feature.

**Illustration**  A contract was effective on March 1, but the correction arrived on March 5. Querying both time dimensions distinguishes what was true from what the warehouse knew on March 3.

Related — [As-Of Join](#entry-as-of-join), [Slowly Changing Dimension](#entry-slowly-changing-dimension), [Data Lineage](#entry-data-lineage), [Point-in-Time Feature Join](#entry-point-in-time-feature-join)

[XTDB · Time in XTDB](https://docs.xtdb.com/about/time-in-xtdb.html)

<a id="entry-theta-sketch"></a>
### Theta Sketch · term

A mergeable probabilistic sketch for estimating distinct sets and their intersections or differences.

Use compatible sketches for set operations. Small intersections can have high relative error even when each set estimate looks stable. Use source records for membership decisions.

**Illustration**  Estimate overlap between two large player cohorts before deciding whether a more expensive exact comparison is needed.

Related — [HyperLogLog](#entry-hyperloglog), [Random Sampling](#entry-random-sampling), [Evaluate Search Quality](#entry-evaluate-search-quality)

[Apache DataSketches · Theta sketches](https://datasketches.apache.org/docs/Theta/ThetaSketches.html)

<a id="entry-percentile-cont"></a>
### PERCENTILE_CONT() · function

Calculates a continuous percentile by interpolating between ordered values.

Use PERCENTILE_DISC when the answer must be an observed value, such as a discrete rating.

```sql
SELECT percentile_cont(0.95) WITHIN GROUP (ORDER BY ms) AS p95_ms FROM (VALUES (20),(32),(45),(80),(140)) AS t(ms);
```

Related — [Tail Latency](#entry-tail-latency), [Percentile](#entry-percentile)

[PostgreSQL · Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html)

<a id="entry-corr"></a>
### CORR() · function

Computes the Pearson correlation coefficient for pairs of numeric values.

Check the number of complete pairs. Constant series make Pearson correlation undefined.

```sql
SELECT corr(ms,depth) AS r, regr_count(ms,depth) AS pairs FROM (VALUES (50,1),(82,2),(135,3),(NULL,4)) AS t(ms,depth);
```

Related — [Correlation](#entry-correlation), [Queue Time](#entry-queue-time)

[PostgreSQL · Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html)

<a id="entry-stddev-samp"></a>
### STDDEV_SAMP() · function

Computes sample standard deviation from non-null measurements.

At least two values are required. Large outliers can dominate this measure of dispersion.

```sql
SELECT avg(x),stddev_samp(x) AS spread FROM (VALUES (4),(5),(6)) AS t(x);
```

Related — [Random Sampling](#entry-random-sampling), [Percentile](#entry-percentile)

[PostgreSQL · Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html)

<a id="entry-date-trunc"></a>
### DATE_TRUNC() · function

Truncates a timestamp to a chosen calendar boundary.

For timestamps with time zones, specify the reporting zone. Local days near daylight saving changes may have 23 or 25 hours.

```sql
SELECT date_trunc('month',TIMESTAMPTZ '2026-03-19 10:30+00','UTC') AS month_start;
```

Related — [Cohort Analysis](#entry-cohort-analysis), [As-Of Join](#entry-as-of-join)

[PostgreSQL · Date and time](https://www.postgresql.org/docs/current/functions-datetime.html)

<a id="entry-generate-series"></a>
### GENERATE_SERIES() · function

Produces a sequence of values for ranges, calendars, and gap checks.

Bound the sequence carefully before joining. Distinguish missing data from a measured count of zero.

```sql
WITH loaded(day) AS (VALUES (1),(3),(4)) SELECT n AS missing_day FROM generate_series(1,5) n WHERE NOT EXISTS (SELECT FROM loaded WHERE day=n);
```

Related — [Data Freshness](#entry-data-freshness), [Backfill](#entry-backfill)

[PostgreSQL · Set-returning functions](https://www.postgresql.org/docs/current/functions-srf.html)

<a id="entry-round"></a>
### ROUND() · function

Rounds a numeric value to a specified number of decimal places.

PostgreSQL numeric ties round away from zero. Agree on per-line versus final-total rounding with finance.

```sql
SELECT round(2.345::numeric,2),round(-2.345::numeric,2) AS negative;
```

Related — [Decimal Precision](#entry-decimal-precision), [Decimal Scale](#entry-decimal-scale)

[PostgreSQL · Mathematical functions](https://www.postgresql.org/docs/current/functions-math.html)

<a id="entry-measure-cohort-retention"></a>
### Measure Cohort Retention · workflow

Calculate what share of new users return after a defined interval.

Define meaningful activity, time zone and account identity. Freeze a reporting cutoff.

1. Assign each user a first qualifying activity date over the full available history.
2. Group users by their start week and deduplicate activity per user and day.
3. Join to activity on day 30 and keep only users with a complete observation window.
4. Divide returning users by eligible users per cohort. Reconcile a small cohort by hand before publishing.

Related — [Cohort Analysis](#entry-cohort-analysis), [Grain](#entry-grain), [NULLIF()](#entry-nullif)

[Google Analytics · Cohort exploration](https://support.google.com/analytics/answer/9670133)

<a id="entry-pilot-level-difficulty-forecasting"></a>
### Pilot Level Difficulty Forecasting · workflow

Rank level versions for human playtesting against an agreed first-attempt clear-rate target.

Treat this as a proposed pilot. Published attempts-per-success research does not validate a first-session clear-rate forecast. Use only approved, versioned studio data and keep data access, training and model artifacts within the studio's chosen boundary.

**Documented use**  The Lily's Garden research study required players to have completed at least 200 levels and used historical player and level features to predict attempts on unseen levels. It does not validate first-session clear-rate forecasts.

1. Define the audience and first exposure before scoring. Join the terminal outcome to its attempt and level version. Classify quits, crashes, missing telemetry and unfinished attempts separately.
2. Freeze each feature at the designer-review cutoff using point-in-time availability. Exclude outcomes and later corrections. Keep bot results separate unless the bot could have run by that cutoff.
3. Set a baseline from comparable historical levels and audience cohorts. Compare a simple model first; test a neural network only if board structure or other inputs add value on held-out releases.
4. Hold out later releases and entire level families for the final comparison. Use the same holdout for every method and report coverage and sample counts.
5. Measure calibration and mean absolute error in percentage points. At a fixed review budget, count confirmed below-target levels caught and missed. Include a random sample of unflagged levels to estimate misses.
6. Review uncertain cases with designers. Collect outcomes for the exact shipped version, then evaluate the forecast before retraining. Do not automatically change level design from model output.

Related — [Cohort Analysis](#entry-cohort-analysis), [Point-in-Time Feature Join](#entry-point-in-time-feature-join), [Data Leakage](#entry-data-leakage), [Probability Calibration](#entry-probability-calibration), [Training-Serving Skew](#entry-training-serving-skew), [Bitemporal Data](#entry-bitemporal-data), [Evaluate Search Quality](#entry-evaluate-search-quality)

[Research · Cold-start level difficulty prediction](https://arxiv.org/html/2401.17436v1)

## Graphs & Linking

<a id="entry-property-graph"></a>
### Property Graph · term

A representation of entities as nodes and relationships as edges with associated attributes.

Give each edge a direction and meaning. Preserve timestamps and evidence when links change over time.

**Documented use**  Facebook built TAO to serve its social graph. Object and association lookups let applications retrieve relationships such as the comments on a particular post.

**Illustration**  An account sends money to another account. The directed transfer edge records amount, timestamp and transaction ID.

Related — [Recursive Query](#entry-recursive-query), [Connected Component](#entry-connected-component)

[Meta · TAO and the social graph](https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/)

<a id="entry-recursive-query"></a>
### Recursive Query · term

A query that repeatedly applies a step to a growing result, often to traverse a hierarchy.

Define anchor rows, a termination condition and a strategy for cycles. Track visited IDs when paths may repeat.

```sql
WITH RECURSIVE tree(id,parent) AS (VALUES (1,NULL::int),(2,1),(3,2)), walk(id) AS (SELECT id FROM tree WHERE parent IS NULL UNION SELECT t.id FROM tree t JOIN walk w ON t.parent=w.id) SELECT * FROM walk ORDER BY id;
```

Related — [Cycle Detection](#entry-cycle-detection), [Common Table Expression](#entry-common-table-expression), [Property Graph](#entry-property-graph)

[PostgreSQL · Recursive queries](https://www.postgresql.org/docs/current/queries-with.html)

<a id="entry-cycle-detection"></a>
### Cycle Detection · term

Finding a path that returns to a previously visited node along that path.

For directed dependency graphs, distinguish nodes on the active path from completed branches.

**Illustration**  A depends on B, B depends on C, and C depends on A. Block publication of the build order until the cycle is resolved.

Related — [Directed Acyclic Graph](#entry-directed-acyclic-graph), [Recursive Query](#entry-recursive-query)

[PostgreSQL · Recursive queries](https://www.postgresql.org/docs/current/queries-with.html)

<a id="entry-directed-acyclic-graph"></a>
### Directed Acyclic Graph · term

A directed network with no path that loops back to its starting node.

Use topological order for prerequisite scheduling. Independent branches can execute concurrently.

**Illustration**  The sales dashboard waits for orders and returns. Either upstream table can refresh first.

Related — [Cycle Detection](#entry-cycle-detection), [Data Lineage](#entry-data-lineage)

[Apache Airflow · DAGs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html)

<a id="entry-shortest-path"></a>
### Shortest Path · term

A path minimizing the number of hops or total edge cost between two nodes.

Breadth-first search handles equal hop costs. Dijkstra’s algorithm requires nonnegative edge weights.

**Illustration**  A 12-minute direct route loses to two connected segments taking 4 and 5 minutes. The latter minimizes travel time.

Related — [Property Graph](#entry-property-graph), [Spatial Index](#entry-spatial-index)

[Neo4j · Dijkstra’s shortest path](https://neo4j.com/docs/graph-data-science/current/algorithms/dijkstra-source-target/)

<a id="entry-connected-component"></a>
### Connected Component · term

A maximal set of vertices connected by paths in an undirected graph.

Weak components ignore direction. In record-linkage clusters, review candidate bridge edges because one erroneous link can join two large groups. A bridge metric is a review signal, not proof that the link is false.

**Documented use**  Splink documents bridge metrics for identifying candidate links that connect record-linkage clusters. The metric prioritizes review; it does not prove a link is false. https://moj-analytical-services.github.io/splink/topic_guides/evaluation/clusters/graph_metrics.html

**Illustration**  Group accounts linked by a shared payment instrument for investigation. Shared infrastructure alone does not establish fraud.

Related — [Property Graph](#entry-property-graph), [Entity Resolution](#entry-entity-resolution)

[Neo4j · Connected components](https://neo4j.com/docs/graph-data-science/current/algorithms/wcc/)

<a id="entry-pagerank"></a>
### PageRank · term

A ranking algorithm that distributes importance through outgoing links with a probability of jumping elsewhere.

Choose the graph boundary carefully. Heavy linking from a template can bias rankings.

**Illustration**  Rank reference pages using incoming citations. A citation from a well-connected paper can carry more weight than one from an isolated paper.

Related — [Property Graph](#entry-property-graph), [Hybrid Search](#entry-hybrid-search)

[Neo4j · PageRank](https://neo4j.com/docs/graph-data-science/current/algorithms/page-rank/)

<a id="entry-entity-resolution"></a>
### Entity Resolution · term

Identifying records from different sources that refer to the same real-world entity.

Measure false merges and missed matches on labeled examples. Agreement on a rare value can be more informative than agreement on a common one; calibrate false links and missed matches by value-frequency band. Keep ambiguous cases separate for review.

**Documented use**  The UK Ministry of Justice developed Splink to link records that describe the same entity without a shared unique identifier. Its public guide uses probabilistic comparisons to account for imperfect data. Splink documents term-frequency adjustments that weight agreement on rare values differently from agreement on common values. This improves comparison scoring in its linkage model; it does not make a single value sufficient proof of identity. https://moj-analytical-services.github.io/splink/topic_guides/comparisons/term-frequency.html

**Illustration**  Link a court record and a case management record despite differences in name formatting, using independent evidence and a review threshold.

Related — [Blocking](#entry-blocking), [Crosswalk Table](#entry-crosswalk-table), [Link Records Across Sources](#entry-link-records-across-sources)

[UK Ministry of Justice · Linking records with Splink](https://dataingovernment.blog.gov.uk/2022/09/23/splink-fast-accurate-and-scalable-record-linkage/)

<a id="entry-blocking"></a>
### Blocking · term

Restricting record comparisons to plausible candidate pairs before detailed matching.

Combine multiple blocking rules to recover matches missed by a single field. Measure candidate recall on known matches.

**Illustration**  Ten thousand records yield 49,995,000 unordered pairs. Comparing within 100 equal groups of 100 reduces that to 495,000 pairs.

Related — [Entity Resolution](#entry-entity-resolution), [Recall](#entry-recall), [Fuzzy Matching](#entry-fuzzy-matching)

[UK Ministry of Justice · Linking records with Splink](https://dataingovernment.blog.gov.uk/2022/09/23/splink-fast-accurate-and-scalable-record-linkage/)

<a id="entry-crosswalk-table"></a>
### Crosswalk Table · term

A mapping between the identifiers or codes used by different systems.

Store source namespace, canonical ID, effective dates and match provenance. Enforce the intended mapping cardinality.

**Illustration**  CRM account 14 and billing customer 702 both map to canonical account 901. Source IDs remain available for audit.

Related — [Entity Resolution](#entry-entity-resolution), [Surrogate Key](#entry-surrogate-key), [Data Lineage](#entry-data-lineage)

[UK Ministry of Justice · Linking records with Splink](https://dataingovernment.blog.gov.uk/2022/09/23/splink-fast-accurate-and-scalable-record-linkage/)

<a id="entry-fuzzy-matching"></a>
### Fuzzy Matching · term

Scoring similarity between values that may contain minor differences or errors.

Calibrate the threshold against labeled pairs. Short strings and common names can produce misleading matches.

**Illustration**  A single insertion changes “Jon” to “John”. Use that edit distance as one feature alongside verified identifiers.

Related — [Blocking](#entry-blocking), [Link Records Across Sources](#entry-link-records-across-sources)

[UK Ministry of Justice · Linking records with Splink](https://dataingovernment.blog.gov.uk/2022/09/23/splink-fast-accurate-and-scalable-record-linkage/)

<a id="entry-link-records-across-sources"></a>
### Link Records Across Sources · workflow

Resolve identities across datasets while preserving uncertain matches for review.

Keep original IDs and field provenance. Require permission to combine the sources and restrict access to identifying fields.

**Documented use**  The UK Ministry of Justice’s Splink guide demonstrates probabilistic record linkage when identifiers are missing. The checklist below is an illustrative adoption procedure.

1. Normalize formats on a working copy and profile missing or reused identifiers.
2. Match verified unique IDs first. Generate remaining candidate pairs with several blocking rules.
3. Score candidates on independent evidence and calibrate against labeled matches and nonmatches.
4. Send ambiguous pairs and conflicting identifiers to review. Keep unresolved records separate.
5. Write approved mappings to a versioned crosswalk. Audit false merges and missed matches on held-out examples.

Related — [Entity Resolution](#entry-entity-resolution), [Blocking](#entry-blocking), [Crosswalk Table](#entry-crosswalk-table), [Search Precision](#entry-search-precision)

[UK Ministry of Justice · Linking records with Splink](https://dataingovernment.blog.gov.uk/2022/09/23/splink-fast-accurate-and-scalable-record-linkage/)

## Search & Retrieval

<a id="entry-hybrid-search"></a>
### Hybrid Search · term

Combining lexical and semantic retrieval to find both exact and conceptually relevant results.

Fuse ranked lists or calibrate scores on a validation set. Raw cosine and lexical scores use different scales.

**Documented use**  Azure AI Search uses reciprocal rank fusion to combine independently ranked lexical and vector matches.

**Illustration**  A support search needs an exact error code and a conceptual match for a paraphrased symptom. Combine both candidate lists and rerank.

Related — [Full-Text Search](#entry-full-text-search), [Vector Search](#entry-vector-search), [Reciprocal Rank Fusion](#entry-reciprocal-rank-fusion)

[Microsoft · Hybrid search ranking](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)

<a id="entry-reciprocal-rank-fusion"></a>
### Reciprocal Rank Fusion · term

Combining search results by summing reciprocal rank contributions across lists.

For each list containing a document, add 1 divided by the sum of a positive offset and the rank. Tune the offset on known queries.

**Documented use**  Azure AI Search uses ranking position to fuse keyword and vector lists that have different score scales.

**Illustration**  With offset 60, a result ranked first and third scores 1/61 + 1/63, ahead of a result ranked first in only one list.

Related — [Hybrid Search](#entry-hybrid-search), [Recall](#entry-recall)

[Microsoft · Hybrid search ranking](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)

<a id="entry-recall"></a>
### Recall · term

The fraction of all relevant records successfully retrieved.

An exact baseline can measure approximate neighbor recall. For human relevance use labeled queries and document any gaps in judgments.

**Illustration**  If a query retrieves 16 of 20 known relevant records, recall is 80%, regardless of how many irrelevant records also appear.

Related — [Search Precision](#entry-search-precision), [HNSW](#entry-hnsw), [Evaluate Search Quality](#entry-evaluate-search-quality)

[scikit-learn · Precision and recall](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html)

<a id="entry-roaring-bitmap"></a>
### Roaring Bitmap · term

A compressed bitmap that stores exact membership sets using containers suited to local value density.

Intersect bitmaps only when their row-ID namespaces match. Segment-local row IDs are not global identities. Count distinct entities only after deduplicating stable entity IDs across matching rows.

**Illustration**  Two filters select row-ID sets for the same segment. Their exact intersection gives rows satisfying both predicates.

Related — [Selectivity](#entry-selectivity), [Evaluate Search Quality](#entry-evaluate-search-quality), [HyperLogLog](#entry-hyperloglog)

[Apache Druid · Segments and bitmap indexes](https://druid.apache.org/docs/latest/design/segments)

<a id="entry-search-precision"></a>
### Search Precision · term

The fraction of retrieved records that are relevant to the query.

Compare precision at the same result depth. Report recall alongside precision when missing records are costly.

**Illustration**  Eight useful documents in a ten-result list give precision@10 of 0.8.

Related — [Recall](#entry-recall), [Evaluate Search Quality](#entry-evaluate-search-quality)

[scikit-learn · Precision and recall](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html)

<a id="entry-spatial-index"></a>
### Spatial Index · term

An index that narrows geometric searches using spatial bounds or partitions.

Check coordinate reference systems and distance units. Apply an exact geometric test after a bounding-box filter when needed.

**Illustration**  A delivery application filters candidate depots by bounding box and then checks which are within 5 km by geographic distance.

Related — [Shortest Path](#entry-shortest-path), [B-tree Index](#entry-b-tree-index)

[PostGIS · Spatial indexing](https://postgis.net/workshops/postgis-intro/indexing.html)

<a id="entry-result-streaming"></a>
### Result Streaming · term

Delivering query rows in batches as they become available.

Set a fetch size and close abandoned cursors. Blocking sorts or aggregations can still delay the first row.

**Illustration**  An export reads 5,000 rows per fetch and writes each batch before requesting the next, keeping client memory bounded.

Related — [Backpressure](#entry-backpressure), [Keyset Pagination](#entry-keyset-pagination), [Query Cancellation](#entry-query-cancellation)

[PostgreSQL · FETCH](https://www.postgresql.org/docs/current/sql-fetch.html)

<a id="entry-query-cancellation"></a>
### Query Cancellation · term

Requesting that an active statement stop before it completes.

Propagate cancellation from client to database. Check transaction state before reusing a connection after an error.

**Illustration**  A dashboard user changes a filter. The service cancels the obsolete query and discards late results by request ID.

Related — [Statement Timeout](#entry-statement-timeout), [Connection Pool](#entry-connection-pool)

[PostgreSQL · Canceling queries](https://www.postgresql.org/docs/current/libpq-cancel.html)

<a id="entry-bm25"></a>
### BM25 · term

A lexical ranking function using term rarity, saturating term frequency, and document length normalization.

Evaluate the analyzer and field weights on representative searches. Rare identifiers can dominate scores.

**Illustration**  A search for a repair code ranks a matching manual above a broad FAQ containing only frequently used words.

Related — [Full-Text Search](#entry-full-text-search), [Hybrid Search](#entry-hybrid-search)

[Elasticsearch · BM25 similarity](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity)

<a id="entry-block-max-wand"></a>
### Block-Max WAND · term

A top-k retrieval algorithm that uses score upper bounds to skip document blocks that cannot beat the current result threshold.

Correct upper bounds preserve the top results while avoiding some scoring work. Requiring an exact total hit count can reduce or remove the savings; report count semantics separately from top-k accuracy.

**Illustration**  After the result heap fills, a block whose maximum possible score is below the current kth score can be skipped.

Related — [BM25](#entry-bm25), [Recall](#entry-recall), [Search Precision](#entry-search-precision)

[Elasticsearch · Block-Max WAND](https://www.elastic.co/blog/faster-retrieval-of-top-hits-in-elasticsearch-with-block-max-wand)

<a id="entry-evaluate-search-quality"></a>
### Evaluate Search Quality · workflow

Compare retrieval methods on relevance, response time, and operating cost.

Prepare representative queries including rare identifiers, misspellings and broad questions. Keep a test set separate from tuning.

1. Freeze the corpus, permissions, relevance judgments and evaluation depth.
2. Run the current ranking and challenger on the same queries. Use exhaustive search for an exact vector baseline.
3. Measure precision and recall at k. Review regressions by query type.
4. Measure p95 latency, memory and throughput under expected concurrency.
5. Select a configuration meeting the quality floor and latency budget. Recheck after the corpus changes.

Related — [Hybrid Search](#entry-hybrid-search), [Recall](#entry-recall), [Search Precision](#entry-search-precision), [HNSW](#entry-hnsw)

[scikit-learn · Precision and recall](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html)

## Operations

<a id="entry-vacuum"></a>
### Vacuum · term

PostgreSQL maintenance that reclaims space from row versions no longer visible to transactions.

Regular VACUUM usually makes space reusable inside the table. Watch long transactions and transaction ID age.

**Illustration**  A frequently updated queue accumulates old versions. Check autovacuum activity and dead tuple estimates before changing thresholds.

Related — [MVCC](#entry-mvcc), [Planner Statistics](#entry-planner-statistics)

[PostgreSQL · Routine vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html)

<a id="entry-planner-statistics"></a>
### Planner Statistics · term

Summaries of distributions and distinct counts used to estimate query costs.

Refresh statistics after large loads. Extended statistics can describe correlations that single-column summaries miss.

```sql
CREATE TABLE observations AS SELECT n%5 AS bucket FROM generate_series(1,1000) n;
ANALYZE observations;
SELECT attname,n_distinct FROM pg_stats WHERE tablename='observations';
```

Related — [Query Plan](#entry-query-plan), [Selectivity](#entry-selectivity)

[PostgreSQL · Planner statistics](https://www.postgresql.org/docs/current/planner-stats.html)

<a id="entry-tail-latency"></a>
### Tail Latency · term

The slower end of a response-time distribution, often reported as p95 or p99.

Include waiting and transfer time in end-to-end measurements. Segment by workload and concurrency.

**Illustration**  A dashboard has a 90 ms median and a 4 s p99. Inspect slow traces for lock waits, skew or cold reads.

Related — [Percentile](#entry-percentile), [Queue Time](#entry-queue-time), [Tune a Slow Query](#entry-tune-a-slow-query)

[Google SRE · Monitoring distributed systems](https://sre.google/sre-book/monitoring-distributed-systems/)

<a id="entry-queue-time"></a>
### Queue Time · term

Time a request spends waiting for execution capacity.

Trace admission, connection acquisition and query execution separately. Adding workers may overload a saturated database.

**Illustration**  A request spends 850 ms waiting for a connection and 50 ms running SQL. If the wait stays fixed, reducing SQL time can save at most 50 ms. Under load, shorter queries can also free connections sooner.

Related — [Connection Pool](#entry-connection-pool), [Tail Latency](#entry-tail-latency)

[Google SRE · Monitoring distributed systems](https://sre.google/sre-book/monitoring-distributed-systems/)

<a id="entry-connection-pool"></a>
### Connection Pool · term

A bounded set of database connections reused across client requests.

Budget for every application instance. Reset session state when sharing connections across users.

**Illustration**  Twenty service instances with pools of 15 can open 300 database connections. Reserve capacity for maintenance.

Related — [Queue Time](#entry-queue-time), [Query Cancellation](#entry-query-cancellation)

[PgBouncer · Pool settings](https://www.pgbouncer.org/config.html)

<a id="entry-statement-timeout"></a>
### Statement Timeout · term

A limit on the elapsed time permitted for a database statement.

Set workload-specific budgets and roll back failed transaction blocks. A client timeout alone may leave work running.

```sql
SET statement_timeout='2s';
SHOW statement_timeout;
```

Related — [Query Cancellation](#entry-query-cancellation), [Row Lock](#entry-row-lock)

[PostgreSQL · Client defaults](https://www.postgresql.org/docs/current/runtime-config-client.html)

<a id="entry-point-in-time-recovery"></a>
### Point-in-Time Recovery · term

Restoring a backup and replaying archived changes up to a selected recovery target.

Test the entire log chain in isolation. Record the target time zone and how transactions at the boundary are treated.

**Illustration**  Recover to just before a mistaken deletion, extract the missing records and reconcile them with later valid activity.

Related — [Write-Ahead Log](#entry-write-ahead-log), [Restore to a Point in Time](#entry-restore-to-a-point-in-time)

[PostgreSQL · Continuous archiving and recovery](https://www.postgresql.org/docs/current/continuous-archiving.html)

<a id="entry-failover"></a>
### Failover · term

Transferring service to a standby after a primary becomes unavailable.

Fence the former writer before promotion to avoid divergent writes. Check potential data loss from replication lag.

**Illustration**  A leader loses connectivity. The cluster isolates it, promotes a healthy standby and redirects clients to the new writer.

Related — [Replication Lag](#entry-replication-lag), [Quorum](#entry-quorum)

[PostgreSQL · Log shipping and standby servers](https://www.postgresql.org/docs/current/warm-standby.html)

<a id="entry-retention-policy"></a>
### Retention Policy · term

Rules specifying how long records and their copies are kept before archival or deletion.

Account for legal holds, backups, derived tables, caches and delayed deletion in versioned storage.

**Illustration**  A 90-day event policy expires old partitions after hold checks. Backup copies age out under a documented separate schedule.

Related — [Table Snapshot](#entry-table-snapshot), [Data Lineage](#entry-data-lineage)

[Apache Iceberg · Snapshot expiration](https://iceberg.apache.org/docs/latest/maintenance/)

<a id="entry-row-level-security"></a>
### Row-Level Security · term

Database policies that filter which rows a role may read or modify.

Test through the actual application role. PostgreSQL table owners normally bypass policies unless forced, and privileged roles may bypass them.

**Illustration**  A shared orders table restricts customers to their own tenant using a server-controlled identity. Test both reads and attempted writes.

Related — [Result Cache](#entry-result-cache), [Data Contract](#entry-data-contract)

[PostgreSQL · Row security policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

<a id="entry-data-lineage"></a>
### Data Lineage · term

A record of where data came from and how transformations produced downstream outputs.

Capture dataset versions, job runs and column mappings so a changed source can be traced to affected outputs.

**Illustration**  A currency field changes units. Trace downstream revenue models and dashboards before publishing the replacement.

Related — [Directed Acyclic Graph](#entry-directed-acyclic-graph), [Data Contract](#entry-data-contract)

[OpenLineage · Object model](https://openlineage.io/docs/spec/object-model/)

<a id="entry-data-contract"></a>
### Data Contract · term

An agreement between producers and consumers about schema, meaning and quality expectations.

Validate constraints at the boundary and version incompatible changes. Name an owner for breaking changes.

**Illustration**  An order feed requires a unique event_id, a UTC timestamp and a nonnegative amount in cents. Reject a silent switch to dollars.

Related — [Staging Table](#entry-staging-table), [Check Constraint](#entry-check-constraint), [Data Freshness](#entry-data-freshness)

[dbt · Model contracts](https://docs.getdbt.com/docs/mesh/govern/model-contracts)

<a id="entry-data-freshness"></a>
### Data Freshness · term

How recently a dataset reflects upstream activity.

Distinguish source silence from ingestion failure using a heartbeat or an expected batch schedule.

**Illustration**  A pipeline finishes at 10:00 but its latest source snapshot is 06:00. At 10:15 the snapshot is four hours and fifteen minutes old.

Related — [Watermark](#entry-watermark), [Replication Lag](#entry-replication-lag)

[dbt · Source freshness](https://docs.getdbt.com/reference/resource-properties/freshness)

<a id="entry-restore-to-a-point-in-time"></a>
### Restore to a Point in Time · workflow

Recover from an unwanted change using a base backup and archived logs.

Use an isolated recovery environment. Never overwrite the original data directory during a rehearsal.

1. Identify the last known good transaction or timestamp and confirm its time zone.
2. Choose a backup predating the target and verify log coverage and timeline.
3. Restore the backup and configure replay to pause at the target.
4. Confirm recovery reached the intended point. Inspect affected rows and verify application invariants.
5. Measure recovery time and data loss. Plan reconciliation of legitimate writes after the target before cutover.

Related — [Point-in-Time Recovery](#entry-point-in-time-recovery), [Write-Ahead Log](#entry-write-ahead-log), [Reconcile Two Datasets](#entry-reconcile-two-datasets)

[PostgreSQL · Continuous archiving and recovery](https://www.postgresql.org/docs/current/continuous-archiving.html)

<a id="entry-online-schema-migration"></a>
### Online Schema Migration · workflow

Change a schema incrementally while old and new application versions coexist.

Estimate lock cost in a realistic environment and set a short lock timeout for disruptive DDL.

1. Add a compatible nullable field and deploy code that maintains both representations atomically.
2. Backfill missing values in small primary-key batches without overwriting newer writes.
3. Compare new and old representations and validate constraints.
4. Switch readers gradually and monitor mismatches, errors and latency.
5. Keep rollback support until old clients are retired. Remove obsolete writes before dropping old fields.

Related — [Backfill](#entry-backfill), [Row Lock](#entry-row-lock), [Data Contract](#entry-data-contract)

[GitLab · Avoiding downtime in migrations](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/)

## ML & Prediction

<a id="entry-point-in-time-feature-join"></a>
### Point-in-Time Feature Join · term

Joining each prediction example to the latest feature value available at its prediction cutoff.

Use event time and feature availability time where late arrival or correction is possible. Event time alone can admit information that the model could not yet access. Confirm the feature store's point-in-time semantics.

**Illustration**  A level review on Tuesday uses the latest player cohort summary available Tuesday. A correction that arrived Thursday is excluded from that historical feature row.

Related — [As-Of Join](#entry-as-of-join), [Bitemporal Data](#entry-bitemporal-data), [Data Leakage](#entry-data-leakage), [Data Lineage](#entry-data-lineage)

[Feast · Point-in-time joins](https://docs.feast.dev/getting-started/concepts/point-in-time-joins)

<a id="entry-data-leakage"></a>
### Data Leakage · term

Information from evaluation data or an unavailable future fact entering model training or features.

Fit preprocessing on training folds only. For each prediction, exclude facts and outcomes unavailable at its decision time. A feature is not leakage just because it correlates with the target; its timing and availability matter.

**Illustration**  A post-level clear count is used to predict the level's first-attempt clear rate. The count reveals the outcome instead of describing what was known before release.

Related — [Point-in-Time Feature Join](#entry-point-in-time-feature-join), [Probability Calibration](#entry-probability-calibration), [Evaluate Search Quality](#entry-evaluate-search-quality)

[scikit-learn · Data leakage](https://scikit-learn.org/stable/common_pitfalls.html#data-leakage)

<a id="entry-probability-calibration"></a>
### Probability Calibration · term

Agreement between predicted probabilities and observed outcome frequencies.

Assess calibration on untouched, representative data. Show cohort sizes and uncertainty; a well-ranked model can still produce probabilities that are systematically too high or low.

**Illustration**  Among comparable predictions near 70%, about 70% should succeed over enough observations. A small cohort needs uncertainty intervals before its rate is interpreted.

Related — [Evaluate Search Quality](#entry-evaluate-search-quality), [Search Precision](#entry-search-precision), [Cohort Analysis](#entry-cohort-analysis)

[scikit-learn · Probability calibration](https://scikit-learn.org/stable/modules/calibration.html)

<a id="entry-training-serving-skew"></a>
### Training-Serving Skew · term

A difference between feature values computed for training and those computed when predictions are made.

Compare offline and live feature calculations for the same event. Keep transformations, defaults, time zones and version rules consistent. Investigate skew separately from changes in the population or outcome relationship.

**Illustration**  Offline features count retries from session starts, while the live pipeline counts them from level starts. Model inputs then differ for the same play history.

Related — [Point-in-Time Feature Join](#entry-point-in-time-feature-join), [Data Lineage](#entry-data-lineage), [Change Data Capture](#entry-change-data-capture)

[Google · ML production systems monitoring](https://developers.google.com/machine-learning/crash-course/production-ml-systems/monitoring)

<a id="entry-screen-design-changes-with-simulations"></a>
### Screen Design Changes with Simulations · workflow

Use repeatable bot simulations to shortlist game changes for more costly testing.

Treat predictions as estimates of simulator outputs under a versioned game build, bot and seed policy. They do not establish human response or live balance. Use a model only if it reduces simulation cost without hiding missed cases.

**Documented use**  A shooter study compared model estimates with repeat simulations for 60 selected class pairings across 20 maps, using ten matches per case. Its confidence-interval results were mixed. This supports a narrow experiment on simulator outputs under that setup, not predictions of human response.

1. Choose one simulator output and a decision threshold, such as clear probability under a fixed bot. Version the build, bot policy, mechanics and seed set.
2. Run a baseline with repeated seeds. Keep the outcome distribution and estimate simulation noise, not just the mean.
3. If simulations are costly, train a simple surrogate to approximate those simulator outputs from design and state features. Fit preprocessing on training data only.
4. Hold out entire level families or design variants. Compare surrogate errors and ranking against fresh simulator runs on the same holdout.
5. Use predictions to shortlist changes under a fixed compute budget. Re-run every shortlisted change with fresh seeds and the same bot before drawing conclusions.
6. Review candidate changes with designers. Use human playtests for claims about player experience and do not automatically ship model recommendations.

Related — [Data Leakage](#entry-data-leakage), [Probability Calibration](#entry-probability-calibration), [Bitemporal Data](#entry-bitemporal-data), [Evaluate Search Quality](#entry-evaluate-search-quality)

[Research · Simulation-based shooter balancing](https://arxiv.org/abs/2103.15451)
