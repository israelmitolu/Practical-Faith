import { useParams } from "react-router-dom";
import { ConfessionList } from "@/components/ConfessionList";
import { Mark } from "@/components/Mark";
import { PageHeader } from "@/components/PageHeader";
import { useApp } from "@/hooks/use-app";
import { useTitle } from "@/hooks/use-title";
import { categories, getByCategory } from "@/lib/data";
import NotFound from "./NotFound";

const CategoryPage = () => {
  const { category } = useParams();
  const { own } = useApp();
  const match = categories.find((c) => c.value === category);
  useTitle(match?.label ?? "Page not found");

  if (!match) return <NotFound />;

  return (
    <>
      <PageHeader
        title={
          <Mark category={match.value} drawn>
            {match.label}
          </Mark>
        }
        description={match.description}
        backTo={{ href: "/explore", label: "Explore" }}
      />
      <ConfessionList
        confessions={getByCategory(match.value, own.confessions)}
        category={match.value}
      />
    </>
  );
};

export default CategoryPage;
