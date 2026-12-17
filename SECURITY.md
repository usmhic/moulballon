# Security policy

## Supported versions

Moul Ballon is young, so only the latest release receives security fixes.
Please upgrade before reporting an issue in an older version.

| Version        | Supported |
| -------------- | --------- |
| Latest release | Yes       |
| Older releases | No        |

## Reporting a vulnerability

Please do not open a public issue. Report it privately through
[GitHub's private vulnerability reporting](https://github.com/usmhic/moulballon/security/advisories/new),
with the steps to reproduce it and what an attacker could do with it.

You should get an answer within a week. Once the issue is confirmed, we fix it,
publish a release and credit you in the advisory unless you prefer otherwise.

## Things to know when you deploy

- Never commit secrets. Settings come from the environment; the example files
  only hold placeholder values for local use.
- Set `APP_ENV=production` and strong values for `JWT_SECRET` and the database
  password. See [deployment](docs/deployment.md#before-going-live).
- Only enable `TRUST_PROXY` when the API is reached through a proxy that sets
  `X-Forwarded-For` itself, as
  [deployment](docs/deployment.md#behind-a-reverse-proxy) explains.
- Set `PUSH_WEBHOOK_SECRET` when you use the push webhook, and check the
  signature in your gateway.
