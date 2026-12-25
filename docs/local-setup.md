# Running the MedLog API locally

You need Docker. Supabase and DrugBank are optional.

```
cd Medlog-API
docker compose up --build
```

Open http://localhost:5033/swagger. The first start creates the tables and two made-up accounts. Both use the password `demo-password`:

| Account | What it shows |
|---|---|
| `patient@medlog.example` | Medications, doses, blood pressure and glucose |
| `relative@medlog.example` | A relative who can open the patient's record |

The interaction checker has a short list of well-known pairs written for the demo, such as warfarin and aspirin. It is not medical advice and not DrugBank data.

To reach the API from a phone on your Wi-Fi, set `MEDLOG_BIND=0.0.0.0` before starting. The local passwords are public, so only do this on a network you trust.

## Running it with `dotnet run`

You need the .NET 10 SDK. Start only the database with `docker compose up -d postgres`, then set these once in `Medlog-API`:

```
dotnet user-secrets -p src/Medlog.Api set "ConnectionStrings:Default" "Host=localhost;Port=5434;Database=medlog;Username=medlog;Password=medlog_local_only"
dotnet user-secrets -p src/Medlog.Api set "Jwt:Key" "<at least 32 random characters>"
dotnet user-secrets -p src/Medlog.Api set "Database:MigrateOnStart" "true"
```

An `appsettings.Local.json` file wins over these, so move it away first if it points at Supabase.

## Settings

| Setting | Meaning |
|---|---|
| `Jwt:Key` | Required, at least 32 characters. The API does not start without it. |
| `Database:MigrateOnStart` | Creates or updates the tables on start. Off by default. |
| `Demo:Seed` | Adds the sample interactions. Off by default. |
| `Demo:Password` | With `Demo:Seed`, also adds the two demo accounts. Never set it on a public address. |
| `Demo:Sessions` | Lets visitors of the online app start a private demo, deleted after 24 hours. Off by default. |
| `Proxy:ClientIpHeader` | The header with the visitor's address, for limiting demos behind a proxy. Only name one that the proxy always overwrites. |
| `Accounts:Enabled` | Set to `false` to switch off sign-up and login, so people can only come from Mawid. |
| `Mawid:SigningKey` | Turns on the link with Mawid. At least 32 characters, the same as Mawid's `MedLog:SigningKey`, and different from `Jwt:Key`. |
| `Demo:MawidPatientId` | Gives the demo patient's record to Mawid's demo patient. |
| `Supabase:Url`, `Supabase:ServiceKey` | Only for profile pictures. Without them, picture uploads return 503. |

## The old Supabase database

The first migrations only created the `users` table, and one later migration failed on an empty database. They were replaced by a single migration that creates everything.

The tables in the old Supabase project were made by hand, so **do not turn on `Database:MigrateOnStart` there**. It would stop with "relation already exists". The new migration was written from the code and has not been compared with that database.

## Who can see what

Every endpoint needs a signed-in user, except sign-up, login, starting a demo, and the interaction checker, which only receives drug names. A person's record can be read by anyone linked to it, and changed only by those with the `editor` or `owner` role.

## Working with Mawid

[Mawid](https://github.com/Ner0oz/mawid-api) is the clinic appointment system. Its `docker-compose.medlog.yml` starts both together.

- **Patients** sign in to Mawid and get a 15-minute pass that opens their own MedLog record. The first visit creates it. A Mawid account is never matched to an existing MedLog account by email, because Mawid does not verify emails.
- **Doctors** never connect to MedLog. Mawid checks the appointment and the patient's consent, then calls `/api/v1/clinic` with a pass that lasts one minute and names one patient.
- **Prescriptions** are checked against the patient's current medicines. If one may clash, or is missing from the interaction data, nothing is saved until the doctor accepts the warning.

- **Demo visitors** from Mawid's website start with sample data. Their account and data are deleted when the demo ends.

A course gets doses until its last day, up to 90 days. Ongoing medicines get doses for the next 14 days, and an hourly job keeps adding more.

## Hosting

Mawid's `render.yaml` sets up both systems on Render. See [its deployment guide](https://github.com/Ner0oz/mawid-api/blob/main/docs/deployment.md). `GET /health` reports whether the API can reach its database.

## Tests

```
dotnet test --solution Medlog.sln
```

They start their own PostgreSQL in Docker and never use your settings files.
