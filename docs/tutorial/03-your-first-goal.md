# 3. Your first goal

Time to score. Players keep asking whether a venue has drinking water, so you
will add a new venue amenity, `drinking_water`. It is a small change, but it
crosses every layer: the Go rules, the API contract, the generated web types,
the four languages and the tests. That makes it the perfect warm-up.

Set up the tools first, as [development](../development.md) describes:

```sh
make install
git checkout -b feat/drinking-water-amenity
```

## Step 1: teach the API the new value

The list of allowed amenities lives in `api/internal/domain/enums.go`:

```go
Amenities = []string{"parking", "showers", "changing_rooms", "lighting", "cafe",
    "wifi", "equipment_rental", "first_aid", "prayer_room"}
```

Add `"drinking_water"` at the end. The API checks venue updates against this
list and serves it to clients in `GET /v1/meta`.

## Step 2: update the contract

The OpenAPI file is the promise the API makes to every client. Find the
`Amenity` schema in `api/openapi/openapi.yaml` and add the value to its enum:

```yaml
Amenity:
  type: string
  enum:
    [
      parking,
      showers,
      changing_rooms,
      lighting,
      cafe,
      wifi,
      equipment_rental,
      first_aid,
      prayer_room,
      drinking_water,
    ]
```

Then regenerate the web app's types from it:

```sh
make api-types
git diff --stat web/src/lib/api/schema.d.ts
```

You should see one line changed: the `Amenity` type now includes
`"drinking_water"`.

## Step 3: the referee blows the whistle

Run the web unit tests:

```sh
make test-web
```

**You should see** one failure: `API enumerations > Amenity values have a
label`, listing `drinking_water`. That test reads the generated types and
checks that every value the interface shows has a translation. Without it, the
venue page would have shown the raw key `amenity.drinking_water`.

## Step 4: say it in four languages

Add the label next to `amenity.prayer_room` in each dictionary under
`web/src/lib/i18n/`:

| File    | Line to add                                   |
| ------- | --------------------------------------------- |
| `fr.ts` | `'amenity.drinking_water': 'Eau potable',`    |
| `en.ts` | `'amenity.drinking_water': 'Drinking water',` |
| `ar.ts` | `'amenity.drinking_water': 'مياه الشرب',`     |
| `es.ts` | `'amenity.drinking_water': 'Agua potable',`   |

French is the reference: the type checker makes sure English, Arabic and
Spanish have exactly the same keys. Run the tests again; everything should pass.

## Step 5: check it like CI does

```sh
make format-check lint typecheck test
```

With `TEST_DATABASE_URL` set (see [development](../development.md)), `make
test` also runs `TestOpenAPIContract`, which keeps the routes and the contract
in step.

Then see it for real: run `make dev-db`, `make dev-api` and `make dev-web`, sign
in as `owner@moulballon.test`, open a venue under **Complexes** and tick
**Eau potable** in its details. Open the venue's public page: the new chip is there, and in
Arabic too.

## Step 6: send the pass

Commit with a [Conventional Commit](https://www.conventionalcommits.org/)
message, add a line to `CHANGELOG.md` under "Unreleased", and open a pull
request against `main`:

```sh
git commit -am "feat: add drinking water as a venue amenity"
```

## Checkpoint

- [ ] `make test-web` failed after step 2 and passed after step 4.
- [ ] The owner can tick the new amenity, and players see it on the venue page.
- [ ] You changed six files: `enums.go`, `openapi.yaml`, `schema.d.ts` and the
      three dictionaries. Six touches, one goal: a proper team move.

<details>
<summary>Quiz: why don't you need a database migration for this change?</summary>

Amenities are stored in a `text[]` column on `venues`, without a database
constraint on the values. The API validates them against `domain.Amenities`.
Adding a value is therefore a code change only; removing one would need a
migration to clean up existing rows.

</details>

<details>
<summary>Quiz: what would happen if you skipped step 2?</summary>

The API would accept and return `drinking_water`, but the contract would still
say the enum stops at `prayer_room`. Clients generated from the contract,
including the web app's types, would not know the value, and the new test would
not see it either, so the missing labels would slip through. Updating the
contract with the code keeps every client honest.

</details>

This was a practice goal: unless the maintainers ask for it, keep it on your
branch. Next: [4. After the final whistle](04-after-the-final-whistle.md).
