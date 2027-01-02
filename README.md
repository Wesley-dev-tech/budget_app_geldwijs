# Geldwijs

It's a budget app for the iPhone and the desktop, made as an installable web app (PWA). You add your income and expenses, and the app works out the rest: what's left this month, where the money went and how the year is going. The interface is in Dutch.

- `budget_app_geldwijs_api`: the REST API, built with Node.js and Express 5.
- `budget_app_geldwijs_app`: the Angular 22 app, which uses the REST API.

![The home screen of Geldwijs on a desktop and on an iPhone, next to each other](docs/geldwijs.webp)

## Status

The app is being built screen by screen. The four tabs are finished: **Home**, **Maand** (month), **Jaar** (year) and **Instellingen** (settings). So are the screens to add and change income and expenses, saving a month or a year as a PDF, the fixed amounts, your PIN code, your profile, your password, the two color themes, deleting your account, managing the users and all the login screens. On a desktop, the tabs, the forms and the pop-ups have their own layout. Coming next: the same for the login screens. Geldwijs is not online yet.

## What it does

- **Home:** what's left this month, the expenses of this week, what you saved this year, where the money goes and the latest entries. The G of the logo is also the gauge: the hand points at how much of your income is spent.
- **Month:** income, expenses and what's left, a calendar with week numbers, and the expenses per week or per category.
- **Year:** a tile for every month with what was left, or the expenses of the whole year per category.
- **Add and change:** an amount, a category, a day in the calendar and a description. An entry can come back every week or every month, and the calendar shows right away on which days. Change or delete a recurring entry once, from now on or everywhere.
- **Fixed amounts:** everything that comes back every week or every month in one list, with the total of this month. A weekly amount shows how often it counts, like 4 x 42,00. Tap an amount to change or stop it.
- **Login screens:** make an account with a code from the superadmin, log in, and open the app with a PIN code or Face ID.
- **Forgot something?** Without your PIN code, log in with your password and choose a new PIN code. Without your password too, your personal recovery code lets you choose a new one. You get that code when you make your account. Your data always stays.
- **Another phone?** Log in and everything is there again: amounts, categories, photo and theme. Only the PIN code and Face ID belong to one device.
- **Roles:** a superadmin invites people, chooses their role, changes it later and deletes users, but never sees their amounts. An invitation is a code of 8 digits that works for 7 days, and the share button sends it with any app on the phone. Did someone lose both the password and the recovery code? Then the superadmin makes a new one that works for 1 hour.
- **Settings:** open the app with a PIN code or Face ID, and log out.
- **Your PIN code:** choose a new one in three steps. You can also let the app lock itself when you are away for a minute.
- **Your profile:** your photo, name and e-mail address. A new address needs your password.
- **Your password:** while you type, you see what is still missing and whether the password is weak, good or strong. A new password comes with a new recovery code.
- **Delete your account:** the app shows what disappears, asks for your password or your PIN code, and then asks once more if you are sure. Everything is then removed, on your device and in the database.
- **Two color themes:** pink or olive, both in light and dark. You see the theme right away, and it is saved with your account.
- **Your own categories:** a name and one of 60 icons. Change or delete them later: entries that already use a deleted category keep its name.
- **Save as PDF:** a month or a whole year as a document with the same tiles as the app: the totals, the expenses per category and every entry by date. The layout is always the same: a quiet month fits on one page, and in a busy one the list of entries continues on the next. It uses the colors of your theme, and the pop-up shows it before you save it.
- **Details everywhere:** tap an amount, a day, a week or a category and a pop-up shows every entry behind it.
- **Offline first:** every change is saved on your device and then sent to the database, as soon as there is a connection.

Amounts are stored in whole cents, so nothing ever gets lost in rounding. Old accounting habits die hard.

## Screenshots

- [Mobile version](#mobile-version): the screens, the pop-ups, the users and the login screens on an iPhone
- [Desktop version](#desktop-version): the screens, the forms, the pop-ups and the users on a laptop or a large screen
- [PDF](#pdf): the same document on both

### Mobile version

The app is made for the iPhone first. The tabs are at the bottom, within reach of your thumb, and you swipe through the categories, the icons and the latest entries.

#### The screens

![Six screens on an iPhone: the home screen, the month with its calendar, the year per month, the year per category, the settings and adding an expense](docs/iphone/screens.webp)

#### The pop-ups

![Four pop-ups on an iPhone: the entries of a day, saving a PDF, your profile with the themes, and changing your password](docs/iphone/pop-ups.webp)

#### The users

Only a superadmin sees these.

![Four pop-ups on an iPhone: the list of users, the role of a user, the code of an invitation, and deleting a user with the PIN code](docs/iphone/users.webp)

#### The login screens

![Four login screens on an iPhone: welcome, making an account, the recovery code, and choosing a PIN code](docs/iphone/login.webp)

### Desktop version

On a laptop or a large screen, the app uses the full width, and everything you swipe on the iPhone has arrows or a scrollbar for the mouse.

#### The screens

Month shows the calendar, the weeks, the categories and all entries side by side. Year shows the months next to the categories, and Settings groups everything in three panels.

![The four tabs on a desktop: Home, Month, Year and Settings](docs/desktop/screens.webp)

#### The forms

A form opens in a window on top of the page you came from, with everything in one view.

![Two forms on a desktop: adding an expense, and adding your own category with an icon](docs/desktop/forms.webp)

#### The pop-ups

Every pop-up has the same size as the forms. Next to a list you also see its total, a chart and the largest categories or the figures behind it. Your photo, name, e-mail address and theme are together in one window.

![Four pop-ups on a desktop: the expenses of a week, saving a PDF, your profile with the themes, and changing your password](docs/desktop/pop-ups.webp)

#### The users

![Four pop-ups on a desktop: the list of users, the role of a user with what each role can do, the code of an invitation, and deleting a user](docs/desktop/users.webp)

### PDF

![Two pages of the PDF: the first page of a month and the first page of a year](docs/pdf.webp)

## Built with

| Part | Technology |
| --- | --- |
| API | Node.js 22, Express 5 (REST, JSON) |
| Database | PostgreSQL on Supabase, in 3NF with foreign keys |
| Accounts | Supabase Auth, a JWT in an HttpOnly cookie |
| API documentation | [Swagger UI](#api-documentation) (`public/docs.html` with `openapi.yaml`) and `requests.http` with examples |
| App | Angular 22: standalone components, signals, Signal Forms and routes with guards |
| Look | Bootstrap 5.3, Font Awesome Free (`fa-icon`), Quicksand and Figtree, palettes from Coolors: [pink](https://coolors.co/4a1230-b5305f-e38fae-f7d9e3-fdf3f6-ffffff) and [olive](https://coolors.co/606c38-283618-fefae0-dda15e-bc6c25) |
| PDF | drawn by the app itself, without a library and also offline |
| PWA | the Angular service worker and a web app manifest |

Fonts and icons are part of the app, so it doesn't load anything from a CDN.

## How the app works

All state is in signals. Every page and every window of the settings has its own route, and guards decide who can open it:

| Route | What it shows | Guard |
| --- | --- | --- |
| `/welkom`, `/registreren`, `/login`, `/openen` | the login screens | `guestGuard`: only while the app is locked |
| `/registreren/code`, `/beveiligen`, `/herstelcode` | the next step of a login screen | `stepGuard`: only after the step before it |
| `/home`, `/maand`, `/jaar`, `/instellingen` | the four tabs | `authGuard`: only when the app is open |
| `/maand/inkomsten`, `/maand/uitgaven` | adding an entry, or changing one with `/:id/:date` | `authGuard` |
| `/instellingen/gegevens`, `/wachtwoord`, `/pincode` and more | a window on top of the settings | `authGuard` |
| `/instellingen/gebruikers` | the users | `roleGuard`: only for a superadmin |

After unlocking, the app continues on the address that was asked for. The guards only decide what the app shows: the API checks the JWT and the role again on every request.

## API documentation

**[Open the API documentation in Swagger UI](https://petstore.swagger.io/?url=https://raw.githubusercontent.com/Wesley-dev-tech/budget_app_geldwijs/main/budget_app_geldwijs_api/public/openapi.yaml)**

Every route is described there, with its input, its answers and the error messages. The link opens `openapi.yaml` in the online Swagger UI, so you can read it without installing anything. The API also has its own documentation page, in the dark olive colors of the app: start the API and open http://localhost:3000/docs.html. There you can try out every route.

[![Swagger UI with all routes of the Geldwijs API: account, users, profile, categories and transactions](docs/swagger.webp)](https://petstore.swagger.io/?url=https://raw.githubusercontent.com/Wesley-dev-tech/budget_app_geldwijs/main/budget_app_geldwijs_api/public/openapi.yaml)

## Database

![The tables of the database and their relations](docs/database.webp)

`budget_app_geldwijs_api/database.sql` creates all tables, relations, rights and the standard categories.

- Whether an entry is income or an expense follows from its category, so that is stored only once.
- Totals are never stored: they are always calculated from the entries.
- A recurring entry is 1 row with a rule (every week or every month), not a row for every time it comes back.

## Security

- The JWT is in an HttpOnly, SameSite=Strict cookie, so no script can read it. Logging out also ends the session on the server.
- Middleware checks the JWT on every protected route. The id of the user always comes from the JWT, never from the request.
- Row Level Security in the database: even with a mistake in a query, a user only gets their own rows.
- Only someone with an invitation can make an account. The role of a user comes from the database on every request, and the database itself checks it too.
- The app sends no e-mails. Of every code, the database only has a hash.
- Deleting an account needs proof of the password. The app keeps that proof on the device, encrypted with the PIN code, so the PIN code never goes to the server.
- The API connects with a limited database role that can only do what the app needs.
- All queries use parameters, and every input is checked by the API and again by the database.
- A password has at least 12 characters with a capital letter, a digit and a special character. The app shows whether it is weak, good or strong. A new password can never be the current one.
- The API refuses a password that once leaked. It asks [Have I Been Pwned](https://haveibeenpwned.com/Passwords) and sends only the first 5 characters of the SHA-1 hash, never the password. If that service does not answer, nobody is locked out.
- Limits on logins and codes.
- A strict Content Security Policy, and only the app itself can change data from a browser.
- The app opens with a PIN code or Face ID, and after 3 wrong codes the password is needed, followed by a new PIN code.
- Secret keys are only in `.env`, which never goes to GitHub.

## Run it locally

Needed: Node.js 22 or newer and a Supabase project.

### Step 1: the database

Run the full content of `budget_app_geldwijs_api/database.sql` in the SQL Editor of Supabase. Then give the role of the API a password:

```sql
ALTER ROLE geldwijs_api LOGIN PASSWORD 'choose-a-long-password';
```

### Step 2: the API (port 3000)

```bash
cd budget_app_geldwijs_api
npm install
```

Copy `.env.example` to `.env` and fill in the values. `.env.example` explains every key. The first account uses `SETUP_EMAIL` and `SETUP_CODE`, and becomes the superadmin. Everyone after that gets a code from the superadmin. Then start the API:

```bash
npm run dev
```

The documentation is on http://localhost:3000/docs.html.

### Step 3: the Angular app (port 4200)

Open a second terminal:

```bash
cd budget_app_geldwijs_app
npm install
npx ng serve
```

Open http://localhost:4200. The app calls the API on `/api`, and `src/proxy.conf.json` forwards that to http://localhost:3000.

## Project structure

```text
budget_app_geldwijs_api/
  database.sql      Tables, relations, rights and standard categories
  server.js         Starts the API
  middleware/       JWT and cookies, the role, security headers, limits
  routes/           Account, profile, users, categories and transactions
  rules.js          The rules for every input
  queries.js        The queries for categories and transactions
  public/           Swagger UI with openapi.yaml
budget_app_geldwijs_app/
  public/           Icons, fonts, logo and manifest
  tools/            Makes the small fonts for the PDF
  src/app/
    pages/          One folder per screen
    components/     Parts of a screen, pop-ups and the lock
    services/       Data, calculations, sync and the lock
    pdf/            The PDF: the layout, the fonts and the file
    directives/     Swiping, scrolling and pop-ups
    models/         The types of the data
    platform/       The connection with the API, and a demo version
docs/               The images of this README
  iphone/           The mobile version
  desktop/          The desktop version
```

## Author

Designed by Wesley Bogaerts. More of my work: [wesley-dev-tech.github.io](https://wesley-dev-tech.github.io/)
