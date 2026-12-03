# CUP booking demo

An Italian-language prototype for booking a specialist visit. Choose a service, compare appointments, review the details and confirm a simulated booking.

Appointment data and clinic names are fictional. The app has no backend, accounts, analytics, personal-data fields or persisted booking state.

- `npm ci` installs the locked dependencies.
- `npm run dev` starts the local server.
- `npm run lint`, `npm test` and `npm run build` verify the project.
- `npm run preview` serves the production build locally.

The UI uses native form controls, visible keyboard focus and a step indicator. Each step moves focus to its heading. Availability is generated locally relative to the current date.


