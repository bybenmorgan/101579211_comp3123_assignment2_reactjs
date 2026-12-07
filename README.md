# COMP3123 Assignment 2 — React Employee Manager

This is a React app that manages employee records. You can create an account, sign in with a username or email, and manage employees belonging to that account. Employee forms validate input and support optional profile pictures with previews.

| Browser route | Purpose |
| --- | --- |
| `/` | Redirects to the employee list when signed in and to login if not signed in. |
| `/signup` | Create an account, then continue to login. |
| `/login` | Sign in. |
| `/employees` | List employees, search by department and/or position, clear filters, or delete a record after confirmation. |
| `/employees/add` | Create an employee. |
| `/employees/:id` | View an employee's details and profile picture. |
| `/employees/:id/edit` | Edit employee details or replace the picture. |

Use Login or Signup in the navbar to get started. Once you're signed in use Employees to return to the list and Logout to return to the login page.

## Run with Docker Compose

Clone the two repositories as siblings with the folder names below. The frontend's `docker-compose.yml` builds the backend from the sibling checkout.

```text
assignment2/
├── 101579211_comp3123_assignment2_backend/
└── 101579211_comp3123_assignment2_reactjs/
    └── docker-compose.yml
```

With Docker running, open a terminal in `101579211_comp3123_assignment2_reactjs`. The commands below generate a JWT signing secret and a separate Mongo Express password with OpenSSL. They save the values in the ignored frontend `.env` and keep any values you already set.

```sh
(
  umask 077
  touch .env
  grep -q '^JWT_SECRET=.' .env || printf '\nJWT_SECRET=%s\n' "$(openssl rand -hex 32)" >> .env
  grep -q '^MONGO_EXPRESS_PASSWORD=.' .env || printf '\nMONGO_EXPRESS_PASSWORD=%s\n' "$(openssl rand -hex 32)" >> .env
)
docker compose config --quiet
docker compose up --build --wait
```

Compose sets the frontend build variable `VITE_API_BASE_URL` to `http://localhost:8090` and supplies the database, CORS, port, and upload settings to the backend.

Open the [employee app](http://localhost:5173). The [API health endpoint](http://localhost:8090/health) is also available on loopback. MongoDB is reachable only within the Compose network.

Open [Mongo Express](http://localhost:8081) to browse the database. Sign in as `viewer` with the `MONGO_EXPRESS_PASSWORD` from the frontend `.env`. The viewer runs in read-only mode and is available only on this computer.

From the frontend directory, run `docker compose down` to stop and remove the containers. The `mongo-data` and `profile-uploads` named volumes keep accounts, employee records, and pictures. Use `docker compose up --build --wait` to start again with the same data.

## How it works

Nginx serves the built React app. React uses Axios to send requests to the Express API. Express uses Mongoose to connect to MongoDB and store accounts, employee records, and picture paths. The picture files live in the `profile-uploads` volume and Express serves them under `/uploads`.

After login, React stores the JWT and user details in browser local storage under `assignment2.session`. Axios sends the token as `Authorization: Bearer <token>` on employee requests. Logout clears the saved session, and a `401` from an employee request also signs you out.

The backend logs request methods, paths, statuses, and some operation details. It leaves out query strings, request bodies, passwords, authorization headers, and JWTs. Run `docker compose logs backend` to see the logs.

## Known limitations

- The JWT lasts one hour. Sign in again when it expires.
- Profile pictures are limited to JPEG, PNG, or WebP files up to 2 MiB. Anyone with a picture URL can open it.
- The Compose setup uses HTTP on localhost and is meant for local use.
