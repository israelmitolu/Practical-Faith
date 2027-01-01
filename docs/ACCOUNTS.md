# Setting up accounts

Signing in is optional for people, and the app hides it when no sign-in method is
switched on. These steps set up a Supabase project for it.

## 1. Create the tables

In the Supabase dashboard, open **SQL Editor**, paste the whole of
[`supabase/migrations/20261219120000_accounts.sql`](../supabase/migrations/20261219120000_accounts.sql)
and run it once. Then do the same with
[`supabase/migrations/20261219220000_photos.sql`](../supabase/migrations/20261219220000_photos.sql),
which lets people use a photo as their avatar.

For the word for the year to follow people between devices, do the same with
[`supabase/migrations/20261231120000_year_word.sql`](../supabase/migrations/20261231120000_year_word.sql),
and then with
[`supabase/migrations/20261231200000_year_scriptures.sql`](../supabase/migrations/20261231200000_year_scriptures.sql).
Supabase warns that the second is destructive because it replaces a rule. No data changes. It
includes `20261231170000_year_theme.sql`, which can be skipped.

For hearts on verses, do the same with
[`supabase/migrations/20261220090000_verse_hearts.sql`](../supabase/migrations/20261220090000_verse_hearts.sql).

For public posts, do the same with
[`supabase/migrations/20261219200000_posts.sql`](../supabase/migrations/20261219200000_posts.sql).
After it, run
[`supabase/migrations/20261219230000_posts_feedback.sql`](../supabase/migrations/20261219230000_posts_feedback.sql),
which adds hearts, counts posts by category and lets moderators send one back with a note. Supabase warns
that it's destructive because it replaces four functions. No data changes.

For feedback sent from the app, run
[`supabase/migrations/20261221120000_feedback.sql`](../supabase/migrations/20261221120000_feedback.sql)
after the posts migration. Moderators read it on the Review page. Until it's run, the app
says feedback can't be sent yet.

Then sign in to the app once, and make yourself a moderator with your own email in place of
the example:

```sql
insert into public.moderators
select id from auth.users where email = 'you@example.com';
```

Your profile then has a **Review posts and feedback** link.

## 2. Say where the app lives

**Authentication > URL Configuration**

- Site URL: `https://faith.mitolu.dev`
- Redirect URLs: `https://faith.mitolu.dev/` and `http://localhost:8080/`

## 3. Google

1. In [Google Cloud](https://console.cloud.google.com/auth/overview), create a project and
   set up the Google Auth Platform: app name, support email, audience **External**.
   Under Branding, add the home page and `https://faith.mitolu.dev/privacy`.
2. Create a client of type **Web application**.
   - Authorized JavaScript origins: `https://faith.mitolu.dev`
   - Authorized redirect URIs: `https://faith.mitolu.dev/`, with the slash at the end, and
     the callback URL shown in Supabase under **Authentication > Sign In / Providers >
     Google**. It ends in `/auth/v1/callback`. The app uses the first, and previews the second.
3. Paste the client ID and secret into that same Supabase page and switch Google on.
4. Under **Audience**, publish the app, or only test users can sign in.
5. Under **Branding**, verify the app, so that Google shows its name and logo.

The secret belongs in Supabase only. Never put it in this repository.
The client ID goes in `src/lib/sync/config.ts`, or in `VITE_GOOGLE_CLIENT_ID`. It's public.

## 4. Email and password

New accounts and forgotten passwords are confirmed with a code by email. Supabase's built-in
email is only for testing, so connect a sender first.

1. Set one up under **Authentication > Emails > SMTP Settings**, for example with Resend or
   Brevo.
2. In the **Magic link** and **Confirm sign up** templates, show the code with
   `{{ .Token }}`.
3. Switch Email on under **Sign In / Providers**, with **Confirm email** on and a minimum
   password length of 8. Until then keep it off, and the app offers Google only.
