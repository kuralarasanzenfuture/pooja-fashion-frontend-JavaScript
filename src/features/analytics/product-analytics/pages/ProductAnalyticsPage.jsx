import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import AnalyticsPageShell from "../../shared/components/AnalyticsPageShell.jsx";
import { useAnalyticsWorkspace } from "../../shared/hooks/useAnalyticsWorkspace.js";
import { extractEntity } from "../../shared/utils/analyticsFormatters.js";
import {
  useProductAbc,
  useProductAnalyticsOverview,
  useProductAttributes,
  useProductReturnsDiscounts,
} from "../hooks/useProductAnalytics.js";
import ProductKpiGrid from "../components/ProductKpiGrid.jsx";
import AbcParetoExplorer from "../components/AbcParetoExplorer.jsx";
import ApparelAttributeMatrix from "../components/ApparelAttributeMatrix.jsx";
import DiscountVsReturnImpactPanel from "../components/DiscountVsReturnImpactPanel.jsx";

const SUB_TABS = [
  { id: "overview", label: "Full Product Intelligence" },
  { id: "abc", label: "ABC Pareto" },
  { id: "attributes", label: "Colors, Fabrics & Brands" },
  { id: "returns-discounts", label: "Returns & Discount Tiers" },
];

export default function ProductAnalyticsPage() {
  const { tab } = useParams();
  const [selectedTab, setSelectedTab] = useState(tab || "overview");
  const [abcClass, setAbcClass] = useState("all");

  const workspace = useAnalyticsWorkspace({ defaultDays: 30, supportsBranch: true });

  const abcParams = useMemo(
    () => ({ ...workspace.baseParams, abc_class: abcClass }),
    [workspace.baseParams, abcClass]
  );

  const overviewQuery = useProductAnalyticsOverview(workspace.baseParams, {
    enabled: selectedTab === "overview",
  });
  const abcQuery = useProductAbc(abcParams, {
    enabled: selectedTab === "abc" || (selectedTab === "overview" && abcClass !== "all"),
  });
  const attrQuery = useProductAttributes(workspace.baseParams, {
    enabled: selectedTab === "attributes",
  });
  const retDiscQuery = useProductReturnsDiscounts(workspace.baseParams, {
    enabled: selectedTab === "overview" || selectedTab === "returns-discounts",
  });

  const overviewData = extractEntity(overviewQuery.data) || {};
  const abcData = extractEntity(abcQuery.data) || {};
  const attrData = extractEntity(attrQuery.data) || {};
  const retDiscData = extractEntity(retDiscQuery.data) || {};

  const activeQuery =
    selectedTab === "abc"
      ? abcQuery
      : selectedTab === "attributes"
      ? attrQuery
      : selectedTab === "returns-discounts"
      ? retDiscQuery
      : overviewQuery;

  const abcSummary = abcData.abc_summary || overviewData.abc_summary || [];
  const abcItems =
    abcClass !== "all" || selectedTab === "abc"
      ? abcData.items || overviewData.top_performers || []
      : overviewData.top_performers || [];
  const attributes =
    selectedTab === "attributes" ? attrData : overviewData.attributes || {};

  return (
    <AnalyticsPageShell
      sectionId="products"
      title="Product Analytics"
      subtitle="ABC 80/20 Pareto ranking, apparel colorway/fabric mix, markdown margin impact & return hotspots"
      workspace={workspace}
      period={overviewData.period || abcData.period || attrData.period || retDiscData.period}
      supportsSearch
      searchPlaceholder="Filter product name or SKU code..."
      isFetching={activeQuery.isFetching || abcQuery.isFetching}
      isError={activeQuery.isError}
      error={activeQuery.error}
      onRefetch={() => activeQuery.refetch()}
      extraControls={
        <div className="flex flex-wrap items-center gap-1.5">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTab(t.id)}
              className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                selectedTab === t.id
                  ? "bg-primary text-primary-content border-primary shadow-xs"
                  : "bg-base-100 border-base-300 text-base-content/70 hover:border-primary/45"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      }
    >
      {selectedTab === "overview" && <ProductKpiGrid kpis={overviewData.kpis} />}

      {(selectedTab === "overview" || selectedTab === "abc") && (
        <AbcParetoExplorer
          summary={abcSummary}
          items={abcItems}
          abcClass={abcClass}
          onChangeAbcClass={setAbcClass}
        />
      )}

      {(selectedTab === "overview" || selectedTab === "attributes") && (
        <ApparelAttributeMatrix attributes={attributes} />
      )}

      {(selectedTab === "overview" || selectedTab === "returns-discounts") && (
        <DiscountVsReturnImpactPanel
          discountImpact={retDiscData.discount_impact || []}
          returnReasons={retDiscData.return_reasons || []}
          returnHotspots={retDiscData.return_hotspots || overviewData.return_hotspots || []}
        />
      )}
    </AnalyticsPageShell>
  );
}
