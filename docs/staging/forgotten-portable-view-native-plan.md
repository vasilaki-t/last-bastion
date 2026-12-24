# Forgotten Lands portable save UI — native verification plan (not executed by author)

Base: public #265 + core-only candidate eb740f999c8d172e89c83fe866f0385271176c9a; root reported strict typecheck and all 10 focused core tests passing. This view itself is not tested by its read-only author.

Integration in packages/debug-view/src/main.ts; intentionally narrow, apply to current root source without replacing other agents' edits:
```diff
 import {forgottenMenuPreview} from './forgottenMenuPreview';
+import {installForgottenPortableSave} from './forgottenPortableSaveView';
@@
 refreshPrimaryModes();
+installForgottenPortableSave($('forgottenBtn') as HTMLButtonElement,$('start'),F,refreshPrimaryModes);
 $('forgottenBtn').addEventListener('focus',refreshPrimaryModes);
```

Test on actual built browser with secure local origin supporting native Web Locks, independent fresh contexts and no user data. Use actual committed fixtures packages/core/test/fixtures/natural-green-complete-v1.json and natural-chaos-complete-v4-old.json. Keep album key (synthetic unrelated value) and unrelated classic data byte-exact.

1. Start menu, #flPortableOpen directly below #modePrimary. Click and verify native dialog role, title, text, controls localized, focus inside, Escape closes and restores launcher focus. All four Forgotten keys null.
2. Click #flPortableChoose or set explicit input #flPortableFile to v1 actual fixture. Wait #flPortablePreview visible, text Green/Lv/XP/slots/currencies, no export date. Verify all four keys still null. Close instead of confirming; check no writes. Reopen and choose the same file again, explicit #flPortableConfirm enabled; click. Verify exactly legacy primary+backup bytes equal canonical inspected v1 (raw v1, not migrated v2); both world keys null; menu resumes Green, game does not launch. Open/continue real game and return; no loss of active world. No profile/album changes.
3. In separate fresh context select v4 fixture: preview actual Chaos/cycle/level/five slots/XP/resources, no invented date; confirm. Verify exactly world primary+backup bytes, valid canonical v4 via core, legacy null. Menu shows resume, no automatic start. Real launch and return observed; reload preserves origin.
4. Export from actual restored v4 menu: click #flPortableExport, preview source actual, date marked as export, no fabricated save date. No storage writes. Click #flPortableDownload and await native download. Parse wrapper exact five fields, format/version/source, payload actual canonical v4. Import downloaded file in another fresh context, compare canonical bytes.
5. Occupied refusal: any one of four keys set to corrupt/empty string (separate cases). Choose otherwise valid v1/v4; preview visible but confirm disabled, warning explicitly says no overwrite/merge. Force click must not trigger write. Native storage unchanged.
6. Busy lock: fresh context, separate same-origin page holds navigator.locks.request('lb-forgotten-world-exclusive',{mode:'exclusive'}, async lock=> await signal). Confirm selected file; status busy, four keys still null. Release lock and deliberate second confirm succeeds. In another context disable lock availability via initialization script (if browser permits test shim), confirm disabled and no writes. No fallback.
7. Invalid UTF8 and oversized explicit synthetic files: preview absent, confirmation disabled, unchanged. Large selected file might still be reading when close; use slow File.arrayBuffer controlled in test fixture and explicitly close before it resolves. Reopen and choose different actual file, then finish old promise: stale result cannot update preview or commit. No write before confirm.
8. Check desktop and 320/393 mobile widths, modal fits view, controls reachable, file preview wraps (including long cycle), no overlay blocks primary game; RU/EN labels and menu state correct after success.

Core tests additionally exercise second-write quota rollback, exact-byte conflicting writer, unavailable storage, failed rollback. Do not infer native quota success from mocked tests. No network, no cloud sync, no arbitrary file access, no account data, no combined profile import.
