# Setting up accounts

Signing in is optional for people, and the app hides it when no sign-in method is
switched on. These steps set up a Supabase project for it.

## 1. Create the tables

In the Supabase dashboard, open **SQL Editor**, paste the whole of
[`supabase/migrations/20261219120000_accounts.sql`](../supabase/migrations/20261219120000_accounts.sql)
and run it once.

## 2. Say where the app lives

**Authentication > URL Configuration**

- Site URL: `https://practical-faith.mitolu.dev`
- Redirect URLs: `https://practical-faith.mitolu.dev/` and `http://localhost:8080/`

## 3. Google

1. In [Google Cloud](https://console.cloud.google.com/auth/overview), create a project and
   set up the Google Auth Platform: app name, support email, audience **External**.
   Under Branding, add the home page and `https://practical-faith.mitolu.dev/privacy`.
2. Create a client of type **Web application**.
   - Authorized JavaScript origins: `https://practical-faith.mitolu.dev`
   - Authorized redirect URIs: the callback URL shown in Supabase under
     **Authentication > Sign In / Providers > Google**. It ends in `/auth/v1/callback`.
3. Paste the client ID and secret into that same Supabase page and switch Google on.
4. Under **Audience**, publish the app, or only test users can sign in.

The secret belongs in Supabase only. Never put it in this repository.

## 4. Email codes

Supabase's built-in email is only for testing, so connect a sender first.

1. Set one up under **Authentication > Emails > SMTP Settings**, for example with Resend or
   Brevo.
2. In the **Magic link** and **Confirm sign up** templates, show the code with
   `{{ .Token }}`.
3. Switch Email on under **Sign In / Providers**. Until then keep it off, and the app
   offers Google only.
