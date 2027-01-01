import { PageHeader } from "@/components/PageHeader";
import { useTitle } from "@/hooks/use-title";

const Guidelines = () => {
  useTitle("Guidelines");
  return (
    <div className="max-w-2xl">
      <PageHeader title="Guidelines" />
      <div className="space-y-10 text-lg leading-relaxed">
        <section>
          <h2 className="heading mb-3">Post to encourage</h2>
          <p>
            A confession, a verse you're holding on to, a thank you. Write it so that someone
            having a hard day is glad they read it.
          </p>
        </section>
        <section>
          <h2 className="heading mb-3">Please don't post</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>Insults, threats, or anything against a person or a group of people</li>
            <li>Sexual or violent content, in words or as your photo</li>
            <li>Adverts, or requests for money</li>
            <li>Someone else's private details, or your own phone number or address</li>
            <li>Advice to stop medicine or treatment</li>
            <li>Someone else's writing as if it were yours</li>
          </ul>
        </section>
        <section>
          <h2 className="heading mb-3">What happens if you do</h2>
          <p>
            Anyone can report a post, and one that several people report is hidden until we've
            looked at it. If we send a post back, a note under it in your profile says why, and you can
            change it and post again. We block accounts that keep breaking these guidelines.
          </p>
        </section>
        <p className="text-muted-foreground">Last updated 19 December 2026.</p>
      </div>
    </div>
  );
};

export default Guidelines;
