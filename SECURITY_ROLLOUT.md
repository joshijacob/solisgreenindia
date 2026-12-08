# Security rollout

Follow the steps in order. The rules were tested locally on 30 Nov 2026.

## 1. Prepare the main Firebase project (`studio-5037599641-c95bb`)
1. Firestore > Rules: copy the current rules somewhere safe, so you can go back.
2. Authentication > Sign-in method: turn Google on. Turn Email/Password and Anonymous off
   after step 5, once Google sign-in works.
3. Authentication > Settings > Authorized domains: include `www.solisgreenindia.in`
   (and `solisgreenindia.in` if it opens without redirecting).
4. Turn on 2-Step Verification for the super admin Google account, and ask all staff to do the same.
5. Change the old passwords anywhere else they are used. They are in the git history.

## 2. Email lead alerts (Gmail) and old Telegram bot
Telegram alerts are no longer used. New leads are emailed instead.
1. In @BotFather, revoke the old bot token (it was public). You can also delete the bot.
2. Use a separate Gmail account just for sending alerts (recommended), so the super admin
   account's password is never stored anywhere. Turn on 2-Step Verification for it.
3. Signed in as that sending account, open myaccount.google.com/apppasswords, create an
   App Password named "Solis website", and copy the 16 letters.
4. Vercel > Project > Settings > Environment Variables (Production):
   - `ALERT_GMAIL_USER`: the sending Gmail address
   - `ALERT_GMAIL_APP_PASSWORD`: the 16-letter App Password (mark as Sensitive)
   - `ALERT_EMAIL_TO`: the address that should receive alerts (optional; defaults to the sender)
5. If an App Password is ever exposed, delete it at the same page and create a new one.

## 3. Deploy the website
Commit, push, and wait for Vercel to finish.

## 4. Publish the main rules straight after
Firestore > Rules: paste `firestore.rules` and publish.
Until this is done, sales staff may not be able to sign in.

## 5. Move staff to the new login
1. Sign in with Google as super admin.
2. Open User Management. It creates the access records and removes stored passwords.
3. Check every staff email is the exact Google account that person will use.
   Anyone without one needs a Google account first. Then ask them to sign in.
4. Firestore > Data: delete `solis/alert_config` (it holds the old Telegram bot token).
5. Turn off Email/Password and Anonymous (see step 1).

## 6. Move Careers into the main project
Careers (jobs, applications, resumes) now uses the main project `studio-5037599641-c95bb`.
Access is the Careers permission in Team & Access. The old project `studio-4915153616-f59af`
is only read once, to copy its data.
1. Main project: make sure the plan is Blaze (Storage needs it) and set a budget alert.
2. Main project > Storage > Get started (location asia-south1). Publish `storage.rules`;
   when asked to let Storage rules read Firestore, allow it.
3. Main project > Firestore > Rules: publish the updated `firestore.rules`.
4. Deploy the website.
5. Copy the old data: download a service account key from each project (Project settings >
   Service accounts > Generate new private key), keep both in Downloads, and run
   `node tools/migrate_careers.mjs --old <old key> --new <main key>` to preview,
   then the same with `--go` to copy.
6. Check Careers admin, then delete both key files and remove both keys in Google Cloud >
   IAM > Service accounts > Keys.
7. Leave the old project unused; delete it later once you are sure nothing is missing.

## 7. Check
- A test enquiry appears in Leads, and an alert email arrives.
- Analytics > Alert settings > Send Test Email arrives.
- Open Careers from the Modules Hub: it opens with no second sign-in.
- A test job application with a PDF appears in Careers admin, and the resume opens.
- A Google account that is not in User Management is refused.
- A sales login sees only its own quotes and cannot open User Management.
- A private browser window cannot open Leads.

To undo: put back the saved rules and redeploy the earlier version in Vercel.
An earlier version needs Email/Password turned back on and uses the exposed passwords,
so set new ones before going back to it.
