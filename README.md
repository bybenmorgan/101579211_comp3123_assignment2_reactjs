# COMP3123 Assignment 2

## Stage 3 with Docker Compose

Clone both repositories into the same parent directory, using these folder names.

```text
assignment2/
├── 101579211_comp3123_assignment2_backend/
└── 101579211_comp3123_assignment2_reactjs/
    └── compose.yaml
```

With Docker running, run these commands from the frontend directory. The first command creates an ignored `.env` with a local JWT secret if the file is missing. If `.env` already exists, make sure it contains a nonempty `JWT_SECRET` and keep that value across restarts.

```sh
test -f .env || (umask 077 && secret=$(openssl rand -hex 32) && printf 'JWT_SECRET=%s\n' "$secret" > .env)
docker compose config --quiet
docker compose up --build --wait
```

Open the [employee app](http://localhost:5173). The [backend health endpoint](http://localhost:8090/health) is also available on loopback. MongoDB is reachable only within the Compose network.

Use `docker compose down` to stop and remove the containers. The `mongo-data` and `profile-uploads` named volumes retain accounts, employee records, and uploaded photos. To recreate the containers with those volumes, run `docker compose up --force-recreate --wait`.
