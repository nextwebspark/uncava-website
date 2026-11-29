---
title: Paging and rate limits
description: How Uncava API lists page, how many requests a key and an address may make each minute, and how to back off when the limit is reached.
keywords:
  - pagination
  - page size
  - rate limit
  - '429 Too Many Requests'
  - Retry-After
  - throttling
sidebar:
  order: 5
lastUpdated: 2026-11-29
---

## Paging

List routes take `page`, counted from 0, and `size`, which is 25 by default and at most 100. They answer:

```json
{ "data": [ ... ], "page": 0, "size": 25, "totalCount": 142 }
```

Read until `(page + 1) * size >= totalCount`:

```bash
page=0
while :; do
  body=$(curl -s "$BASE/projects/$PROJECT_ID/candidates?page=$page&size=100" \
    -H "Authorization: Bearer $UNCAVA_API_KEY")
  echo "$body" | jq -c '.data[]'
  total=$(echo "$body" | jq '.totalCount')
  [ $(( (page + 1) * 100 )) -ge "$total" ] && break
  page=$((page + 1))
done
```

- **The universe route is not paged.** It answers a whole stage in one call, or refuses a stage of more than 5,000 companies or 10,000 executives with `400 PUBLIC_API_UNIVERSE_TOO_LARGE` rather than cutting it short. Use the paged routes for a stage that large.
- **Executives are listed first mapped first;** positions newest first.

## Rate limits

| Limit           | Per minute   |
| --------------- | ------------ |
| Each API key    | 60 requests  |
| Each IP address | 300 requests |

Past either limit, the answer is `429 RATE_LIMITED` with a `Retry-After` header in seconds. Wait that long, then retry.

- The per-address budget counts every request, refused ones included. Callers behind one shared address, such as an office network or a pool of cloud functions, share its 300.
- Build to the stated limits, and spread a large sync over several minutes rather than bursting.

The MCP server has its own limits: see [Connect an MCP client](/docs/developers/mcp-connect#limits).

Next: [Writes and retries](/docs/developers/writes-and-retries).
