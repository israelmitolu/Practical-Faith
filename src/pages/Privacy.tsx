import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { useTitle } from "@/hooks/use-title";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="heading mb-3">{title}</h2>
    <div className="space-y-4 text-lg leading-relaxed">{children}</div>
  </section>
);

const linkClass = "rounded-sm underline underline-offset-4";

const Privacy = () => {
  useTitle("Privacy");

  return (
    <div className="max-w-2xl">
      <PageHeader title="Privacy" />
      <div className="space-y-12">
        <Section title="Without an account">
          <p>
            Your name, avatar or photo, confessions, word for the year, highlights and notes in
            the Bible, and the days you've confessed stay on your device. They are never sent to
            us. Clearing your browser's data deletes them.
          </p>
        </Section>

        <Section title="With an account">
          <p>
            We keep the same things in our database, so they can follow you to another
            device, along with your email address. If you sign in with Google, we also
            receive your Google name and profile picture link. We never receive your
            Google password. If you choose a password for Practical Faith instead, it's stored
            scrambled, so nobody can read it. We also keep which verses you heart. Everyone sees
            how many hearts a verse has, but not whose they are.
          </p>
          <p>
            Other people using the app can't see any of it, except what you post publicly. The
            person who runs Practical Faith can technically open the database, as with most
            apps, and only does so to fix a problem or answer your request.
          </p>
          <p>We don't sell your data, show ads, or use what you write for anything else.</p>
        </Section>

        <Section title="Public posts">
          <p>
            Anyone can read what you post as Public, with your name, avatar or photo, and when
            you posted it. Your email address is never shown. Make a post private or delete it,
            and it's taken down straight away, though someone may already have copied it.
          </p>
          <p>
            A heart you give is counted, but nobody is told it was you. If you report a post or
            block someone, they aren't told. We read posts that are reported, and
            sometimes others. The{" "}
            <Link to="/guidelines" className={linkClass}>
              guidelines
            </Link>{" "}
            say what can be posted.
          </p>
        </Section>

        <Section title="Feedback">
          <p>
            When you send feedback, we keep what you write, the email address you give for a
            reply, if any, the page you were on, and your kind of device, such as "Android,
            Chrome". If you're signed in, it's linked to your account. Only the person who
            runs Practical Faith reads it. It's deleted once it's dealt with, or when you
            delete your account.
          </p>
        </Section>

        <Section title="Images">
          <p>
            A photo you use as a background stays on your device. One you use as your avatar is
            made small first, and where it was taken is left out.
          </p>
        </Section>

        <Section title="Who helps us run it">
          <p>
            <a href="https://supabase.com/privacy" className={linkClass}>
              Supabase
            </a>{" "}
            stores accounts and what's saved in them.{" "}
            <a href="https://vercel.com/legal/privacy-policy" className={linkClass}>
              Vercel
            </a>{" "}
            hosts the app and counts page visits without cookies. We remove searches from
            those counts.{" "}
            <a href="https://www.bible.com/privacy" className={linkClass}>
              YouVersion
            </a>{" "}
            sends some versions of the Bible, such as the NIV. If you choose one, it can see
            which chapters are asked for and your internet address, but not who you are.
          </p>
        </Section>

        <Section title="Leaving">
          <p>
            Open your profile and choose Delete account under Settings. Your account and everything saved
            in it are deleted straight away. Copies in our provider's backups, if there
            are any, disappear as those expire.
          </p>
        </Section>

        <Section title="Questions">
          <p>
            Send feedback from your profile, or from the bottom of the home page. Or ask on{" "}
            <a
              href="https://github.com/israelmitolu/Practical-Faith/issues"
              className={linkClass}
            >
              GitHub
            </a>
            , where everything is public, so leave personal details out.
          </p>
          <p className="text-muted-foreground">Last updated 1 January 2027.</p>
        </Section>
      </div>
    </div>
  );
};

export default Privacy;
