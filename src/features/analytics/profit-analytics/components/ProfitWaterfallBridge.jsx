import WaterfallBridgeChart from "../../shared/components/charts/WaterfallBridgeChart.jsx";
import { buildProfitWaterfallSteps } from "../utils/profitAnalyticsHelpers.js";

export default function ProfitWaterfallBridge({ kpis = {} }) {
  const steps = buildProfitWaterfallSteps(kpis);
  return (
    <WaterfallBridgeChart
      title="Revenue-to-Net-Profit Financial Bridge"
      subtitle="Step-by-step deduction from net taxable sales through COGS & direct expenses"
      steps={steps}
    />
  );
}
