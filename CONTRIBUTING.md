# Contributing to Moul Ballon

Thanks for helping. Bug reports, translations, documentation and code are all
welcome.

## Before you start

- For a bug, [open an issue](https://github.com/usmhic/moulballon/issues/new/choose)
  with the steps to reproduce it.
- For a new feature or a large change, open an issue first so we can agree on
  the approach before you spend time on it.
- For a security problem, follow [SECURITY.md](SECURITY.md) instead of opening
  an issue.

By taking part you agree to follow the [code of conduct](CODE_OF_CONDUCT.md).

## Making a change

1. Fork the repository and create a branch from `main`, named for the change,
   such as `fix/booking-timezone` or `docs/deployment`. `main` is the only
   long-lived branch; releases are version tags on it.
2. Set up the project as [development](docs/development.md) describes.
3. Make your change, with tests for new behaviour.
4. Run the checks CI runs:

   ```sh
   make format-check lint typecheck test
   ```

5. Open a pull request against `main` and fill in the template. It is merged
   once CI passes and a maintainer has reviewed it.

### Guidelines

- Keep pull requests focused on one change.
- Write commit messages in the
  [Conventional Commits](https://www.conventionalcommits.org/) style, for
  example `fix(web): keep the selected tab after uploading a photo`.
- Do not break existing API routes, settings or data. When a change has to,
  provide a migration path and describe it under "Breaking" in
  [CHANGELOG.md](CHANGELOG.md).
- API changes update `api/openapi/openapi.yaml` and the generated web types
  (`make api-types`).
- Interface text goes in all four languages (French, English, Arabic, Spanish). If you
  don't speak one of them, add your best attempt and say so in the pull request.
- Add a line to the "Unreleased" section of [CHANGELOG.md](CHANGELOG.md) for
  anything users or operators will notice.

## Using AI tools

AI coding assistants are welcome. [AGENTS.md](AGENTS.md) gives them (and you)
the commands and conventions of this project; `CLAUDE.md` and
`.github/copilot-instructions.md` point to it.

- You are responsible for everything you submit: read, run and test it as if
  you had written it yourself.
- Say in the pull request when an AI tool wrote a substantial part of it.
- Never paste secrets, real personal data or private information into prompts.

## Learning the codebase

New here? The [tutorial](docs/tutorial/README.md) runs the app, follows a
booking through every layer and walks you through a first change.

## License

Before your first pull request is merged, you accept the short [contributor agreement](CLA.md) by
ticking its box. You keep your copyright; the agreement lets the project be offered under the
[AGPL and a commercial licence](LICENSING.md).
