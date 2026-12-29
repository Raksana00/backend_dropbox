# My Dropbox (serverless)

**Live URL:** https://main.d256zdehxowz4k.amplifyapp.com

A small Dropbox-like file storage and sync app.

## Features
- Sign up / sign in with email (Amazon Cognito)
- Upload (click or drag and drop), download, delete
- Versioning (S3): history, download old versions, restore
- Sync: the list refreshes every 15 s and on window focus
- Routing: `/` and `/files/:name`; DNS is the Amplify Hosting domain

## Architecture
React (Amplify Hosting) → Cognito login → API Gateway (JWT) → Lambda → S3 (versioned)

Files move directly between the browser and S3 using 5-minute presigned URLs.
Each user can only access `users/<their id>/`.

## Run locally
Needs Node 22 and configured AWS credentials.

    npm install
    npm run sandbox   # terminal 1: deploys a dev backend
    npm run dev       # terminal 2

## Deploy
1. Push this repository to GitHub.
2. AWS Console → Amplify Hosting (not the new Amplify console) → Create new app → GitHub → select repo and `main`.
3. Keep `amplify.yml`, create/choose the service role, deploy.
4. Hosting → Rewrites and redirects, add a 200 (Rewrite):
   source `</^[^.]+$|\.(?!(css|js|png|svg|ico|json|woff2?|map)$)([^.]+$)/>`, target `/index.html`
5. Put the app URL at the top of this file and push.

Optional custom domain: Hosting → Custom domains.

## Cost
Light use should cost about $0 within AWS free tier or credits. Old versions use storage too. Set a budget alert.