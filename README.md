# DataLex · Database dictionary MCP

Look up 142 terms, 16 SQL functions and 15 workflows across 13 areas. The 173 entries include 49 PostgreSQL examples, 106 distinct reference links and a connected set of editorial cross-references.

DataLex runs locally using Node.js 20 or newer. A supported Node.js LTS release is recommended. The server requires no hosting, npm install, API key, account or database credentials. Your AI client may have its own fees or send tool inputs and outputs to its model provider.

## Connect in under a minute

Extract the ZIP into a permanent folder. Open a terminal there. If you downloaded just the single file, use its actual location in place of the dist path below.

Check the installation with this command.

```sh
node dist/datalex.cjs get "Entity Resolution"
```

**Codex on macOS or Linux**

```sh
codex mcp add datalex -- node "$PWD/dist/datalex.cjs" mcp
codex mcp get datalex
```

**Codex on Windows PowerShell**

```powershell
codex mcp add datalex -- node (Resolve-Path .\dist\datalex.cjs).Path mcp
codex mcp get datalex
```

**Claude Code on macOS or Linux**

```sh
claude mcp add --transport stdio --scope user datalex -- node "$PWD/dist/datalex.cjs" mcp
```

**Claude Code on Windows PowerShell**

```powershell
claude mcp add --transport stdio --scope user datalex -- node (Resolve-Path .\dist\datalex.cjs).Path mcp
```

**Other local MCP clients**

Merge this entry into your client's MCP settings. Use an absolute path for the file. If the client cannot find Node, use the absolute path to the Node executable too.

```json
{
  "mcpServers": {
    "datalex": {
      "command": "node",
      "args": ["/absolute/path/to/dist/datalex.cjs", "mcp"]
    }
  }
}
```

On Windows, use a drive-letter absolute path and escape each backslash for JSON. For example, a server entry can look like this:

```json
{
  "command": "node",
  "args": ["C:\\DataLex\\dist\\datalex.cjs", "mcp"]
}
```

If the client cannot find Node, set `command` to the absolute path to `node.exe`, escaping its backslashes too.

Start a new client session. The client starts the process automatically. A manually launched stdio process waits for protocol messages and does not print a welcome screen. Remove the Codex registration with `codex mcp remove datalex`.

## Try these requests

- Use DataLex to find the workflow for linking two customer lists without a shared ID. Explain how to review uncertain matches and preserve the original keys.
- Show a DataLex reading path between a B-tree index and keyset pagination. Give me the sample SQL and describe a failure mode when records change.
- Use DataLex to evaluate hybrid search. Explain how to measure precision, recall and p95 latency against an exact baseline.
- Find the level difficulty forecasting workflow. Separate the cited research from the proposed pilot and show how point-in-time features, later-release holdouts and designer review limit the claims.
- Find a way to speed up an interactive report over a large events table. Distinguish techniques that preserve exact counts from estimates. Cite the references in DataLex.

## Tools

| Tool | Arguments | Result |
| --- | --- | --- |
| `list_categories` | none | Category IDs and counts by entry type |
| `search_terms` | optional query, category, type, limit, offset | Ranked summaries with slugs for detailed lookup |
| `get_term` | slug | Full entry by slug, title or exact alias, with a source and an example or steps |
| `related_terms` | slug | Incoming and outgoing links with definitions |
| `find_path` | from, to | Shortest chain of editorial links in either direction |
| `list_workflows` | optional query, category, limit, offset | Procedures to retrieve with get_term |
| `list_saved_terms` | none | Entries from the optional DATALEX_SAVED environment variable |

Search is local and lexical. It favors titles and aliases over body text. It also indexes documented uses and source titles. Use short keywords and follow the returned slugs. Type accepts term, function or workflow. The default limit is 10, the maximum is 50. Pass nextOffset as offset to continue. Omit the query to browse alphabetically. Set DATALEX_SAVED on the MCP process to a comma-separated list such as `sharding,CDC,entity-resolution` to configure bookmarks. The server does not record usage or maintain a popularity ranking.

Resources are `datalex://dictionary/catalog` and `datalex://dictionary/entry/{slug}`. The Markdown and JSON exports are in dist.

## Command line

```sh
node dist/datalex.cjs categories
node dist/datalex.cjs search "cross referencing" --limit 3
node dist/datalex.cjs search --category analytics --type function --json
node dist/datalex.cjs workflows "load"
node dist/datalex.cjs get link-records-across-sources
node dist/datalex.cjs related "entity resolution"
node dist/datalex.cjs path "B-tree index" "keyset pagination"
```

## Optional local HTTP

Start `node dist/datalex.cjs http 7341` and keep that process running. Use the Streamable HTTP URL `http://127.0.0.1:7341/mcp`. The longer route `/mcp/database-dictionary` is equivalent. The endpoint accepts MCP POST requests. A GET request to the MCP URL returns 405 by design.

For the JSON catalog use `http://127.0.0.1:7341/dictionary/databases`. Examples of supported query strings include `?q=sharding`, `?slug=entity-resolution`, `?categories=1` and `?type=workflow&limit=5&format=text`.

HTTP listens on loopback only, with Host and Origin checks. There is no remote authentication. A client running in a hosted service cannot use this loopback address. No public endpoint is deployed.

## Evidence and limits

Entries contain practical notes and a source link. Some entries include a documented use from that source. Illustrations, example values and workflow checklists are original teaching examples. They do not predict production performance. Confirm versions, workload, permissions, backup coverage and rollback behavior before applying changes.

The MCP only returns reference material. It cannot inspect a live system, execute SQL, connect to game telemetry or train a model. The level-difficulty workflow is a proposed validation procedure, not a validated predictor. The SQL snippets are independent examples for a fresh PostgreSQL sandbox. Some create objects, write rows, or alter session settings. Run them in isolation. Vendor-specific behavior can differ across engines.

## License

DataLex's original source code and dictionary content are available under the MIT License in `LICENSE`. Third-party components included in the standalone executable retain their own licenses. See `dist/NOTICES.txt` for the bundled dependency notices.

## Maintain the dictionary

The ready-to-run file bundles its dependencies and the data. To edit it, use the source in the ZIP and run `npm ci` in the extracted folder, followed by `npm test`. The test suite rebuilds the executable and exports, checks IDs and references, runs SQL in PGlite, and exercises both transports with the official MCP SDK. SQL examples must return rows; the optimistic concurrency example also checks its changed row and complete final inventory against expected values. The transport checks require a free loopback port 27341. For a build alone use `npm run build`.

In src/entries.txt, a heading starts with #. Each following line contains six pipe-delimited fields in this order.

```text
id|Title|Definition|Implementation note|Example|related-id another-id
```

Prefix a function ID with + and a workflow ID with !. Start runnable SQL with >. Separate workflow steps with ~. Add the source to src/refs.txt, search aliases to src/aliases.txt, and any documented usage note to src/cases.txt. Short reference codes expand to PostgreSQL documentation URLs. The build derives public slugs from titles, so keep titles stable for existing clients. Restart the client after rebuilding. Third-party notices are in dist/NOTICES.txt and the executable.
