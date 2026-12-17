# Examples

Small, runnable projects that show how to build on Moul Ballon. All names,
e-mail addresses and device tokens they create are fictional.

| Example                       | What it shows                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| [api-client](api-client/)     | Using the REST API from a script: browse, sign up, book a pitch, trigger a notification        |
| [push-gateway](push-gateway/) | Receiving the API's push webhooks, checking their signature and handing them to a push service |

Both run against the Docker stack from the repository root. To try them together:

```sh
docker compose -f docker-compose.yml -f examples/push-gateway/compose.yaml up --build -d
node examples/api-client/client.mjs
docker compose -f docker-compose.yml -f examples/push-gateway/compose.yaml logs push-gateway
```

CI runs exactly these steps on every pull request.
