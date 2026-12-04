# WebCassa — local phone preview

## Start
1. Connect your laptop and phone to the same Wi-Fi network.
2. On Windows, double-click `start-local-lan.bat`.
3. Keep both terminal windows open.
4. Open `http://10.10.50.169:3000` on your phone.

If your laptop's LAN IP changes, edit `LAN_HOST` in `start-local-lan.bat` and set the same value in `backend/config/settings.py` (or set the `LAN_HOST` environment variable before starting Django).

## How API routing works
The phone only opens the Next.js frontend at `http://10.10.50.169:3000`.
The browser calls relative URLs such as `/api/state`. Next.js proxies those requests server-side to `http://127.0.0.1:8000`, where Django runs on the same laptop. Do not change browser API calls to `localhost:8000`: on a phone, localhost means the phone itself.

## Windows Firewall
If the phone cannot load the site or API, allow Node.js and Python through Windows Defender Firewall on Private networks, or allow inbound TCP ports 3000 and 8000 on the Private profile.

## Important
- This is for a trusted local Wi-Fi preview, not public internet exposure.
- The included SQLite database is local to the laptop and is suitable only for this preview.
- For the LAN preview, `LAN_HOST` defaults to `10.10.50.169`. Change it if the laptop receives a different IP.


### If the launcher windows close

The launcher now starts the backend and frontend through separate helper BAT files:
- `run-backend.bat`
- `run-frontend.bat`

Each helper pauses after an error so the terminal remains open and the error can be read. You can also double-click either helper separately to diagnose that server.


### Clean local-only version
This package is configured for local/LAN use only. Vercel deployment files and Vercel Analytics were removed. After extracting, run `pnpm install` once to synchronize the lockfile with the cleaned `package.json`.
