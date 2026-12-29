import TaxSlabsGrid from "../../components/TaxSlabsGrid.jsx";

/**
 * Slab overview grid for the standalone /reports/tax/collection report page.
 */
export default function CollectionSlabOverview({ slabs = [] }) {
  return <TaxSlabsGrid slabs={slabs} />;
}
