# OSS Race

Two developers, hard open-source issues split evenly, one scoreboard.

Each player gets the same number of issues (an odd number, so there's no tie on count). Progress is shared live: both players see each other's status, PR links and test screenshots.

## Scoring

| Status | Points | Needs |
| --- | --- | --- |
| Not started | 0 | |
| Working | 0 | |
| PR opened | 2 | The GitHub PR link and at least one test screenshot |
| Merged | 3 | The same |

The server enforces the "Needs" column, so a PR only counts with its proof. Each player can only change their own issues.

## How it works

- `src/data/contest.json`: the issue list (id, player, repo, issue, language, difficulty, how to test, what to screenshot, repo rules).
- `src/app/api/progress`: GET returns everyone's progress; POST updates one issue after checking that player's PIN.
- `src/app/api/upload`: stores a test screenshot in Vercel Blob. The page shrinks images to at most 1600 px as JPEG first.
- Progress is kept in Upstash Redis. Without Redis (local development) it's kept in memory and resets on restart.

## Environment variables

| Name | What |
| --- | --- |
| `PLAYER1_NAME`, `PLAYER2_NAME` | Names on the scoreboard |
| `PLAYER1_PIN`, `PLAYER2_PIN` | Each player's PIN for editing their own list |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Set by the Upstash Redis integration on Vercel |
| `BLOB_READ_WRITE_TOKEN` | Set when a Vercel Blob store is connected |

## Run locally

```bash
npm install
PLAYER1_PIN=1111 PLAYER2_PIN=2222 npm run dev
```
