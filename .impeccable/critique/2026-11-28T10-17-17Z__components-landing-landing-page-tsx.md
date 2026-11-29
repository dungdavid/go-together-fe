---
target: landing page (logged-out /)
total_score: 18
max_score: 32
na_heuristics: 7,10
p0_count: 2
p1_count: 2
target_identity: "file:/home/dung-vo/Vide-coding/go together/frontend/components/landing/landing-page.tsx"
target_fingerprint: "sha256:4fb7d9121febc2c5ae81229e23fdd4cc124aa7347d4e5caccfd27b901147b859"
target_path: /home/dung-vo/Vide-coding/go together/frontend/components/landing/landing-page.tsx
timestamp: 2026-11-28T10-17-17Z
slug: components-landing-landing-page-tsx
---
Method: dual-agent (A: ab64395745f5ca60c · B: aab281fe8f4478e8f)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2/4 | Mock stats shown with no "this is a demo" label |
| 2 | Match System / Real World | 3/4 | Boarding-pass/airline metaphor lands well; "Tobe continue..." breaks it |
| 3 | User Control and Freedom | 1/4 | Visitor dropped into live dashboard nav tabs with nowhere useful to go |
| 4 | Consistency and Standards | 1/4 | Marketing page literally reuses the authenticated app's TopNav/bottom-tab shell |
| 5 | Error Prevention | 3/4 | No destructive actions on this surface |
| 6 | Recognition Rather Than Recall | 3/4 | Section labels are descriptive |
| 7 | Flexibility and Efficiency | n/a | Not applicable - Persuade surface |
| 8 | Aesthetic and Minimalist Design | 2/4 | Dashboard chrome competes with the hero before any copy is read |
| 9 | Error Recovery | 3/4 | No error states present to fail |
| 10 | Help and Documentation | n/a | Not applicable - short persuade page |
| Total | | 18/32 | Acceptable (56%) |

## Design Specificity Verdict

LLM assessment: Hero copy is specific to this product's mechanic. Structurally the page is generic SaaS furniture (stat tiles, progress bars, counters) wrapped around two genuinely non-generic ideas: the perspective color system and the boarding-pass artifact.

Deterministic scan: Static scan of landing-page.tsx alone = 0 issues. Live rendered page = 27 issues, all from shared components pulled in around it: low-contrast x4 (hero CTA white-on-#ff5a3c at 3.1:1, TopNav label same pairing), dark-glow x4, undersized-ui-text x17 (mostly inside LandscapePassCard, 9-10px labels), kicker-above-heading x1 ("Hanh khach" above "Tobe continue..."), nested-cards x1.

Nothing wrong lives in the authored page - everything flagged comes from shared TopNav/BottomNav/LandscapePassCard chrome rendering around it. The 3.1:1 contrast finding matches a pre-existing issue flagged out-of-scope in the Phase 1 UX audit.

One B finding discounted as tooling artifact: desktop screenshot showed content confined to a small region - matches a known screenshot-capture-tool glitch already confirmed via DOM measurement earlier in this project (real width was correct, 1424px).

## Overall Impression

The writing and two signature ideas (perspective colors, boarding pass) are strong enough to save. The single biggest opportunity: give this route its own header/footer instead of the dashboard's shell, and most P0/P1 issues disappear.

## What's Working

1. The hero metaphor - specific to this product's mechanic, not swappable boilerplate.
2. AA-compliant entity-color stats - darkened accessible variants (>=5.6:1) rather than raw brand swatches.
3. The boarding-pass showcase placement - genuine "I want one" artifact, correctly placed before the final CTA.

## Priority Issues

[P0] The page is wrapped in live dashboard chrome, not a marketing shell
Why it matters: cold visitors see nav tabs, avatar bubbles, search, and a working "Them chuyen di" button before reading any copy - signals "you're already logged in." Mobile bottom tab bar + floating "+" sit beside the final CTA and can be mistaken for it.
Fix: dedicated chrome-free header for logged-out "/", suppress TopNav/BottomNav entirely when logged out.
Suggested command: /impeccable layout

[P0] No visible keyboard focus ring on the primary CTA
Why it matters: the /register link has no focus-visible ring; keyboard users get zero confirmation of position on the most important element.
Fix: add focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 to both CTA links.
Suggested command: /impeccable audit

[P1] Hero CTA and nav-label text fail contrast at 3.1:1 (detector-confirmed)
Why it matters: white text on #FF5A3C measures 3.1:1 vs 4.5:1 AA minimum, on both CTAs and the nav label.
Fix: darken text or background, or add sufficient outline/shadow to clear 4.5:1.
Suggested command: /impeccable audit

[P1] The boarding-pass "sample" is real, slightly broken dashboard data
Why it matters: buildBoardingPassData pulls grammatically-broken English ("Tobe continue...") into a public sample, plus detector-confirmed kicker-above-heading and undersized 9-10px labels.
Fix: label it "Vi du minh hoa" explicitly, or author dedicated demo content/sizes.
Suggested command: /impeccable clarify

[P2] Missing accessible names on hero's decorative visuals
Why it matters: VietnamSilhouette SVG and LandscapePassCard carry no aria-hidden/aria-label - screen readers get silence or unlabeled fragments on the two biggest visual moments.
Fix: aria-hidden="true" on the silhouette; summarizing aria-label on the boarding-pass card.
Suggested command: /impeccable audit

## Persona Red Flags

Jordan (first-timer): Sees nav tabs and avatar bubbles before the headline - thinks they're already logged in. Working "Them chuyen di" button misleads someone who hasn't signed up.

Riley (stress tester): Clicks nav tabs immediately (styled like logged-in state), lands on pages with no "sign up to unlock" messaging. Notices "0/19" stat and "Tobe continue..." typo as signs of an unfinished page.

Casey (distracted mobile): Persistent bottom tab bar + orange floating "+" sit on screen through the entire scroll beside the climactic final CTA - may tap the FAB instead of "Tao nhat ky mien phi."

## Minor Observations

1. "Mot cap doi da luu dau 18/63..." - ambiguous social-proof framing (real couple vs average vs hypothetical).
2. CTA copy differs between hero and footer for the same destination.
3. No footer at all - no privacy/terms/contact links.
4. Region-progress widget and perspective-stats row both show "x/y progress" back to back - repetitive.
5. Backend was unreachable during this review (Neon connection refused) - unrelated to design, but places-dependent sections degrade silently.

## Questions to Consider

1. What would this page look like with its own header/footer, zero shared app chrome?
2. What if the boarding-pass sample were interactive - personalized before signup?
3. What if "0/19" were reframed as an invitation instead of an admission of incompleteness?
