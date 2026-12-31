# elpriser

The bot powering https://t.me/elpriser_vest and https://t.me/elpriser_oest

## Development

Run `npm ci` to install dependencies and `npm test` to run the regression tests.
The tests mock the electricity-price service and require no network access or
Telegram credentials. To open the browser chart preview, run `npm run preview`.

## Docker image

The image is published to `ghcr.io/jkruse/elpriser` on every push to `main` and
every version tag. Tagging `v1.2.3` publishes `1.2.3`, `1.2`, `1` and `latest`.
A push to `main` rebuilds the tags of the newest release, so their contents can
change after the release.
