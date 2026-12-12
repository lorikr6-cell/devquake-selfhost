# DevQuake self-hosted

[DevQuake](https://devquake.com/?utm_source=selfhost&utm_medium=readme&utm_campaign=repo) apps
packaged to run on your own server, with their own MySQL database, set up from a single
`docker-compose.yml`. One app per instance, or a bundle (Household) with each app on its own
name. No dependency on DevQuake's servers.

> **Prefer not to run a server?** Every app is free on
> [devquake.com](https://devquake.com/?utm_source=selfhost&utm_medium=readme&utm_campaign=repo),
> hosted for you.

## Apps

| App                                      | For                                                                                                                   | Deploy                                    |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| [Pulse](apps/pulse/README.md)            | A self-hosted realtime events API (a Pusher-style service)                                                            | [README](apps/pulse/README.md#deploy)     |
| [Darts club](apps/darts/README.md)       | Clubs and pubs: profiles, practice, live games and tournaments                                                        | [README](apps/darts/README.md#deploy)     |
| [Household](apps/household/README.md)    | Shared expenses, utility bills, recipes, meal plans and shopping lists, working together                              | [README](apps/household/README.md#deploy) |
| [Store](apps/store/README.md)            | A small online shop: products, sales, card, PayPal, bank transfer or cash on delivery, shipping                       | [README](apps/store/README.md#deploy)     |
| [Social canteen](apps/canteen/README.md) | Organisations feeding elderly people: profiles, menus, kitchen sheet, delivery routes with drivers' map, medical file | [README](apps/canteen/README.md#deploy)   |
| [Venue](apps/venue/README.md)            | Cafés, bistros, fast food and bars: the menu with VAT and allergens, staff PINs on a shared tablet, a public menu     | [README](apps/venue/README.md#deploy)     |

Each app's README has the **Deploy on Hostinger** button, the first run and every setting.

## How an instance works

- **Single tenant:** one admin (created on the first run in the browser) and the members they
  invite with one-time links.
- **Configured with environment variables only:** the database, the address, email (SMTP) and the
  app's settings; each app's `.env.example` explains them, and `docker-compose.yml` has a working
  default for every one.
- **Starts by itself:** it waits for the database, creates and updates its tables, and makes the
  secrets it needs in the `/data` volume.
- **Three containers:** the app, MySQL 8 and Caddy, which serves HTTPS once `DOMAIN` is set.

## This repository

```
shell/                     the host: runs one DevQuake app with its own sign-in and database
vendor/                    DevQuake's shared packages and the apps' code (scripts/sync.mjs)
apps/<app>/app.json        what an app is: its plugin, variables and description
apps/<app>/…               docker-compose.yml, .env.example, README.md (scripts/generate-apps.mjs)
scripts/                   sync, select-app, generate-apps, setup
Dockerfile                 one image per app: --build-arg APP=<app>
```

The apps are developed in DevQuake; `vendor/` holds released copies, never edited here.

### Development

```sh
pnpm install
node scripts/select-app.mjs pulse      # the app the shell runs
cp apps/pulse/.env.example shell/.env  # then set DB_* to a local MySQL
pnpm dev                               # http://localhost:3000
```

Updating from DevQuake (a checkout next to this one):

```sh
node scripts/sync.mjs                  # copies the released packages and apps into vendor/
node scripts/generate-apps.mjs         # rewrites each app's compose file, env example, README
pnpm install && pnpm typecheck
```

Building and running an image locally:

```sh
APP=pulse docker compose -f apps/pulse/docker-compose.yml -f docker-compose.build.yml up --build
```

GitHub Actions ([images.yml](.github/workflows/images.yml)) builds every app, starts its Compose
stack, checks the first run and publishes the images to GHCR.

`selfhost.json` holds the repository, the image registry and the Hostinger referral code used by
the Deploy buttons.

## Several apps on one server

Each app's `docker-compose.yml` starts its own Caddy on ports 80 and 443, so a second app on the same
server fails with `address already in use`. For several apps on one server, deploy the shared
proxy once ([proxy/docker-compose.yml](proxy/docker-compose.yml), with `SITES` set to
`name=app` pairs such as `pulse.example.com=pulse`) and run each app from its
`docker-compose.shared.yml` (no Caddy, no ports). The Household bundle has one too: list the home and
each of its apps' names in `SITES`, all pointing at `household` (its README shows the line).

## The DevQuake footer

Every app shows a small footer at the bottom of each page: "Self-hosted <app> · Powered by" and
the DevQuake logo, linking to devquake.com (`shell/src/components/powered-by.tsx`, in every
language of the app). We would appreciate it if you kept it: it is how other people find
DevQuake, and it keeps these apps free. You are free to remove it, though: set
`SHOW_POWERED_BY=false` in your `.env`, or change the code.

## Licence

[MIT](LICENSE). The licence allows removing the footer: it only requires that the copyright and
licence notice stay with copies of the code (the `LICENSE` file), not a credit in the running app.
