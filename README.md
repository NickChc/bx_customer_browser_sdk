# BX Customer Browser SDK

Collect device signals on demand for a single action in a web application. The ES module has no runtime dependencies. Importing it does not collect signals or make a request.

## Use the collector

Install the SDK from the release tarball with `npm install ./biznetx-customer-browser-0.1.0-preview.1.tgz`. To create the tarball from this checkout, run `npm pack`.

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

`collector.js` is the source for both the package and the standalone v1 module. When updating the website download, copy `collector.js` directly from the tested SDK tarball into the frontend's `public/device/v1/collector.js` and run the frontend device collector browser tests. This preserves the first-party download for applications that do not use npm.
