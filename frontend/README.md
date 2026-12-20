# BookEase Frontend

## API configuration

The API client uses `http://localhost:5000/api/v1` by default. To point it at
another backend, copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to
the API root URL.

Authentication tokens are kept in browser `sessionStorage`. A `401` response
clears the token and current-user state; logout is client-side because the
backend does not expose a logout endpoint.

## Checks

Run `npm test`, `npm run lint`, and `npm run build` from this directory.

## Components

The component library is organized under `src/components/common`,
`src/components/layout`, and `src/components/booking`. Tailwind CSS is enabled
through the Vite plugin, with Lucide icons and React Router used by the layout
and route guards.

The app is built with React and Vite.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
