import { useParams } from "react-router-dom";
import { ConfessionGrid } from "@/components/ConfessionGrid";
import { PageHeader } from "@/components/PageHeader";
import { useOwnConfessions } from "@/hooks/use-own-confessions";
import { useTitle } from "@/hooks/use-title";
import { categories, getByCategory } from "@/lib/data";
import NotFound from "./NotFound";

const CategoryPage = () => {
  const { category } = useParams();
  const own = useOwnConfessions();
  const match = categories.find((c) => c.value === category);
  useTitle(match?.label ?? "Page not found");

  if (!match) return <NotFound />;

  return (
    <>
      <PageHeader
        title={match.label}
        description={match.description}
        backTo={{ href: "/explore", label: "Explore" }}
      />
      <ConfessionGrid confessions={getByCategory(match.value, own.confessions)} />
    </>
  );
};

export default CategoryPage;
