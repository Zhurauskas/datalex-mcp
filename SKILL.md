---
name: datalex
description: Look up database engineering terms, PostgreSQL functions, and operational workflows for modeling, ingestion, cross-referencing, analysis, scaling, maintenance, and retrieval.
---

# DataLex

Use the local datalex MCP for database engineering questions. The dictionary is read-only and requires no production data.

1. Search with search_terms using concise keywords, or list_workflows for procedures. Use list_categories for category IDs. Follow nextOffset when browsing.
2. Call get_term on selected slugs before using the implementation guidance. Distinguish documented use from an illustrative example.
3. Use related_terms or find_path to explore connected topics. A path is a reading order, not a deployment sequence.
4. Cite source URLs from the entries. Identify database-specific assumptions and explain how to verify correctness and performance under the user's workload.
5. For approximate results, state what is being estimated and how to measure error against a baseline.

If the MCP is unavailable and the package is on disk, run node dist/datalex.cjs search "keywords" --json or node dist/datalex.cjs get slug --json from the package root. The full catalog is dist/dictionary.json.
