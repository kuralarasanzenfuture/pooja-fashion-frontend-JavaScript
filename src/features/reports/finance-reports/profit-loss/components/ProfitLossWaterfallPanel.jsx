import ProfitAndLossPanel from "../../components/ProfitAndLossPanel.jsx";

/**
 * Profit & Loss income waterfall wrapper for the standalone /reports/finance/pl page.
 */
export default function ProfitLossWaterfallPanel({ summary = {} }) {
  return <ProfitAndLossPanel summary={summary} />;
}
