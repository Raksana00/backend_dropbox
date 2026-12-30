# My Dropbox (serverless)

**Live URL:** https://main.d256zdehxowz4k.amplifyapp.com

A small Dropbox-like file storage and sync app.

## Features and where to find them
| Feature | Where |
|---|---|
| Sign up, sign in, sign out (Amazon Cognito) | First screen; "Sign out" is in the left menu |
| Upload | "All files": click the box or drag files onto it |
| Folders | "New folder" button; click a folder to open it, use the path at the top to go back |
| Image thumbnails and file preview | Click a file name or "Preview" (images, PDF, text, MP4, MP3) |
| Download and delete | Buttons next to each file |
| Encrypted share link | "Share" button (AES-256-GCM token, works without signing in) |
| Link expiration | "Share links last": 1 hour, 1 day or 7 days |
| Versioning (S3) | Upload a file with the same name, then open "Versions" to download or restore |
| Profile page | "Profile" in the left menu: change name and password |
| Sync | The list refreshes every 15 s and on window focus |
| DNS / routing | Amplify Hosting domain; `/`, `/preview`, `/versions`, `/profile` can be opened directly |

HEIC photos from iPhones can be uploaded and downloaded, but most browsers cannot preview them. Use JPG or PNG.

## Architecture
React (Amplify Hosting) → Cognito login → API Gateway (JWT) → Lambda → S3 (versioned)

Files move directly between the browser and S3 using 5-minute presigned URLs.
Each user can only access `users/<their id>/`.
Share links go through a public `GET /share` route: the Lambda decrypts the token, checks the expiration date and redirects to a 60-second S3 URL.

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