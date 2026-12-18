# Run MMS locally

Requirements: Docker Desktop (and Git if you clone instead of downloading the zip).

## 1. Get the code

Download the zip from GitHub and extract it, or:

```bash
git clone https://github.com/ThnthrP/MMS.git
cd MMS
```

## 2. Create the environment files

These files are git-ignored, so they are not in the zip.

```powershell
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

Open `backend/.env` and set at least `JWT_SECRET` to your own random string.
The database values in the example already match the `db` service in
`compose.yaml` (user `postgres`, password `postgres`, database `chevron_mms_db`).
These are local development values only, never the production ones.

## 3. Start the containers

`compose.yaml` uses an existing (external) volume for the database, so create it
once on a new machine:

```powershell
docker volume create mms-chevron_chevron_pgdata
```

Then start everything:

```powershell
docker compose up -d --build
docker compose ps        # chevron-frontend, chevron-backend, chevron-db should be "running"
```

The backend also mounts `training_record_from_hr/` and `master_project_register/`
from the repo root. Docker creates them empty if they do not exist. Put only
fictional sample files there; both folders must stay git-ignored.

## 4. Create the tables and demo data

```powershell
docker exec chevron-backend npx prisma migrate deploy
docker exec chevron-backend npx prisma db seed     # development only
```

The demo login accounts are defined in `backend/prisma/seed.js`.

Optional demo data for multi-client mode (development only):

```powershell
docker exec chevron-backend node scripts/seedAssumedClientTrainings.js --apply
docker exec chevron-backend node scripts/seedAssumedMultiClientData.js --apply
docker exec chevron-backend node scripts/seedAssumedClientMatrix.js --apply
```

Run each without `--apply` first to see what it will create.

## 5. Open the app

| Part | URL |
|------|-----|
| Frontend | http://localhost:5175 |
| Backend API | http://localhost:4100 |
| PostgreSQL | localhost:5434 (pgAdmin / DBeaver) |

To try multi-client mode, uncomment `VITE_CLIENT_MODE=multi` in `frontend/.env`
and restart the frontend container: `docker compose restart chevron-frontend`.

## Backup / restore the local database

```powershell
docker exec chevron-db pg_dump -U postgres -Fc chevron_mms_db > mms_dev_YYYY-MM-DD.dump

docker cp mms_dev_YYYY-MM-DD.dump chevron-db:/tmp/
docker exec chevron-db pg_restore -U postgres -d chevron_mms_db --clean --if-exists /tmp/mms_dev_YYYY-MM-DD.dump
```

Keep backup files outside the repo (or git-ignore `*.dump` and `*.sql`).

## Stop / reset

```powershell
docker compose down              # stop, keep data
docker volume rm mms-chevron_chevron_pgdata   # delete the local database (after `down`)
```

## Notes

- Use fictional data only. Do not import real HR files or restore a production backup.
- Never commit `.env` files. Commit only the `.env.example` files.
