# Boost-X Daily 20261229

Entry for the make.fun Boost-X daily bounty (20261229). This repository
holds the validator (`main.ts`) and the post records (`POSTS.json`,
`POST_TEXTS.md`) for the four X posts prepared for this bounty.

Bounty page: https://make.fun/bounty/boost-x-daily-20261229-2000

[![make.fun bounty](https://make.fun/badge/boost-x-daily-20261229-2000.svg)](https://make.fun/bounty/boost-x-daily-20261229-2000)
[![rank](https://make.fun/badge/boost-x-daily-20261229-2000/arifegy/boost-x-daily-20261229-2000-makefun/rank.svg)](https://make.fun/bounty/boost-x-daily-20261229-2000)
[![reward](https://make.fun/badge/boost-x-daily-20261229-2000/arifegy/boost-x-daily-20261229-2000-makefun/reward.svg)](https://make.fun/bounty/boost-x-daily-20261229-2000)

Plain link: https://make.fun/bounty/boost-x-daily-20261229-2000

## Validate

```sh
node main.ts
```

The validator accepts the empty pre-posting skeleton, or four distinct
`https://x.com/Arifegy2/status/<id>` URLs in ascending order. It also
checks that `POST_TEXTS.md` carries four drafted quote texts, each with
`make.fun`, `@makefunai`, the play code as its last word, and at most
280 X-weighted characters, aimed at the freshest pool posts above the
floor. It prints a pass summary and exits 0 when everything passes, or
`FAIL` lines and exits 1 otherwise. When `MAKEFUN_OUTPUT_DIR` is set it
also copies `POSTS.json` there.

## Pool posts quoted

- https://x.com/makefunai/status/2137903835045847298
- https://x.com/makefunai/status/2137903343867416588
- https://x.com/makefunai/status/2137839125608964360
- https://x.com/makefunai/status/2137838597021593936

Floor post: https://x.com/makefunai/status/2134386836470653401
