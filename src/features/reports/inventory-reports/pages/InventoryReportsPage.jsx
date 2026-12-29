import { useParams } from "react-router-dom";
import { CurrentStockReportPage } from "../current-stock/index.js";
import { StockMovementReportPage } from "../stock-movement/index.js";
import { StockValuationReportPage } from "../stock-valuation/index.js";
import { LowStockReportPage } from "../low-stock/index.js";
import { DeadStockReportPage } from "../dead-stock/index.js";
import { FastMovingReportPage } from "../fast-moving/index.js";
import { SlowMovingReportPage } from "../slow-moving/index.js";

const REPORT_VIEW_MAP = {
  current: CurrentStockReportPage,
  movement: StockMovementReportPage,
  valuation: StockValuationReportPage,
  low: LowStockReportPage,
  dead: DeadStockReportPage,
  fast: FastMovingReportPage,
  slow: SlowMovingReportPage,
};

export default function InventoryReportsPage() {
  const { reportKey = "current" } = useParams();
  const ActivePage = REPORT_VIEW_MAP[reportKey] || CurrentStockReportPage;
  return <ActivePage />;
}
