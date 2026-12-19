# Submission

**Name:Prashant Vinod Kolhe** 
**College:Walchand College of Engineering, Sangli**  
**Email: kolheprashant456@gmail.com**

---

## 1. Status

- **What works:**
  - `MinStack` implemented from scratch using plain `long[]` arrays (no `java.util` collections), with O(1) `pop`, `peek`, `min`, `size`, `isEmpty`, and amortised O(1) `push`.
  - All six `/api/stack` endpoints (`GET /api/stack`, `POST /api/stack/push`, `POST /api/stack/pop`, `GET /api/stack/peek`, `GET /api/stack/min`, `DELETE /api/stack`) matching the 64-bit string JSON contract, strict validation (`400 INVALID_VALUE`), empty-stack handling (`409 STACK_EMPTY`), and thread-safe state snapshots.
  - React + Tailwind CSS v4 UI with Enter-to-push, client-side `BigInt` validation, Pop (displaying the last popped value), Peek, Clear, Refresh, top-at-top vertical stack rendering, `TOP` and `MIN` highlights, error/status banners, and serialized request handling.
  - All 11 backend tests (`MinStackTest`, `StackResourceTest`) and the frontend production build (`npm run build`) pass.
- **What wasn't run live:**
  - Live `quarkus:dev` on port `8080` was blocked on this machine because Oracle `TNSLSNR` (PID 5648) already listens on `8080`, and Chrome remote debugging was not active for automated browser testing. End-to-end REST behavior was verified via `@QuarkusTest` (port `8081`).
- **With more time:**
  - Add frontend component/E2E tests (Vitest / Playwright) and a configurable `--port` check in dev setup, plus optional push/pop animations in the UI.

---

## 2. Problems found in the starter code

| # | What was wrong | How I found it | How I fixed it |
|---|----------------|----------------|----------------|
| 1 | `application.properties` set `%dev.quarkus.http.port=8090`, conflicting with `vite.config.js` (`/api` proxy to `8080`) and the README (`8080`). | Read `application.properties`, `vite.config.js`, and `README.md`. | Updated `%dev.quarkus.http.port` to `8080`. |
| 2 | `StackState.java` used `long[] items`, `Long top`, and `Long min`, serializing values as JSON numbers instead of strings. | Compared `StackState.java` with the README JSON contract. | Switched to `String[] items`, `String top`, and `String min` formatted with `Long.toString` inside `synchronized (stack)`. |
| 3 | `PushRequest.java` used `public int value;`, truncating to 32-bit ints and allowing JSON number coercion. | Read `PushRequest.java`. | Updated `PushRequest.value` to `String` and parsed raw payloads via Jackson `JsonNode` in `StackResource` to require a JSON string (`isTextual()`). |
| 4 | `GlobalExceptionMapper.java` mapped all `Exception`s to `500 INTERNAL_ERROR`, hiding `400`/`404`/`405` responses. | Read `GlobalExceptionMapper.java`. | Mapped `JsonProcessingException` and 400 `WebApplicationException`s to `400 INVALID_VALUE` and preserved other JAX-RS status codes. |
| 5 | `ui/src/api.js` used `Number(input)` (losing precision past 2^53 - 1 and sending a number), lacked `pop`/`peek`/`min`/`clear`, and assumed valid JSON on all responses. | Read `ui/src/api.js`. | Sent `{ value: String(value) }`, safely parsed response text, and implemented `pop`, `peek`, `getMin`, and `clear`. |
| 6 | `ui/src/App.jsx` rendered bottom-first order with `TOP` on index `0`, and lacked Pop/Clear/Min/Size, validation, errors, and concurrency control. | Read `ui/src/App.jsx` against `StackState` ordering (bottom first, top last). | Reversed display order for top-at-top, marked `items.length - 1` as `TOP`, highlighted `MIN`, added validation/alerts, and serialized mutations via a promise queue. |

---

## 3. Design decisions

- **O(1) minimum tracking:** Used a parallel `long[] mins` array where `mins[i]` stores the running minimum of `values[0..i]`. Unlike the `2 * val - min` encoding trick, a parallel array cannot overflow near `Long.MIN_VALUE` or `Long.MAX_VALUE` and handles duplicate minimums directly.
- **Array growth & shrinking:** Starts at capacity `16`, doubles capacity via `System.arraycopy` (capped at `Integer.MAX_VALUE - 8`) when full, and halves capacity when `size <= capacity / 4` (above capacity `16`) to keep `push` and `pop` amortised O(1) with no `java.util` collections.
- **Concurrency:** Made `MinStack` methods `synchronized` and synchronized on `stack` across compound operations (`push` + `StackState.of`, `pop` + `StackState.of`, `clear` + `StackState.of`) so concurrent HTTP requests never see torn snapshots or TOCTOU errors. On the frontend, actions run through a sequential promise queue and re-sync via `GET /api/stack` on failure.
- **Value validation:** Backend checks that the JSON body is an object with a textual `"value"` field, then runs a character-level `parseCanonicalLong` check rejecting `"-0"`, leading zeros, `+`, spaces, trailing newlines, decimals, exponents, and values outside `[-2^63, 2^63 - 1]`. The UI mirrors this with `BigInt` validation before sending requests.

---

## 4. AI usage

- **Tools used:** Antigravity AI coding assistant.
- **Where AI helped:** Auditing all starter files against the README contract, implementing `MinStack`, `StackResource`, `api.js`, and `App.jsx`, and writing unit/integration tests for 64-bit boundaries, invalid payloads, and concurrent requests.
- **Where the AI was wrong or incomplete, and how I noticed:**
  1. In the first edit to `MinStack.ensureCapacity`, the generated code left a redundant `newCapacity` calculation before overwriting it with `doubled`; spotted while reviewing the diff and removed it.
  2. When testing `quarkus:dev` in Windows PowerShell, the unquoted `-Dquarkus.console.enabled=false` flag failed Maven argument parsing (`Unknown lifecycle phase ".console.enabled=false"`), requiring PowerShell quoting.
  3. Automated live browser verification could not run because port `8080` was held by Oracle `TNSLSNR` on this machine and Chrome remote debugging was disabled, so live visual testing still needs to be run manually after freeing port `8080`.
