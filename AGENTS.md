# Layout regression checks

- Header positioning and reserved-space rules belong in `src/styles/header.css`. Do not reintroduce layout overrides for those elements in global CSS or page styles.
- Preserve the reserved expanded header height during scroll. Only the fixed header may compact; main content must keep its document position.
- Keep explicit font subsets, font preloads and the no-late-swap font policy unless an equivalent solution is measured in the browser.
- After any change to the shared layout, global styles, typography, header, navigation or page loading: run `npm run build`. It includes regression tests; fix failures before delivery.
- Then use `npm run preview:layout` and the supported browser tools. Test widths 1440 and 390: reload, scroll down/up, visit every header destination, return home, and open/close the mobile menu. Check the actual scroll behavior, not only final coordinates after loading.
- Wait for `html[data-layout-check-status="done"]` after each case and require `data-layout-check-result="passed"`. Inspect `data-layout-diagnostics.failures` if it fails. Include a scroll check in development preview after stylesheet edits as well, because hot reload can change CSS ordering.
- Do not claim browser checks passed if they were unavailable or skipped. Report that limitation explicitly. Never silence the checks to get a passing build.
