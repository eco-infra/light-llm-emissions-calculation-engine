## Summary

<!-- Describe what this PR changes and why. -->

## Related Issues / Tasks

<!-- Link any related issues or Kanzo tasks (e.g. Closes #12). -->

## Checklist

- [ ] Code follows our offline-first, agent-agnostic, deterministic design principles (`CONTRIBUTING.md`).
- [ ] Added or updated unit tests in `tests/*.test.ts`.
- [ ] `npm run typecheck`, `npm run build`, and `npm test` pass locally.
- [ ] If `data/*.json` changed:
  - [ ] Every factor has complete provenance (`source`, `url`, `publishedDate`, `accessedDate`, `factorVersion`, `license`, `energyBoundary`).
  - [ ] Source license is compatible with ISC (no `CC BY-NC-SA` or unverified factors).
  - [ ] Regenerated `DATA.md` with `npm run docs:data` and verified `npm run docs:data -- --check` passes.
