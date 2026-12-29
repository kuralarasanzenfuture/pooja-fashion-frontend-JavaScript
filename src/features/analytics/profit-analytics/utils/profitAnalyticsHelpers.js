/**
 * Converts profit KPI summary into ordered floating-step waterfall data.
 */
export const buildProfitWaterfallSteps = (kpis = {}) => {
  const netRev = Number(kpis.net_sales_revenue?.current || 0);
  const cogs = Number(kpis.net_cogs?.current || 0);
  const gp = Number(kpis.gross_profit?.current || 0);
  const charges = Number(kpis.direct_operating_charges || 0);
  const netProfit = Number(kpis.net_profit?.current || 0);

  if (netRev === 0 && cogs === 0 && gp === 0) return [];

  return [
    { key: "rev", label: "Net Ex-GST Rev", value: netRev, type: "total", tone: "primary" },
    { key: "cogs", label: "Less: COGS", value: -cogs, type: "delta", tone: "rose" },
    { key: "gp", label: "Gross Profit", value: gp, type: "total", tone: "emerald" },
    { key: "chg", label: "Direct Charges", value: -charges, type: "delta", tone: "rose" },
    { key: "np", label: "Net Profit", value: netProfit, type: "total", tone: "emerald" },
  ];
};
