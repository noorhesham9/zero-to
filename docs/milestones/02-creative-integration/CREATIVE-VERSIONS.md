# Creative versions

| Version | Commit or place | Content | State |
|---|---|---|---|
| Entrance | `ec38a41` | Preloader, Hidden Identity corridor, provisional arrival | Entrance kept. Arrival replaced by the approved hero |
| V8 to V21 | `ff9b9d5` to `9accee0` | Studies of the hero, walls, rings and phone picture | Superseded, in Git history |
| V22 | `84c2062` | Hero with glass ribbons | Historical reference |
| V23 | `b63f1c3` | Living Book: hero becomes a print, page turn, ZERO, blue hall | Book kept. Blue hall at `/?ending=hall` |
| V24 | Uncommitted in the worktree | Hero repairs, Manifesto page, billboard, street | Included in V25 |
| **V25** | Uncommitted in the worktree; local tag `recovery/engine-02-v25` | Street with four billboards, seven posters, four worlds | **Integrated** |

V22 and `ec38a41` were historical references only. The integrated source is V25, compared picture by picture with its running prototype; see [VISUAL-PARITY.md](VISUAL-PARITY.md).

The prototype worktree was not changed. It still runs on its own:

    cd client
    npx vite --config engine-v8/vite.config.mjs     # http://127.0.0.1:4208
