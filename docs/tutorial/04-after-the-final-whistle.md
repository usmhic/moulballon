# 4. After the final whistle

Well played. You have run the app, followed a booking through every layer and
shipped a change with its tests. Here is where to go next.

## The docs map

| When you want to…                              | Read                                                         |
| ---------------------------------------------- | ------------------------------------------------------------ |
| Understand the parts and why they are built so | [Architecture](../architecture.md)                           |
| Run it for many players, and pick hosting      | [Scaling and hosting](../scaling.md)                         |
| Change a setting                               | [Configuration](../configuration.md)                         |
| Put it on a server                             | [Deployment](../deployment.md)                               |
| Use the admin panel                            | [Running the platform](../administration.md)                 |
| Run tests, browser tests, regenerate types     | [Development](../development.md)                             |
| Call the API from another app                  | [API](../api.md) and `GET /openapi.yaml`                     |
| Work on card payments or push notifications    | [Payments](../payments.md), [push](../push-notifications.md) |
| Use an AI coding assistant on this repository  | [AGENTS.md](../../AGENTS.md)                                 |

## Good first contributions

Pick something small that you can finish and test:

- **Translations:** read the Arabic or English interface and fix anything that
  sounds stiff. Each string is in `web/src/lib/i18n/`.
- **An empty or error state** that could be friendlier, on any page.
- **A domain rule test:** `api/internal/domain/` is pure Go and quick to test;
  look for a branch in `schedule.go` without a case in `domain_test.go`.
- **A new example** in `examples/`, such as a script that lists a venue's free
  slots for the week.
- **Docs:** anything in this tutorial that confused you is worth a pull request.

Before you start something bigger, open an issue to agree on the approach, as
[CONTRIBUTING](../../CONTRIBUTING.md) explains.

## Final quiz

<details>
<summary>1. Which command runs every check that CI runs, except the browser tests?</summary>

`make format-check lint typecheck test build`. The browser tests need the
Docker stack: see [development](../development.md#browser-tests).

</details>

<details>
<summary>2. You need a new setting for the API. Which three places change?</summary>

`api/internal/config/config.go` (read it, with a safe default),
`docs/configuration.md`, and `docker-compose.yml` so Compose passes it through.
The `.env.example` files stay minimal: a setting goes there only when most
people must set it. AGENTS.md lists this too.

</details>

<details>
<summary>3. Your venue has gone viral and one API container is not enough. What must change before you start a second one?</summary>

Photos must move from the local disk to S3-compatible storage
(`STORAGE_DRIVER=s3`), because each container has its own disk. Everything else
already works with several copies. See [scaling](../scaling.md).

</details>

That's full time. See you in the pull requests!
