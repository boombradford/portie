# RoleScout Production Deploy

## Recommended Host

Use Render as a single Node web service with a persistent disk. Do not deploy this SQLite build to Vercel serverless because the database needs a persistent filesystem.

## Render

1. Push this repo to GitHub.
2. In Render, create a new Blueprint from the repo.
3. Use `render.yaml`.
4. Set `ROLESCOUT_BASIC_AUTH` to `zach:<strong-password>`.
5. Deploy.

The persistent disk is mounted at:

```text
/opt/render/project/src/data
```

The production database path is:

```text
/opt/render/project/src/data/rolescout.sqlite
```

## Commands

```bash
npm run build
node server/index.js
npm run gather
```

## Production Notes

- `ROLESCOUT_BASIC_AUTH` enables browser Basic Auth. Leave it unset only for local development.
- `PORT` is supplied by Render and is used automatically.
- `ROLESCOUT_DB_PATH` must point inside the persistent disk.
- `npm run gather` can be run manually or from a Render cron/background job.
