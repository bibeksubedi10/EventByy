# EventBy frontend

React and Vite single-page application for EventBy.

From this directory:

```sh
npm ci
npm run dev
```

For production API and Socket.IO URLs, copy `.env.example` to `.env.local` and set
`VITE_API_URL` and `VITE_SOCKET_URL`. Local development uses the Vite proxy by
default. See the project README in the parent directory for full setup instructions.
