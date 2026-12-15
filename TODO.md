# Web App Code Review TODO

Tracked items from the code review of `static/web/svg/` plus existing inline TODOs.

## 1. Bugs & Correctness Fixes

- [x] **Guard `style` attribute helpers against `null` and trailing `;` growth** — `static/web/svg/core/PanelCommon.js` (L1019–L1087): `setStyleSubAttribute`, `getStyleSubAttribute`, and `removeStyleSubAttribute` call `elem.getAttribute("style").split(";")` without a null check and append extra `;` characters on every call.
- [x] **Fix signal-head memory handler matching all memory variables** — `static/web/svg/core/PanelCommon.js` (L637–L660): `ServerComms.js` (L312–L313) strips `"IM"`, so `name.indexOf("IMSIGNALHEAD") != 0` is always `true`; unhandled memory variables fall through and call `value.replace(...)`, and L653 repeatedly appends `" flashing"` to `class`.
- [x] **Honor `useUserName` in `getAsGetJSONString`** — `static/web/svg/core/ServerComms.js` (L486–L496): `getAsSetJSONString` checks `serverObj.useUserName` (L477), but `getAsGetJSONString` always emits `"name"`, ignoring `UserNameServerObject` set in `PanelCommon.js` (L890).
- [x] **Guard `serverObj` against `null` on unknown sensor state** — `static/web/svg/core/ServerComms.js` (L298–L306): if a sensor arrives with a state other than `0`/`2`/`4`, `serverObj` stays `null` and `serverObj.userName = ...` throws.
- [x] **Fix always-true change check in `setTrainIDText`** — `static/web/svg/core/DispatchCommon.js` (L690–L694): `getSVGText(...) != setSVGText(...)` compares a string to `undefined` (`setSVGText` returns nothing), sending a server update even when unchanged.
- [x] **Fix undefined `currentState` in `userClickChangeToNextState`** — `static/web/svg/core/DispatchCommon.js` (L394): references `currentState` instead of `localAuth.state` (`ReferenceError`).
- [x] **Normalize `'t'` vs `'T'` in `getDCCAddrRoute`** — `static/web/svg/core/PanelCommon.js` (L1478): returns lowercase `'t'` instead of `'T'` in the non-dot branch (unlike L1457).
- [x] **Fix `getPanelSpecificState` return type and implicit global `path` in `BayshoreEngine.js`** — `static/web/svg/userPanels/BayshoreEngine.js`: return a `ServerObject` instead of `'R'` at L139–L140, and declare `var path` at L415, L430, and L445.
- [x] **Check for `null` before calling `.match()` in `promptForAddress`** — `static/web/svg/core/SensorTester.js` (L65–L75): `newAddr.match(...)` runs before checking `newAddr == null` when the user cancels the prompt.

## 2. Code De-duplication

- [x] **Deduplicate `NPF.js` and `NowheresYard.js`** — `static/web/svg/userPanels/NPF.js` (L1–L169) is a verbatim copy (aside from whitespace) of `static/web/svg/userPanels/NowheresYard.js` (L1–L169); load `NPF.js` or share a common module.
- [x] **Extract `sendServerRequests(requests, honorMainlineLock)` helper** — remove the 7x `stateChangeRequests` save/clear/execute/restore boilerplate in `static/web/svg/core/PanelCommon.js` (L74–L85), `static/web/svg/core/DispatchCommon.js` (L668–L677, L696–L705), and `static/web/svg/userPanels/BayshoreEngine.js` (L66–L74, L273–L283, L354–L364, L381–L389).
- [x] **Unify dispatch state-machine transitions and train-ID prompting** — `static/web/svg/core/DispatchCommon.js`: replace the repeated 6-way `AUTHORIZED_* -> OCCUPIED_*` / `OCCUPIED_* -> UNAUTHORIZED` branches across `setDispatchSensorState` (L161–L213), `dispatchTurnoutSegmentClicked` (L244–L267), and `userClickChangeToNextState` (L349–L378) with a transition lookup map, and extract `ensureNextTrainID()` for the duplicated prompt blocks (L285–L297, L381–L390).
- [x] **Deduplicate `BlockSensor` registration by `id` vs `class`** *(existing TODO)* — `static/web/svg/core/PanelCommon.js` (L503–L526, TODO at L516): extract a `registerBlockSensor(name, source)` helper and drop the 2 unused arguments passed to `new BlockSensor(...)`.
- [x] **Deduplicate stroke styling in `FieldPanelCommon.js`** — `static/web/svg/core/FieldPanelCommon.js` (L22–L60): compute the stroke color once and use `element.classList.contains("sensor")`.
- [x] **Deduplicate shared helpers across panel and utility scripts**:
  - `static/web/svg/userPanels/DispatchNorth.js` & `static/web/svg/userPanels/DispatchSouth.js`: extract shared crossover-flag initialization helper.
  - `static/web/svg/core/TurnoutTester.js` (L115–L136) & `static/web/svg/core/TurnoutToggler.js` (L88–L112): share `promptAndSetField` and `validateAddrRange`.
  - `static/web/svg/userPanels/index.js` (L10–L24) & `static/web/svg/core/PanelCommon.js` (L425–L434): intentionally left standalone because `index.svg` / `indexAlt.svg` load `index.js` without `PanelCommon.js`.

## 3. Performance Improvements

- [x] **Replace `O(n)` array scans with `Map` / object indexes**:
  - `static/web/svg/core/PanelCommon.js`: index `turnoutsOnPanel` by `elemID` and `dccAddr` (used at L151–L161, L282–L306, L915–L926).
  - `static/web/svg/core/DispatchCommon.js`: key `dispatchSegmentStates` by `name` (used in `getDispatchLocalAuthorization`, `setDispatchLocalAuthorization`, `updateServerAuthorizationState`, and `anyTurnoutInstanceAuthorizedOrOccupied`).
- [x] **Use native `elem.style` and cache DOM references**:
  - `static/web/svg/core/PanelCommon.js` (L1019–L1087): replace string-splitting style helpers with `elem.style.setProperty` / `getPropertyValue` / `removeProperty`.
  - `static/web/svg/core/PanelCommon.js` (`PanelTurnout`): cache `normalElem` and `divergingElem` instead of calling `getElementById` on every `getSVGState()` / `setSVGState()`.
  - `static/web/svg/core/PanelCommon.js` (`isOnMainlineLayer`, L1388–L1399): cache `mainlineTrackLayer` once and use `mainlineTrackLayer.contains(obj)` instead of calling `getElementById` at every recursion step.
- [x] **Stop redundant work on every WebSocket message**:
  - `static/web/svg/core/PanelCommon.js` (L719): only call `updateMainlineStatus()` when `mainlineLocked` actually changes instead of on every incoming message.
  - `static/web/svg/core/PanelCommon.js` (L721, L1098–L1104): store the `setPanelStatus` `setTimeout` ID and `clearTimeout` before scheduling a new revert timer.
- [x] **Move flashing & lock-group animations from JS timers to CSS `@keyframes`**:
  - `static/web/svg/core/PanelCommon.js` (`handleFlashingSignals`, L562–L573): replace the 1s polling loop over `getElementsByClassName("flashing")` with a CSS animation.
  - `static/web/svg/core/PanelCommon.js` (`updateMainlineLockGroup`, L1324–L1347): replace string-evaluated `setInterval("updateMainlineLockGroup()", 75)` with a CSS opacity animation.
- [x] **Gate verbose `console.log` calls behind `DEBUG`**:
  - `static/web/svg/core/ServerComms.js` & `static/web/svg/core/FieldPanelCommon.js`: gate per-message `console.log` calls behind a `DEBUG` flag.
- [ ] **Evaluate shared WebSocket for `panelMatrix.html`**:
  - `static/web/svg/userPanels/panelMatrix.html`: 24 embedded SVGs open 24 independent WebSockets to JMRI; consider sharing a single connection via `BroadcastChannel` or `SharedWorker`.

## 4. Cleanup & Modernization

- [x] **Remove legacy Node.js / Socket.IO code**:
  - `static/web/svg/core/ServerComms.js`: remove `nodeSocket`, `NODE_SOCKET_PORT`, `nodeJMRISocketReady`, and `initNodeSocketInstance` (including the leftover `debugger;` at L178).
  - `static/web/svg/core/PanelCommon.js` (L747): remove `nodeJMRISocketReady` check in `updatePanelBackground`.
  - `static/web/svg/userPanels/Silicon.svg` (L33): remove dead `<script xlink:href="/socket.io/socket.io.js">`.
- [x] **Delete dead / no-op code**:
  - `static/web/svg/core/ServerComms.js` (L255–L276): unused 404 message parser that builds and discards `jsonObj`.
  - `static/web/svg/core/DispatchCommon.js` (L69–L87): two no-op loops in `dispatchInit`.
  - `static/web/svg/core/PanelCommon.js` (L1004–L1006): obsolete Safari 6 workaround in `setSVGText`.
  - `static/web/svg/core/PanelCommon.js`: unused `SIGNALHEADS`, `handleSocketTime`, `getPanelMetadataTitle`, and `getPanelDocumentTitle`.
  - `static/web/svg/userPanels/BayshoreEngine.js` (L171): unused `angleRad`.
- [x] **Use `JSON.stringify` for outbound JMRI messages** — `static/web/svg/core/ServerComms.js` (L461–L496): replace string concatenation in `getAsSetJSONString` and `getAsGetJSONString` with `JSON.stringify`.
- [x] **Modernize JS idioms, SVG script paths, and `PanelSetup.html`**:
  - Replace `for (var i in array)` loops with `for...of` or indexed loops.
  - `static/web/svg/core/PanelCommon.js` (L974–L1000, L1192): replace `elem == "[object SVGTextElement]"` string checks with `instanceof` / `textContent`.
  - Standardize SVG `<script xlink:href="...">` paths across `static/web/svg/userPanels/*.svg` (e.g., `Cavanaugh.svg` L28 mixes `/web/svg/core/FieldPanelCommon.js` with `../core/ServerComms.js`).
  - `static/web/svg/core/PanelSetup.html` (L17–L23): replace `document.write` with DOM builders.
- [ ] **Remove LocoNet sensor hacky mapping once all LocoNet sensors are gone** *(existing TODO)* — `static/web/svg/core/DispatchCommon.js` (L130).

## 5. Pass 2 Optimizations & Cleanup

- [x] **Fix & deduplicate `getPanelObjectsToUpdate()`** — `static/web/svg/core/PanelCommon.js`: replace `parallelGetHash = []` with `seenRequests = {}` across all request types, and restrict `signalHead` subscription to `SIGNALHEAD_*` classes so `"flashing"` is never subscribed as a JMRI memory variable.
- [x] **Fix & modernize `JMRIVariableHelper.html`** — `static/web/svg/core/JMRIVariableHelper.html`: load `ServerComms.js` and `PanelCommon.js` via relative paths, remove duplicated `getDCCAddr*` / `setPanelStatus` / `cookiesDefined`, key `validServerObjs` by `type:name`, fix implicit global `dccAddr`, and replace `document.open/write/close` with DOM updates inside `#variableHelperOutput`.
- [x] **Cache field sensor elements in `FieldPanelCommon.js`** — `static/web/svg/core/FieldPanelCommon.js`: build `fieldSensorElementsByKey` once and return `true`/`false` from `setSensorState()` to eliminate 6 live DOM queries per sensor update.
- [x] **Cache dispatch block elements & single-pass `<text>` scan** — `static/web/svg/core/DispatchCommon.js`: scan `<text>` elements once in `dispatchInit()`, cache `dispatchBlockElemIDsByNum`, and reuse it in `setDispatchAuthorization()` and `getCommonDispatchStates()`.
- [x] **Precompile regexes in `getDCCAddr*` helpers** — `static/web/svg/core/PanelCommon.js`: use `REGEX_DIGIT`, `REGEX_NON_DIGIT`, and `indexOf` instead of recompiling string regexes on every call.
- [x] **Move instance methods to prototypes & drop unused getters/setters** — `static/web/svg/core/ServerComms.js` (drop unused `ServerObject` getters/setters) and `static/web/svg/core/PanelCommon.js` (move `PanelTurnout`, `BlockSensor`, and `Cookie` methods to `.prototype`).
- [x] **Data-driven style map for `setDispatchSVGLowLevel`** — `static/web/svg/core/DispatchCommon.js`: replace the 7-branch `if/else if` with `DISPATCH_STATE_STYLES`.
- [x] **Gate remaining startup/reconnect `console.log`s behind `DEBUG`** — `static/web/svg/core/PanelCommon.js` (`registerBlockSensor` and `getPanelObjectsToUpdate`).
- [ ] **Audit legacy `static/web/svg/test/` directory** — confirm whether standalone prototypes (`cavanaugh.html`, `clock.html`, `test.html`, `panel.js`, `panel.css`, `DispatchNorthNewLED.svg`) are still needed.
