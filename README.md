# Referral Dashboard Assessment

Submission by: Thanuj Sai Brahma

This is a Create React App implementation of the Go Business Referral Dashboard assessment.

## Links

- GitHub Repository: https://github.com/Thanujgthub/referral-dashboard
- Live Deployment: https://referral-dashboard-five.vercel.app

## Features

- Login with the assessment authentication API
- Protected dashboard and referral detail routes using the `jwt_token` cookie
- Referral overview metrics, service summary, referral link/code copy fields
- Search and date sorting through the referrals API
- Client-side pagination with 10 entries per page
- Referral detail page at `/referral/:id`
- Public 404 page with a back-to-dashboard link

## Test Credentials

Email: `admin@example.com`

Password: `admin123`

## Tech Stack

- React
- Create React App
- React Router
- js-cookie
- CSS

## Project Setup

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm start
```

Open `http://localhost:3000` in the browser.

Run tests:

```bash
npm test -- --watchAll=false
```

Create a production build:

```bash
npm run build
```

## Deployment

This project is deployed on Vercel:

https://referral-dashboard-five.vercel.app

Recommended Vercel settings:

- Framework preset: Create React App
- Build command: `npm run build`
- Output directory: `build`

The included `vercel.json` rewrites all routes to `index.html` so direct browser refreshes on routes like `/referral/48` work correctly.

## Submission Notes

Do not include `node_modules` in the submitted ZIP file. The project can be restored with `npm install`.
