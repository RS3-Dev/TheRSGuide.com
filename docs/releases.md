# Staging and production

- **Staging** (staging.thersguide.com) follows `main`. Every merge deploys
  there. It is public, carries a notice and is hidden from search engines.
- **Production** follows the `production` branch. Publishing a GitHub release
  moves that branch to the release's tag. Never push to it by hand.

Hosts watch their branch through their own GitHub app, so this repository holds
no hosting credentials. The fallback server follows `production` too.

## Release

1. Check the change on staging.
2. On GitHub, open **Releases → Draft a new release**, create a tag on `main`
   and publish it.

**Release to production** checks that the tag is on `main`, runs the lint, tests
and build again, moves `production`, then posts the changelog to Discord. If a
check fails, production stays as it was. A release marked as a prerelease does
nothing.

The workflow finishes when the branch has moved. The host then builds and
deploys it, so check the site a few minutes later.

## Roll back

Open **Actions → Release to production → Run workflow** and enter an earlier
release tag. Rollbacks are not announced on Discord. Database and environment
variable changes are not rolled back.

GitHub can refuse this if the older tag has different workflow files. In that
case an administrator can move the branch:

```bash
git fetch origin --tags
git push --force-with-lease origin 'v1.2.3^{commit}:refs/heads/production'
```

## Discord changelog

The workflow needs a `DISCORD_WEBHOOK_URL` Actions secret holding a channel's
incoming webhook URL. Do not commit the URL. If only that step fails, use
**Re-run failed jobs**. A partly delivered changelog can be repeated.

```bash
npx vitest run .github/scripts/notify-discord.test.mjs
```
