import { useParams, useSearchParams } from "react-router-dom";
import { ConfessionList } from "@/components/ConfessionList";
import { Feed } from "@/components/Feed";
import { Filters } from "@/components/Filters";
import { Mark } from "@/components/Mark";
import { PageHeader } from "@/components/PageHeader";
import { useApp } from "@/hooks/use-app";
import { usePostCounts, usePosts } from "@/hooks/use-posts";
import { useTitle } from "@/hooks/use-title";
import { useVerses } from "@/hooks/use-verses";
import { categories, countIn, getByCategory } from "@/lib/data";
import { categoryTitle } from "@/lib/seo";
import type { CategoryOption } from "@/lib/types";
import NotFound from "./NotFound";

type Show = "all" | "scripture" | "public" | "yours";

const CategoryContent = ({ value, label }: CategoryOption) => {
  const { own } = useApp();
  const verses = useVerses();
  const feed = usePosts(value);
  const posts = usePostCounts()[value];
  const [params, setParams] = useSearchParams();
  const here = getByCategory(value, own.confessions, verses);
  const count = countIn(value, own.confessions, verses, posts);
  const others = feed.posts.filter((post) => !post.mine);
  const canPost = feed.state !== "off";

  const options: { show: Show; label: string; count: number }[] = [
    { show: "all", label: "All", count: count.all },
    { show: "scripture", label: "Scripture", count: count.scripture },
    ...(canPost ? [{ show: "public" as const, label: "Public", count: count.posts }] : []),
    ...(count.own ? [{ show: "yours" as const, label: "Yours", count: count.own }] : []),
  ];
  const asked = params.get("show");
  const show = options.find((option) => option.show === asked)?.show ?? "all";

  return (
    <>
      {options.length > 2 && (
        <Filters
          options={options}
          value={show}
          onChange={(next) =>
            setParams(next === "all" ? {} : { show: next }, {
              replace: true,
              preventScrollReset: true,
            })
          }
        />
      )}
      {show !== "public" && (
        <ConfessionList
          confessions={[
            ...(show === "scripture" ? [] : here.own),
            ...(show === "yours" ? [] : here.scripture),
          ]}
          category={value}
        />
      )}
      {show === "all" && others.length > 0 && (
        <section className="mt-16 max-w-2xl">
          <h2 className="heading mb-6">From others</h2>
          <Feed {...feed} posts={others} />
        </section>
      )}
      {show === "public" && (
        <div className="max-w-2xl">
          <Feed
            {...feed}
            invitation={`Could you encourage someone about ${label.toLowerCase()}?`}
          />
        </div>
      )}
    </>
  );
};

const CategoryPage = () => {
  const { category } = useParams();
  const match = categories.find((c) => c.value === category);
  useTitle(match ? categoryTitle(match.value) : "Page not found");

  if (!match) return <NotFound />;

  return (
    <>
      <PageHeader
        title={
          <Mark category={match.value} drawn>
            {match.label}
          </Mark>
        }
        backTo={{ href: "/explore", label: "Explore" }}
      />
      <CategoryContent key={match.value} {...match} />
    </>
  );
};

export default CategoryPage;
