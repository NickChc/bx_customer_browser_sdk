# BX Customer Browser SDK

Collect device signals on demand for a single action in a web application. The ES module has no runtime dependencies. Importing it does not collect signals or make a request.

## Use the collector

Install `npm install --save-exact biznetx-customer-browser@0.1.0` after publication. For a local checkout, run `npm pack` and install the resulting tarball with `npm install ./biznetx-customer-browser-0.1.0.tgz`. This version requires a receiver and first-party relay that accept submission version 2. When upgrading from 0.1.0-preview.1, update the receiver and relay first.

```js
import { identify } from 'biznetx-customer-browser';

// Your backend issues a challenge for the current registration.
const result = await identify({ challengeId, endpoint: '/observe' });
if (result.status === 'observed') {
  // Pass result.eventId with the registration so your backend can look it up.
}
```

Call `identify` in the browser with a same-origin HTTPS collection path. Each call submits the challenge ID and the available browser language, time zone, bucketed screen dimensions and WebDriver flag. Blocked signals are sent as null. Supply an optional `AbortSignal` to cancel. A cancelled call returns `cancelled`; a timeout or failed observation returns `unavailable`. Your application decides how to proceed in either case. Keep the device API key on your backend.

See the [application integration guide](https://bx-customer.imonline.tv/docs/application-integration) for challenge creation, first-party cookie handling, observation submission and customer binding.

## Maintain the downloadable module

Version 2 also sends a coarse browser family, platform family and CPU count capped at 32 when all three are available. The user-agent string stays on the client. A missing characteristic sends a null profile. Mirror the packaged `collector.js` at `public/device/v2/collector.js` for the standalone download. Keep the existing v1 download for older relays.
