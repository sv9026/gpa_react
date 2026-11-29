# College Portal Node Frontend

This React/Vite app mirrors the main frontend and uses the Express API in `../node_backend`.

## Run locally

From the repository root, use Node.js 22 or newer for the backend. Start the API in one PowerShell window:

```powershell
Set-Location .\node\node_backend
npm ci
Copy-Item .env.example .env
# Configure the database and JWT settings in .env.
npm run dev
```

In a second window, start the frontend:

```powershell
Set-Location .\node\node_frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

The development server proxies `/api` to `http://localhost:8080`, the Node API's default port. If the API uses another port, set `API_PROXY_TARGET` before starting Vite, for example:

```powershell
$env:API_PROXY_TARGET = "http://localhost:8081"
npm run dev
```

Set the backend's `PORT` to the same port. For a production deployment, set `VITE_API_BASE_URL` to the API's `/api` URL and configure the web host to serve the frontend build and route API requests to the Node backend.

Admins can manage the institute name, optional official IDs and contact details, map URLs, homepage quick links, and department intake values from the staff portal. If public content requests fail, the public pages retain built-in institute and department information. Policy, regulatory disclosure, and other custom pages can be managed with the existing site-menu manager; those published entries appear in the HTML sitemap and footer.

## Build

```powershell
npm run build
npm run preview
```
