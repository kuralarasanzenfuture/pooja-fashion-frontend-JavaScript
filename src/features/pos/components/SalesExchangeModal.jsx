import { useState, useMemo, useRef, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Repeat,
  Search,
  ScanBarcode,
  Plus,
  Trash2,
  AlertCircle,
  ArrowRight,
  ArrowDownUp,
  CheckCircle2,
  Loader2,
  User,
  MapPin,
  Clock,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { StockNumberInput, StockTextInput } from "../../stock/components/StockFormInput.jsx";
import { useAllStockLocations } from "../../stock/hooks/useStockLocations.js";
import PaymentModeSelector from "./PaymentModeSelector.jsx";
import PosPrimaryImage from "./PosPrimaryImage.jsx";
import PosStatusBadge from "./PosStatusBadge.jsx";
import { useOpenPosSessions } from "../hooks/usePosSessions.js";
import { useAllPaymentMethods } from "../hooks/usePaymentMethods.js";
import { usePosPrimaryImages } from "../hooks/usePosPrimaryImages.js";
import { usePosCatalogLookup, useSales, useSale } from "../hooks/useSales.js";
import { getSaleByNumber, lookupPosCatalog } from "../services/saleService.js";
import {
  EXCHANGE_DIFFERENCE_SETTLEMENTS,
  POS_CODE_BADGE_CLASS,
  POS_PRICE_TIER_OPTIONS,
  SALE_STATUSES,
  SALES_EXCHANGE_STATUSES,
  SALES_RETURN_REASONS,
  SALES_RETURN_REASON_OPTIONS,
  STOCK_DISPOSITIONS,
  STOCK_DISPOSITION_OPTIONS,
  computePosTotals,
  computeReturnTotals,
  extractEntity,
  extractList,
  extractPosError,
  findSaleItemForScan,
  formatCatalogOption,
  formatCurrency,
  formatDateTime,
  formatQty,
  roundMoney,
  roundQty,
} from "../utils/posHelper.js";

let repLineSeq = 1;
let settleSplitSeq = 1;

export default function SalesExchangeModal(props) {
  const { isOpen = false, sourceSale = null, defaultCompanyId = "", onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );
  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-7xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[95vh] ${cardClasses}`}
      >
        <SalesExchangeModalBody
          key={`exc-${sourceSale?.id || "pick"}-${defaultCompanyId || "any"}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SalesExchangeModalBody({
  sourceSale = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId &&
    !defaultCompanyId &&
    !sourceSale?.company_id;

  const [companyId, setCompanyId] = useState(
    String(sourceSale?.company_id || defaultCompanyId || userCompanyId || "")
  );
  const [selectedSaleId, setSelectedSaleId] = useState(sourceSale?.id ? String(sourceSale.id) : "");
  const [manualSale, setManualSale] = useState(sourceSale || null);
  const [billLookupInput, setBillLookupInput] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);

  // Returned items scanner & state
  const [returnScanQuery, setReturnScanQuery] = useState("");
  const [returnScanBusy, setReturnScanBusy] = useState(false);
  const [lastScannedReturnId, setLastScannedReturnId] = useState(null);
  const returnScanInputRef = useRef(null);
  const [returnEdits, setReturnEdits] = useState({});

  // Replacement items scanner, pricing, tax & cart state
  const [priceType, setPriceType] = useState("RETAIL");
  const [igstOverride, setIgstOverride] = useState(null);
  const [repScanQuery, setRepScanQuery] = useState("");
  const repScanInputRef = useRef(null);
  const [replacements, setReplacements] = useState([]);
  const [billDiscount, setBillDiscount] = useState("0");
  const [autoRoundOff, setAutoRoundOff] = useState(true);

  // Location, session & exchange meta
  const [stockLocationId, setStockLocationId] = useState(
    sourceSale?.stock_location_id ? String(sourceSale.stock_location_id) : ""
  );
  const [posSessionId, setPosSessionId] = useState("");
  const [returnReason, setReturnReason] = useState(SALES_RETURN_REASONS.WRONG_SIZE);
  const [targetStatus, setTargetStatus] = useState(SALES_EXCHANGE_STATUSES.POSTED);
  const [notes, setNotes] = useState("");

  // Settlement state (positive diff => customer pays; negative diff => refund or credit)
  const [differenceSettlement, setDifferenceSettlement] = useState(
    EXCHANGE_DIFFERENCE_SETTLEMENTS.AUTO
  );
  const [payMethodId, setPayMethodId] = useState("");
  const [tenderAmt, setTenderAmt] = useState("");
  const [tenderRef, setTenderRef] = useState("");
  const [paymentSplits, setPaymentSplits] = useState([]);
  const [error, setError] = useState("");

  const effectiveCompanyId = companyId || userCompanyId || "";

  const { data: salesListResp } = useSales(
    {
      limit: 60,
      ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
    },
    { enabled: !sourceSale?.id }
  );
  const postedSales = useMemo(
    () =>
      extractList(salesListResp, ["sales"]).filter(
        (s) => s.status === SALE_STATUSES.POSTED || s.status === SALE_STATUSES.PARTIALLY_RETURNED
      ),
    [salesListResp]
  );

  const { data: fullSaleResp, isFetching: fetchingFullSale } = useSale(selectedSaleId, {
    enabled: Boolean(selectedSaleId),
  });

  const selectedSale = useMemo(() => {
    const hydrated = extractEntity(fullSaleResp);
    if (hydrated && String(hydrated.id) === String(selectedSaleId)) return hydrated;
    if (manualSale && String(manualSale.id) === String(selectedSaleId)) return manualSale;
    return null;
  }, [fullSaleResp, manualSale, selectedSaleId]);

  const saleItems = useMemo(() => selectedSale?.items || [], [selectedSale]);
  const saleCompanyId = String(selectedSale?.company_id || effectiveCompanyId || "");
  const hasRegisteredCustomer = Boolean(selectedSale?.customer_id);

  const { resolvePrimaryImage } = usePosPrimaryImages(saleCompanyId);

  const { data: locResp } = useAllStockLocations({
    is_active: true,
    ...(saleCompanyId ? { company_id: Number(saleCompanyId) } : {}),
  });
  const locations = useMemo(() => extractList(locResp, ["stock_locations"]), [locResp]);
  const locationOptions = useMemo(
    () =>
      locations.map((l) => ({
        value: String(l.id),
        label: `${l.location_name} (${l.location_code})`,
      })),
    [locations]
  );
  const effectiveLocationId =
    stockLocationId ||
    (selectedSale?.stock_location_id ? String(selectedSale.stock_location_id) : "") ||
    (locations[0]?.id ? String(locations[0].id) : "");

  const { data: openSesResp } = useOpenPosSessions({
    ...(saleCompanyId ? { company_id: Number(saleCompanyId) } : {}),
  });
  const openSessions = useMemo(() => extractList(openSesResp, ["sessions"]), [openSesResp]);
  const sessionOptions = useMemo(
    () =>
      openSessions.map((ses) => ({
        value: String(ses.id),
        label: `${ses.session_number} (${ses.register_name || "Counter"})`,
      })),
    [openSessions]
  );
  const saleRegisterId = selectedSale?.pos_register_id ? String(selectedSale.pos_register_id) : "";
  const activeSession = useMemo(() => {
    if (posSessionId) {
      const explicit = openSessions.find((s) => String(s.id) === String(posSessionId));
      if (explicit) return explicit;
    }
    if (saleRegisterId) {
      const matchReg = openSessions.find(
        (s) => String(s.pos_register_id) === saleRegisterId
      );
      if (matchReg) return matchReg;
    }
    return openSessions[0] || null;
  }, [openSessions, posSessionId, saleRegisterId]);

  const { data: pmResp } = useAllPaymentMethods({
    is_active: true,
    ...(saleCompanyId ? { company_id: Number(saleCompanyId) } : {}),
  });
  const paymentMethods = useMemo(() => extractList(pmResp, ["payment_methods"]), [pmResp]);
  const refundEligibleMethods = useMemo(
    () => paymentMethods.filter((m) => m.method_type !== "customer_credit"),
    [paymentMethods]
  );

  // Replacement POS Catalog Lookup
  const { data: catalogResp, isFetching: catalogBusy } = usePosCatalogLookup(
    {
      q: repScanQuery.trim(),
      price_type: priceType,
      limit: 25,
      ...(saleCompanyId ? { company_id: Number(saleCompanyId) } : {}),
      ...(effectiveLocationId ? { stock_location_id: Number(effectiveLocationId) } : {}),
    },
    { enabled: Boolean(saleCompanyId) && repScanQuery.trim().length > 0 }
  );
  const catalogHits = useMemo(() => extractList(catalogResp), [catalogResp]);

  // Clear highlight on scanned return item
  useEffect(() => {
    if (!lastScannedReturnId) return undefined;
    const t = setTimeout(() => setLastScannedReturnId(null), 1600);
    return () => clearTimeout(t);
  }, [lastScannedReturnId]);

  // Derive default IGST mode from original bill until cashier manually toggles it
  const saleDefaultIgst = useMemo(
    () =>
      Array.isArray(selectedSale?.items)
        ? selectedSale.items.some((it) => Number(it.igst_rate || 0) > 0)
        : false,
    [selectedSale]
  );
  const isIgst = igstOverride !== null ? igstOverride : saleDefaultIgst;

  // Walk-in customers cannot settle net difference via customer_credit
  const effectiveDifferenceSettlement =
    !hasRegisteredCustomer &&
    differenceSettlement === EXCHANGE_DIFFERENCE_SETTLEMENTS.CUSTOMER_CREDIT
      ? EXCHANGE_DIFFERENCE_SETTLEMENTS.AUTO
      : differenceSettlement;

  // 1. Exact Pro-Rata Returned Bill Calculation
  const returnCalc = useMemo(
    () => computeReturnTotals(saleItems, returnEdits),
    [saleItems, returnEdits]
  );
  const returnedAmount = returnCalc.totals.grand_total;

  const visibleReturnLines = useMemo(() => {
    const q = returnScanQuery.trim().toLowerCase();
    if (!q) return returnCalc.lines;
    return returnCalc.lines.filter((it) => {
      const hay = `${it.product_name_snapshot || ""} ${it.variant_name_snapshot || ""} ${
        it.sku_snapshot || ""
      } ${it.barcode_snapshot || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [returnCalc.lines, returnScanQuery]);

  // 2. Exact Replacement Bill Calculation (matching POSBillingPage + backend computeSaleLineAndTotals)
  const replacementCalc = useMemo(
    () =>
      computePosTotals(
        replacements
          .filter((r) => r.variant_id && Number(r.quantity) > 0)
          .map((c) => {
            const baseTotalGst =
              Number(c.base_cgst_rate || 0) +
              Number(c.base_sgst_rate || 0) +
              Number(c.base_igst_rate || 0);
            const fallbackGst =
              Number(c.cgst_rate || 0) + Number(c.sgst_rate || 0) + Number(c.igst_rate || 0);
            const totalGst = baseTotalGst > 0 ? baseTotalGst : fallbackGst;

            return {
              ...c,
              cgst_rate: isIgst
                ? 0
                : c.base_cgst_rate > 0
                ? c.base_cgst_rate
                : Number((totalGst / 2).toFixed(4)),
              sgst_rate: isIgst
                ? 0
                : c.base_sgst_rate > 0
                ? c.base_sgst_rate
                : Number((totalGst / 2).toFixed(4)),
              igst_rate: isIgst ? totalGst : 0,
            };
          }),
        {
          bill_discount_amount: Number(billDiscount || 0),
          auto_round_off: autoRoundOff,
        }
      ),
    [replacements, isIgst, billDiscount, autoRoundOff]
  );
  const replacementAmount = replacementCalc.totals.grand_total;

  // 3. Net Exchange Difference
  const netDiff = roundMoney(replacementAmount - returnedAmount);
  const absDiff = roundMoney(Math.abs(netDiff));
  const isCustomerPays = netDiff > 0.009;
  const isCustomerReceives = netDiff < -0.009;

  // Determine tender list for current settlement direction
  const availableMethodsForSettlement = isCustomerReceives
    ? refundEligibleMethods
    : paymentMethods;

  const activeSettleMethod = useMemo(
    () =>
      availableMethodsForSettlement.find((m) => String(m.id) === String(payMethodId)) ||
      availableMethodsForSettlement[0] ||
      null,
    [availableMethodsForSettlement, payMethodId]
  );

  // Split tender calculations for settlement difference
  const totalAddedSplits = useMemo(
    () => paymentSplits.reduce((sum, p) => sum + Math.max(0, Number(p.amount || 0)), 0),
    [paymentSplits]
  );
  const remainingAfterSplits = Math.max(0, roundMoney(absDiff - totalAddedSplits));
  const pendingDraftAmount =
    absDiff <= 0
      ? 0
      : tenderAmt !== ""
      ? Math.max(0, Number(tenderAmt || 0))
      : paymentSplits.length === 0
      ? absDiff
      : 0;
  const effectiveTendered = roundMoney(totalAddedSplits + pendingDraftAmount);
  const balanceRemaining = Math.max(0, roundMoney(absDiff - effectiveTendered));
  const changeToReturn = isCustomerPays ? Math.max(0, roundMoney(effectiveTendered - absDiff)) : 0;

  const resetForSale = (saleDoc) => {
    setReturnEdits({});
    setReturnScanQuery("");
    setIgstOverride(null);
    setPaymentSplits([]);
    setTenderAmt("");
    setTenderRef("");
    setError("");
    if (saleDoc?.stock_location_id) {
      setStockLocationId(String(saleDoc.stock_location_id));
    }
  };

  const handleBillLookup = async () => {
    const term = billLookupInput.trim();
    if (!term) return;
    if (!effectiveCompanyId) {
      toast.error("Please select a company before looking up a bill number.");
      return;
    }
    setLookupBusy(true);
    setError("");
    try {
      const resp = await getSaleByNumber(term, {
        company_id: Number(effectiveCompanyId),
      });
      const found = extractEntity(resp);
      if (!found?.id) {
        toast.error(`No sale found matching '${term}'`);
        return;
      }
      if (
        found.status !== SALE_STATUSES.POSTED &&
        found.status !== SALE_STATUSES.PARTIALLY_RETURNED
      ) {
        toast.error(
          `Bill ${found.sale_number} has status '${found.status}'. Only posted bills can be exchanged.`
        );
        return;
      }
      setManualSale(found);
      setSelectedSaleId(String(found.id));
      resetForSale(found);
      toast.success(`Loaded bill ${found.sale_number}`);
    } catch (err) {
      toast.error(extractPosError(err, `Bill '${term}' not found`));
    } finally {
      setLookupBusy(false);
    }
  };

  // Scan handler for Returned Item Barcodes
  const incrementReturnQty = (item) => {
    const origQty = roundQty(item.quantity || 0);
    const prevRet = roundQty(item.returned_quantity || 0);
    const maxRet = Math.max(0, roundQty(origQty - prevRet));
    const current = roundQty(returnEdits[item.id]?.qty ?? 0);

    if (maxRet <= 0 || current >= maxRet - 0.0001) {
      toast.error(
        `Max returnable qty (${formatQty(maxRet)}) already selected for ${
          item.product_name_snapshot
        }`
      );
      return false;
    }

    const step = Math.min(1, roundQty(maxRet - current));
    const nextQty = roundQty(current + step);
    setReturnEdits((prev) => ({
      ...prev,
      [item.id]: {
        qty: String(nextQty),
        disposition: prev[item.id]?.disposition || STOCK_DISPOSITIONS.RESALABLE,
      },
    }));
    setLastScannedReturnId(String(item.id));
    return nextQty;
  };

  const handleReturnScanKeyDown = async (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = returnScanQuery.trim();
    if (!q || !selectedSale?.id) return;

    const directMatch = findSaleItemForScan(saleItems, q, [], returnEdits);
    if (directMatch.item) {
      const nextQty = incrementReturnQty(directMatch.item);
      if (nextQty !== false) {
        toast.success(
          `Return +1: ${directMatch.item.product_name_snapshot} (${formatQty(nextQty)} / ${formatQty(
            directMatch.remaining
          )})`
        );
        setReturnScanQuery("");
      }
      returnScanInputRef.current?.focus();
      return;
    }

    if (!saleCompanyId) {
      toast.error(`No item on ${selectedSale.sale_number} matched "${q}"`);
      return;
    }

    setReturnScanBusy(true);
    try {
      const resp = await lookupPosCatalog({
        q,
        limit: 15,
        company_id: Number(saleCompanyId),
        ...(effectiveLocationId ? { stock_location_id: Number(effectiveLocationId) } : {}),
      });
      const hits = extractList(resp);
      const qLower = q.toLowerCase();
      const exactHits = hits.filter(
        (h) =>
          (h.barcode && String(h.barcode).toLowerCase() === qLower) ||
          (h.sku && String(h.sku).toLowerCase() === qLower) ||
          (h.variant_code && String(h.variant_code).toLowerCase() === qLower)
      );
      const resolvedIds = (exactHits.length > 0 ? exactHits : hits).map((h) => h.variant_id);
      const catalogMatch = findSaleItemForScan(saleItems, q, resolvedIds, returnEdits);

      if (!catalogMatch.item) {
        toast.error(`"${q}" is not found on bill ${selectedSale.sale_number}`);
        return;
      }
      const nextQty = incrementReturnQty(catalogMatch.item);
      if (nextQty !== false) {
        toast.success(
          `Scanned +1: ${catalogMatch.item.product_name_snapshot} (${formatQty(nextQty)} / ${formatQty(
            catalogMatch.remaining
          )})`
        );
        setReturnScanQuery("");
      }
    } catch (err) {
      toast.error(extractPosError(err, "Failed to verify returned barcode"));
    } finally {
      setReturnScanBusy(false);
      returnScanInputRef.current?.focus();
    }
  };

  // Add / Increment Replacement Item from POS Catalog Lookup
  const addReplacementItem = (item) => {
    setReplacements((prev) => {
      const existingIdx = prev.findIndex((c) => String(c.variant_id) === String(item.variant_id));
      if (existingIdx >= 0) {
        return prev.map((c, idx) =>
          idx === existingIdx ? { ...c, quantity: String(roundQty(Number(c.quantity || 0) + 1)) } : c
        );
      }

      const rawCgst = Number(item.cgst_rate || 0);
      const rawSgst = Number(item.sgst_rate || 0);
      const rawIgst = Number(item.igst_rate || 0);
      const fallbackRate = Number(item.tax_rate || 0);

      const baseCgst = rawCgst > 0 ? rawCgst : rawIgst > 0 ? rawIgst / 2 : fallbackRate / 2;
      const baseSgst = rawSgst > 0 ? rawSgst : rawIgst > 0 ? rawIgst / 2 : fallbackRate / 2;
      const baseIgst = rawIgst > 0 ? rawIgst : rawCgst + rawSgst || fallbackRate;

      return [
        ...prev,
        {
          key: `rep-${repLineSeq++}`,
          variant_id: String(item.variant_id),
          product_id: String(item.product_id),
          unit_id: item.unit_id ? String(item.unit_id) : "",
          unit_code: item.unit_code || "",
          sku: item.sku || item.variant_code || "",
          barcode: item.barcode || "",
          product_name: item.product_name || "Product",
          variant_name: item.variant_name || "",
          quantity: "1",
          unit_price: String(item.selling_price ?? item.mrp ?? 0),
          unit_cost: Number(item.cost_price ?? item.average_cost ?? 0),
          discount_amount: "0",
          base_cgst_rate: baseCgst,
          base_sgst_rate: baseSgst,
          base_igst_rate: baseIgst,
          cgst_rate: baseCgst,
          sgst_rate: baseSgst,
          igst_rate: baseIgst,
          available_quantity: item.available_quantity ?? null,
          image_url: resolvePrimaryImage(item) || null,
        },
      ];
    });
    setRepScanQuery("");
    setPaymentSplits([]);
    setTenderAmt("");
    repScanInputRef.current?.focus();
  };

  const handleReplacementScanKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (!repScanQuery.trim() || catalogHits.length === 0) return;
    const qLower = repScanQuery.trim().toLowerCase();
    const exactMatch = catalogHits.find(
      (h) =>
        (h.barcode && String(h.barcode).toLowerCase() === qLower) ||
        (h.sku && String(h.sku).toLowerCase() === qLower) ||
        (h.variant_code && String(h.variant_code).toLowerCase() === qLower)
    );
    const chosen = exactMatch || (catalogHits.length === 1 ? catalogHits[0] : null);
    if (chosen) {
      addReplacementItem(chosen);
      toast.success(`Added replacement: ${chosen.product_name}`);
    }
  };

  const handleAddSettlementSplit = () => {
    if (!activeSettleMethod) {
      toast.error("No payment tenders configured");
      return;
    }
    if (isCustomerPays && activeSettleMethod.method_type === "customer_credit" && !hasRegisteredCustomer) {
      toast.error("Select a bill with a registered customer to use Customer Credit.");
      return;
    }
    const amt = Number(
      tenderAmt !== "" ? tenderAmt : remainingAfterSplits > 0 ? remainingAfterSplits : 0
    );
    if (!(amt > 0)) {
      toast.error("Enter a tender amount greater than 0");
      return;
    }
    if (isCustomerReceives && amt > remainingAfterSplits + 0.01) {
      toast.error(
        `Refund split (${formatCurrency(amt)}) cannot exceed refundable balance (${formatCurrency(
          remainingAfterSplits
        )})`
      );
      return;
    }
    if (activeSettleMethod.requires_reference && !tenderRef.trim()) {
      toast.error(`${activeSettleMethod.method_name} requires a UTR / Reference #`);
      return;
    }
    setPaymentSplits((prev) => [
      ...prev,
      {
        key: `ssplit-${settleSplitSeq++}`,
        payment_method_id: String(activeSettleMethod.id),
        method_name: activeSettleMethod.method_name,
        method_type: activeSettleMethod.method_type,
        amount: roundMoney(amt),
        reference_number: tenderRef.trim(),
      },
    ]);
    setTenderAmt("");
    setTenderRef("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!selectedSale?.id) {
      setError("Select or scan an original posted sales bill first.");
      return;
    }

    const retItems = returnCalc.lines
      .filter((l) => l.return_qty > 0)
      .map((l) => ({
        original_sale_item_id: Number(l.id),
        return_quantity: l.return_qty,
        stock_disposition: l.stock_disposition || STOCK_DISPOSITIONS.RESALABLE,
      }));

    if (retItems.length === 0) {
      setError("Scan or select at least one returned item from the original bill.");
      return;
    }

    const repItems = replacementCalc.lines.map((r) => ({
      product_id: Number(r.product_id),
      variant_id: Number(r.variant_id),
      ...(r.unit_id ? { unit_id: Number(r.unit_id) } : {}),
      quantity: roundQty(r.quantity),
      unit_price: roundMoney(r.unit_price),
      unit_cost: roundMoney(r.unit_cost || 0),
      discount_amount: roundMoney(r.discount_amount || 0),
      cgst_rate: Number(r.cgst_rate || 0),
      sgst_rate: Number(r.sgst_rate || 0),
      igst_rate: Number(r.igst_rate || 0),
      ...(r.sku ? { sku_snapshot: r.sku } : {}),
      ...(r.barcode ? { barcode_snapshot: r.barcode } : {}),
      ...(r.product_name ? { product_name_snapshot: r.product_name } : {}),
      ...(r.variant_name ? { variant_name_snapshot: r.variant_name } : {}),
    }));

    if (repItems.length === 0) {
      setError("Scan or add at least one replacement item in the Replacement Cart.");
      return;
    }

    if (targetStatus === SALES_EXCHANGE_STATUSES.POSTED && !activeSession?.id) {
      setError("An open POS cashier shift is required to post a live exchange.");
      return;
    }

    let paymentsPayload = [];
    let refundsPayload = [];

    if (targetStatus === SALES_EXCHANGE_STATUSES.POSTED) {
      if (isCustomerPays) {
        const combinedSplits = [...paymentSplits];
        if (activeSettleMethod) {
          const pendingAmt =
            tenderAmt !== ""
              ? roundMoney(tenderAmt)
              : combinedSplits.length === 0
              ? absDiff
              : 0;
          if (pendingAmt > 0) {
            if (
              activeSettleMethod.method_type === "customer_credit" &&
              !hasRegisteredCustomer
            ) {
              setError("Customer Credit requires a registered customer on the bill.");
              return;
            }
            if (activeSettleMethod.requires_reference && !tenderRef.trim()) {
              setError(`${activeSettleMethod.method_name} requires a UTR / Transaction Ref #.`);
              return;
            }
            combinedSplits.push({
              payment_method_id: String(activeSettleMethod.id),
              amount: pendingAmt,
              reference_number: tenderRef.trim(),
            });
          }
        }

        // Cap recorded payments at exact netDiff (excess cash returned as change)
        let budget = absDiff;
        for (const p of combinedSplits) {
          if (budget <= 0) break;
          const alloc = Math.min(budget, Number(p.amount || 0));
          if (alloc > 0) {
            paymentsPayload.push({
              payment_method_id: Number(p.payment_method_id),
              amount: roundMoney(alloc),
              ...(p.reference_number ? { reference_number: p.reference_number } : {}),
            });
            budget = roundMoney(budget - alloc);
          }
        }
      } else if (
        isCustomerReceives &&
        effectiveDifferenceSettlement !== EXCHANGE_DIFFERENCE_SETTLEMENTS.CUSTOMER_CREDIT
      ) {
        const combinedRefunds = [...paymentSplits];
        if (activeSettleMethod) {
          const pendingAmt =
            tenderAmt !== ""
              ? roundMoney(tenderAmt)
              : combinedRefunds.length === 0
              ? absDiff
              : 0;
          if (pendingAmt > 0) {
            if (activeSettleMethod.requires_reference && !tenderRef.trim()) {
              setError(`${activeSettleMethod.method_name} refund requires a UTR / Ref #.`);
              return;
            }
            combinedRefunds.push({
              payment_method_id: String(activeSettleMethod.id),
              amount: pendingAmt,
              reference_number: tenderRef.trim(),
            });
          }
        }

        const sumRef = combinedRefunds.reduce((s, r) => s + Number(r.amount || 0), 0);
        if (sumRef > absDiff + 0.01) {
          setError(
            `Refund payout (${formatCurrency(sumRef)}) exceeds refundable credit (${formatCurrency(
              absDiff
            )}).`
          );
          return;
        }
        refundsPayload = combinedRefunds.map((r) => ({
          payment_method_id: Number(r.payment_method_id),
          refund_amount: roundMoney(r.amount),
          ...(r.reference_number ? { reference_number: r.reference_number } : {}),
        }));
      }
    }

    const payload = {
      ...(saleCompanyId ? { company_id: Number(saleCompanyId) } : {}),
      original_sale_id: Number(selectedSale.id),
      ...(effectiveLocationId ? { stock_location_id: Number(effectiveLocationId) } : {}),
      ...(activeSession?.id ? { pos_session_id: Number(activeSession.id) } : {}),
      ...(selectedSale?.pos_register_id
        ? { pos_register_id: Number(selectedSale.pos_register_id) }
        : {}),
      return_reason: returnReason,
      return_items: retItems,
      replacement_items: repItems,
      bill_discount_amount: roundMoney(replacementCalc.totals.bill_discount_amount),
      round_off: roundMoney(replacementCalc.totals.round_off),
      difference_settlement: effectiveDifferenceSettlement,
      status: targetStatus,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(paymentsPayload.length > 0 ? { payments: paymentsPayload } : {}),
      ...(refundsPayload.length > 0 ? { refunds: refundsPayload } : {}),
    };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <>
      <div className="px-6 py-4 bg-base-200/60 border-b border-base-300 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-emerald-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-600">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-base-content">
              Sales Exchange & Swap Billing Desk
            </h3>
            <p className="text-xs text-base-content/60">
              Scan returned items, scan & add replacement garments with GST math & settle net balance
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-2 rounded-xl hover:bg-base-300/60 text-base-content/70 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Top Bar: Original Bill Lookup / Selection + Register Context */}
          <div className="rounded-2xl border border-base-300 bg-base-200/35 p-4 space-y-3">
            {!sourceSale?.id ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                {canSelectCompany && (
                  <div className="md:col-span-3">
                    <CompanySelect
                      value={companyId}
                      onChange={(val) => {
                        setCompanyId(val);
                        setSelectedSaleId("");
                        setManualSale(null);
                        setReplacements([]);
                        resetForSale(null);
                      }}
                    />
                  </div>
                )}

                <div className={canSelectCompany ? "md:col-span-5" : "md:col-span-6"}>
                  <FormSelect
                    label="Original Posted Bill *"
                    value={selectedSaleId}
                    onChange={(val) => {
                      const picked = postedSales.find((s) => String(s.id) === String(val));
                      setManualSale(picked || null);
                      setSelectedSaleId(val);
                      resetForSale(picked);
                    }}
                    options={postedSales.map((s) => ({
                      value: String(s.id),
                      label: `${s.sale_number}${s.invoice_number ? ` / ${s.invoice_number}` : ""} • ${
                        s.customer_name_snapshot || "Walk-in"
                      } (${formatCurrency(s.grand_total)})`,
                    }))}
                    placeholder="Select bill to exchange against..."
                    searchable
                    size="sm"
                  />
                </div>

                <div className={canSelectCompany ? "md:col-span-4" : "md:col-span-6"}>
                  <label className="block text-[11px] font-bold text-base-content/75 mb-1">
                    Scan Receipt Barcode or Bill #
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={billLookupInput}
                      onChange={(e) => setBillLookupInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleBillLookup();
                        }
                      }}
                      placeholder="SALE-2026-... or INV-..."
                      className="flex-1 h-9 px-3 rounded-xl bg-base-100 border border-base-300 focus:border-primary text-xs font-mono outline-none"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={Search}
                      loading={lookupBusy}
                      onClick={handleBillLookup}
                    >
                      Lookup
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className={POS_CODE_BADGE_CLASS}>
                    {selectedSale?.sale_number || sourceSale.sale_number}
                  </span>
                  {(selectedSale?.invoice_number || sourceSale.invoice_number) && (
                    <span className="font-mono text-xs font-bold text-indigo-600">
                      {selectedSale?.invoice_number || sourceSale.invoice_number}
                    </span>
                  )}
                  <PosStatusBadge status={selectedSale?.status || sourceSale.status} />
                  <span className="text-xs font-bold text-base-content flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-base-content/50" />
                    {selectedSale?.customer_name_snapshot ||
                      sourceSale.customer_name_snapshot ||
                      "Walk-in Customer"}
                  </span>
                </div>
                <div className="text-xs font-extrabold tabular-nums">
                  Original Bill:{" "}
                  <span className="text-primary">
                    {formatCurrency(selectedSale?.grand_total ?? sourceSale.grand_total)}
                  </span>
                </div>
              </div>
            )}

            {/* Counter / Stock Location / Shift / Pricing Tier / Tax Mode Strip */}
            {selectedSale && (
              <div className="pt-3 border-t border-base-300/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                <div className="lg:col-span-3 min-w-0 space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 flex items-center gap-1 leading-4 truncate">
                    <MapPin className="w-3 h-3 text-primary shrink-0" /> Stock Location
                  </label>
                  <FormSelect
                    required
                    searchable={locationOptions.length > 5}
                    size="sm"
                    minMenuWidth={220}
                    value={effectiveLocationId}
                    onChange={setStockLocationId}
                    options={locationOptions}
                    placeholder="Select location..."
                  />
                </div>

                <div className="lg:col-span-3 min-w-0 space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 flex items-center gap-1 leading-4 truncate">
                    <Clock className="w-3 h-3 text-emerald-600 shrink-0" /> Cashier Shift
                  </label>
                  <FormSelect
                    required
                    searchable={sessionOptions.length > 5}
                    size="sm"
                    minMenuWidth={220}
                    value={activeSession?.id ? String(activeSession.id) : ""}
                    onChange={setPosSessionId}
                    options={sessionOptions}
                    placeholder="No Open Shift Active"
                    disabled={sessionOptions.length === 0}
                  />
                </div>

                <div className="lg:col-span-3 min-w-0 space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
                    Replacement Pricing Tier
                  </label>
                  <FormSelect
                    required
                    searchable={false}
                    size="sm"
                    minMenuWidth={220}
                    value={priceType}
                    onChange={setPriceType}
                    options={POS_PRICE_TIER_OPTIONS}
                  />
                </div>

                <div className="lg:col-span-3 min-w-0 space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
                    GST Tax Mode
                  </label>
                  <div className="flex items-center justify-between gap-2 px-2.5 rounded-xl bg-base-100 border border-slate-200/90 dark:border-base-300 h-9 shadow-2xs">
                    <span className="text-[11px] font-bold text-base-content/60">Mode:</span>
                    <SlidingTabs
                      variant="pill"
                      size="xs"
                      activeTab={isIgst ? "igst" : "gst"}
                      onChange={(val) => setIgstOverride(val === "igst")}
                      tabs={[
                        { id: "gst", label: "CGST+SGST" },
                        { id: "igst", label: "IGST" },
                      ]}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {!selectedSaleId ? (
            <div className="p-10 rounded-3xl border border-dashed border-base-300 text-center text-xs text-base-content/55">
              Select an existing invoice or scan a receipt barcode above to start item exchange & replacement billing.
            </div>
          ) : (
            <>
              {/* Split Workspace: 1. Returned Pieces (Left) & 2. Replacement POS Billing (Right) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN: 1. RETURNED ITEMS (WITH SCANNER) */}
                <div className="xl:col-span-6 space-y-3.5">
                  <div className="rounded-2xl border border-rose-500/25 bg-base-100 p-4 space-y-3 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-600 flex items-center gap-1.5">
                          1. Returned Items (Credit In)
                        </h4>
                        <p className="text-[11px] text-base-content/55">
                          {selectedSale?.customer_name_snapshot || "Walk-in"} •{" "}
                          {selectedSale?.sale_date ? formatDateTime(selectedSale.sale_date) : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-rose-600 tabular-nums">
                          Credit: {formatCurrency(returnedAmount)}
                        </span>
                        {returnCalc.totals.item_count > 0 && (
                          <button
                            type="button"
                            onClick={() => setReturnEdits({})}
                            className="text-[11px] font-bold text-base-content/60 hover:text-rose-600 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Scan Returned Garment Barcode Input */}
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 shrink-0">
                        <ScanBarcode className="w-4 h-4" />
                      </div>
                      <input
                        ref={returnScanInputRef}
                        type="text"
                        value={returnScanQuery}
                        onChange={(e) => setReturnScanQuery(e.target.value)}
                        onKeyDown={handleReturnScanKeyDown}
                        placeholder="Scan returned garment barcode or SKU (Enter for +1)..."
                        className="flex-1 h-9 px-3 rounded-xl bg-base-200/50 border border-slate-200/90 dark:border-base-300 focus:border-rose-500 text-xs font-semibold outline-none"
                      />
                      {(returnScanBusy || fetchingFullSale) && (
                        <Loader2 className="w-4 h-4 animate-spin text-rose-600 shrink-0" />
                      )}
                    </div>

                    {/* Reason Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                      <div className="min-w-0 space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
                          Exchange / Return Reason
                        </label>
                        <FormSelect
                          required
                          searchable={false}
                          size="sm"
                          minMenuWidth={220}
                          value={returnReason}
                          onChange={setReturnReason}
                          options={SALES_RETURN_REASON_OPTIONS}
                        />
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
                          Return Summary
                        </span>
                        <div className="w-full h-9 px-3 rounded-xl bg-base-200/50 border border-slate-200/90 dark:border-base-300 text-xs flex items-center justify-between tabular-nums">
                          <span className="text-base-content/60">Selected:</span>
                          <span className="font-extrabold text-rose-600">
                            {returnCalc.totals.item_count} SKUs •{" "}
                            {formatQty(returnCalc.totals.total_quantity)} pcs
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Original Bill Lines */}
                    <div className="divide-y divide-base-200 rounded-xl border border-base-200 max-h-96 overflow-y-auto">
                      {fetchingFullSale && saleItems.length === 0 ? (
                        <div className="p-6 text-center text-xs text-base-content/55 flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading bill items...
                        </div>
                      ) : visibleReturnLines.length === 0 ? (
                        <div className="p-6 text-center text-xs text-base-content/55">
                          No matching items on bill.
                        </div>
                      ) : (
                        visibleReturnLines.map((it) => {
                          const imgUrl = resolvePrimaryImage(it);
                          const isReturning = it.return_qty > 0;
                          const isExhausted = it.remaining_qty <= 0;
                          const isHighlighted = String(lastScannedReturnId) === String(it.id);

                          return (
                            <div
                              key={it.id}
                              className={`p-3 space-y-2 transition-colors ${
                                isHighlighted
                                  ? "bg-rose-500/10 ring-1 ring-inset ring-rose-500/35"
                                  : isReturning
                                  ? "bg-rose-500/[0.03]"
                                  : isExhausted
                                  ? "opacity-55 bg-base-200/20"
                                  : ""
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <PosPrimaryImage
                                    src={imgUrl}
                                    alt={it.product_name_snapshot}
                                    size="xs"
                                  />
                                  <div className="min-w-0">
                                    <div className="font-extrabold text-xs text-base-content truncate flex items-center gap-1.5">
                                      <span>{it.product_name_snapshot}</span>
                                      {isHighlighted && (
                                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold">
                                          SCANNED
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10px] text-base-content/60 flex items-center gap-1.5 flex-wrap mt-0.5">
                                      {it.variant_name_snapshot && (
                                        <span>{it.variant_name_snapshot}</span>
                                      )}
                                      {it.sku_snapshot && (
                                        <span className="font-mono px-1 py-0.5 rounded bg-base-200">
                                          {it.sku_snapshot}
                                        </span>
                                      )}
                                      {it.barcode_snapshot && (
                                        <span className="font-mono px-1 py-0.5 rounded bg-indigo-500/10 text-indigo-700">
                                          {it.barcode_snapshot}
                                        </span>
                                      )}
                                      <span className="text-indigo-600 font-semibold">
                                        GST {it.gst_rate}%
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-base-content/60 mt-0.5 tabular-nums">
                                      Rate: {formatCurrency(it.unit_price)} • Sold:{" "}
                                      {formatQty(it.orig_qty)} • Returnable:{" "}
                                      <strong className="text-emerald-600">
                                        {formatQty(it.remaining_qty)}
                                      </strong>
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right shrink-0 tabular-nums">
                                  {isReturning ? (
                                    <div className="text-xs font-black text-rose-600">
                                      -{formatCurrency(it.return_line_total)}
                                    </div>
                                  ) : (
                                    <div className="text-[11px] text-base-content/55">
                                      {formatCurrency(it.line_total)}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {!isExhausted && (
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                                  <div className="sm:col-span-5 min-w-0 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 min-w-0">
                                      <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 leading-4 truncate">
                                        Return Qty ({it.unit_code || "QTY"})
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setReturnEdits((prev) => ({
                                            ...prev,
                                            [it.id]: {
                                              qty: String(it.remaining_qty),
                                              disposition:
                                                prev[it.id]?.disposition ||
                                                STOCK_DISPOSITIONS.RESALABLE,
                                            },
                                          }))
                                        }
                                        className="px-2 py-0.5 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 text-[10px] font-extrabold leading-3 cursor-pointer shrink-0 transition-colors"
                                        title="Fill max returnable qty"
                                      >
                                        Max: {formatQty(it.remaining_qty)}
                                      </button>
                                    </div>
                                    <StockNumberInput
                                      stepper
                                      min={0}
                                      max={it.remaining_qty}
                                      size="sm"
                                      value={returnEdits[it.id]?.qty ?? ""}
                                      onChange={(val) => {
                                        const capped =
                                          val === ""
                                            ? ""
                                            : String(
                                                Math.min(it.remaining_qty, Math.max(0, Number(val || 0)))
                                              );
                                        setReturnEdits((prev) => ({
                                          ...prev,
                                          [it.id]: {
                                            qty: capped,
                                            disposition:
                                              prev[it.id]?.disposition ||
                                              STOCK_DISPOSITIONS.RESALABLE,
                                          },
                                        }));
                                      }}
                                    />
                                  </div>

                                  <div className="sm:col-span-7 min-w-0 space-y-1.5">
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
                                      Disposition / Condition
                                    </label>
                                    <FormSelect
                                      required
                                      searchable={false}
                                      size="sm"
                                      minMenuWidth={230}
                                      value={
                                        returnEdits[it.id]?.disposition ||
                                        STOCK_DISPOSITIONS.RESALABLE
                                      }
                                      onChange={(val) =>
                                        setReturnEdits((prev) => ({
                                          ...prev,
                                          [it.id]: {
                                            qty: prev[it.id]?.qty ?? "",
                                            disposition: val,
                                          },
                                        }))
                                      }
                                      options={STOCK_DISPOSITION_OPTIONS}
                                    />
                                  </div>
                                </div>
                              )}

                              {isReturning && (
                                <div className="px-2.5 py-1 rounded-lg bg-base-200/50 text-[10px] flex flex-wrap items-center justify-between gap-2 text-base-content/70 tabular-nums">
                                  <span>
                                    Taxable: {formatCurrency(it.return_taxable_amount)} • GST Rev:{" "}
                                    {formatCurrency(it.return_tax_amount)}
                                  </span>
                                  <span className="font-bold text-rose-600">
                                    Line Credit: {formatCurrency(it.return_line_total)}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: 2. REPLACEMENT ITEMS (SCAN & ADD LIKE POS BILLING) */}
                <div className="xl:col-span-6 space-y-3.5">
                  <div className="rounded-2xl border border-emerald-500/25 bg-base-100 p-4 space-y-3 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                          2. Replacement Items (New Billing Out)
                        </h4>
                        <p className="text-[11px] text-base-content/55">
                          Scan barcode, type SKU or search product to add new exchange items
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-emerald-700 tabular-nums">
                          Bill: {formatCurrency(replacementAmount)}
                        </span>
                        {replacements.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setReplacements([])}
                            className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                          >
                            Clear Cart
                          </button>
                        )}
                      </div>
                    </div>

                    {/* POS Catalog Scanner Bar */}
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-700 shrink-0">
                        <ScanBarcode className="w-4 h-4" />
                      </div>
                      <input
                        ref={repScanInputRef}
                        type="text"
                        value={repScanQuery}
                        onChange={(e) => setRepScanQuery(e.target.value)}
                        onKeyDown={handleReplacementScanKeyDown}
                        placeholder="Scan replacement barcode, type SKU or search garment (Enter to quick-add)..."
                        className="flex-1 h-9 px-3 rounded-xl bg-base-200/50 border border-slate-200/90 dark:border-base-300 focus:border-emerald-500 text-xs font-semibold outline-none"
                      />
                      {catalogBusy && (
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
                      )}
                    </div>

                    {/* Live Catalog Lookup Grid */}
                    {repScanQuery.trim().length > 0 && (
                      <div className="p-2.5 rounded-xl border border-base-300 bg-base-200/35">
                        {catalogHits.length === 0 && !catalogBusy ? (
                          <p className="text-xs text-base-content/55 py-1.5 text-center">
                            No matching products or barcodes found for &ldquo;{repScanQuery}&rdquo;.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                            {catalogHits.map((hit) => {
                              const opt = formatCatalogOption(hit);
                              const img = resolvePrimaryImage(hit);
                              return (
                                <button
                                  key={hit.variant_id}
                                  type="button"
                                  onClick={() => addReplacementItem(hit)}
                                  className="text-left p-2.5 rounded-xl border border-base-300 bg-base-100 hover:border-emerald-500 hover:bg-emerald-500/5 transition-all cursor-pointer flex items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <PosPrimaryImage src={img} alt={opt.label} size="xs" />
                                    <div className="min-w-0">
                                      <div className="text-xs font-extrabold text-base-content truncate">
                                        {opt.label}
                                      </div>
                                      <div className="text-[10px] font-mono text-base-content/60 truncate">
                                        {hit.sku || hit.variant_code || `#${hit.variant_id}`}
                                        {hit.barcode ? ` • ${hit.barcode}` : ""}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0 tabular-nums">
                                    <div className="text-xs font-black text-emerald-700">
                                      {formatCurrency(hit.selling_price ?? hit.mrp ?? 0)}
                                    </div>
                                    <div
                                      className={`text-[10px] font-bold ${
                                        Number(hit.available_quantity || 0) > 0
                                          ? "text-emerald-600"
                                          : "text-rose-500"
                                      }`}
                                    >
                                      Avail: {formatQty(hit.available_quantity ?? 0)}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Replacement Cart Items */}
                    {replacementCalc.lines.length === 0 ? (
                      <div className="p-8 rounded-xl border border-dashed border-base-300 text-center">
                        <ScanBarcode className="w-8 h-8 text-base-content/25 mx-auto mb-1.5" />
                        <p className="text-xs font-bold text-base-content">
                          Replacement cart is empty
                        </p>
                        <p className="text-[11px] text-base-content/55 mt-0.5">
                          Scan or search a replacement product barcode above to add items.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-base-200 rounded-xl border border-base-200 max-h-80 overflow-y-auto">
                        {replacementCalc.lines.map((rep, idx) => {
                          const repGst =
                            Number(rep.cgst_rate || 0) +
                            Number(rep.sgst_rate || 0) +
                            Number(rep.igst_rate || 0);
                          const repTaxAmt = roundMoney(
                            rep.cgst_amount + rep.sgst_amount + rep.igst_amount
                          );
                          const repImg = resolvePrimaryImage(rep);

                          return (
                            <div key={rep.key} className="p-3 space-y-2.5 bg-base-100">
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <PosPrimaryImage src={repImg} alt={rep.product_name} size="xs" />
                                  <div className="min-w-0">
                                    <div className="text-xs font-extrabold text-base-content truncate">
                                      {rep.product_name}
                                    </div>
                                    <div className="text-[10px] text-base-content/60 flex items-center gap-1.5 flex-wrap mt-0.5">
                                      {rep.variant_name && <span>{rep.variant_name}</span>}
                                      {rep.sku && (
                                        <span className="font-mono px-1 py-0.5 rounded bg-base-200">
                                          {rep.sku}
                                        </span>
                                      )}
                                      {rep.barcode && (
                                        <span className="font-mono px-1 py-0.5 rounded bg-emerald-500/10 text-emerald-700">
                                          {rep.barcode}
                                        </span>
                                      )}
                                      <span className="font-semibold text-indigo-600">
                                        GST: {Number(repGst.toFixed(2))}%
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-xs font-black text-emerald-700 tabular-nums">
                                    {formatCurrency(rep.line_total)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReplacements((p) => p.filter((x) => x.key !== rep.key))
                                    }
                                    className="p-1 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                                    aria-label="Remove Replacement Item"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                                <div className="sm:col-span-4 min-w-0">
                                  <StockNumberInput
                                    label={`Qty (${rep.unit_code || "QTY"})`}
                                    stepper
                                    min={0.001}
                                    size="sm"
                                    value={rep.quantity}
                                    onChange={(val) =>
                                      setReplacements((p) =>
                                        p.map((x, i) =>
                                          i === idx || x.key === rep.key ? { ...x, quantity: val } : x
                                        )
                                      )
                                    }
                                  />
                                </div>
                                <div className="sm:col-span-4 min-w-0">
                                  <StockNumberInput
                                    label="Unit Rate"
                                    prefix="₹"
                                    min={0}
                                    step="0.01"
                                    size="sm"
                                    value={rep.unit_price}
                                    onChange={(val) =>
                                      setReplacements((p) =>
                                        p.map((x, i) =>
                                          i === idx || x.key === rep.key ? { ...x, unit_price: val } : x
                                        )
                                      )
                                    }
                                  />
                                </div>
                                <div className="sm:col-span-4 min-w-0">
                                  <StockNumberInput
                                    label="Line Disc"
                                    prefix="₹"
                                    min={0}
                                    step="0.01"
                                    size="sm"
                                    value={rep.discount_amount}
                                    onChange={(val) =>
                                      setReplacements((p) =>
                                        p.map((x, i) =>
                                          i === idx || x.key === rep.key
                                            ? { ...x, discount_amount: val }
                                            : x
                                        )
                                      )
                                    }
                                  />
                                </div>
                              </div>

                              <div className="px-2.5 py-1 rounded-lg bg-base-200/50 text-[10px] flex flex-wrap items-center justify-between gap-2 text-base-content/70 tabular-nums">
                                <span>
                                  Taxable: {formatCurrency(rep.taxable_amount)} • GST (
                                  {isIgst ? "IGST" : "CGST+SGST"}): {formatCurrency(repTaxAmt)}
                                </span>
                                <span className="font-bold text-emerald-700">
                                  Line Total: {formatCurrency(rep.line_total)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Replacement Extra Discount & Round Off */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end pt-1">
                      <StockNumberInput
                        label="Extra Replacement Disc"
                        prefix="₹"
                        min={0}
                        step="0.01"
                        size="sm"
                        value={billDiscount}
                        onChange={setBillDiscount}
                      />
                      <label className="flex items-center gap-2 px-3 rounded-xl border border-slate-200/90 dark:border-base-300 bg-base-200/35 cursor-pointer h-9 shadow-2xs">
                        <input
                          type="checkbox"
                          checked={autoRoundOff}
                          onChange={(e) => setAutoRoundOff(e.target.checked)}
                          className="checkbox checkbox-primary checkbox-xs"
                        />
                        <span className="text-xs font-bold">Auto Round Off</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. COMPLETE BILL CALCULATION & NET SETTLEMENT PANEL */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Bill Breakdown Math */}
                <div className="lg:col-span-6 rounded-2xl border border-base-300 bg-base-200/35 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
                      <ArrowDownUp className="w-3.5 h-3.5 text-primary" /> Exchange Bill Calculation
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        isCustomerPays
                          ? "bg-indigo-500/15 text-indigo-700"
                          : isCustomerReceives
                          ? "bg-amber-500/15 text-amber-700"
                          : "bg-emerald-500/15 text-emerald-700"
                      }`}
                    >
                      {isCustomerPays
                        ? "Customer Pays Upgrade Diff"
                        : isCustomerReceives
                        ? "Customer Receives Refund / Credit"
                        : "Even Value Swap"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {/* Returned Breakdown */}
                    <div className="p-3 rounded-xl bg-base-100 border border-rose-500/20 space-y-1">
                      <div className="text-[11px] font-extrabold uppercase text-rose-600 mb-1">
                        Returned Credit Breakdown
                      </div>
                      <div className="flex justify-between text-base-content/65">
                        <span>Gross ({formatQty(returnCalc.totals.total_quantity)} pcs)</span>
                        <span className="tabular-nums">{formatCurrency(returnCalc.totals.subtotal)}</span>
                      </div>
                      {returnCalc.totals.discount_amount > 0 && (
                        <div className="flex justify-between text-amber-700">
                          <span>Disc Reversed</span>
                          <span className="tabular-nums">
                            -{formatCurrency(returnCalc.totals.discount_amount)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-base-content/65">
                        <span>Taxable Credit</span>
                        <span className="tabular-nums">
                          {formatCurrency(returnCalc.totals.taxable_amount)}
                        </span>
                      </div>
                      <div className="flex justify-between text-base-content/65">
                        <span>GST Reversed</span>
                        <span className="tabular-nums">
                          {formatCurrency(returnCalc.totals.tax_amount)}
                        </span>
                      </div>
                      <div className="pt-1.5 border-t border-base-200 flex justify-between font-black text-rose-600">
                        <span>Returned Credit</span>
                        <span className="tabular-nums">{formatCurrency(returnedAmount)}</span>
                      </div>
                    </div>

                    {/* Replacement Breakdown */}
                    <div className="p-3 rounded-xl bg-base-100 border border-emerald-500/20 space-y-1">
                      <div className="text-[11px] font-extrabold uppercase text-emerald-700 mb-1">
                        Replacement Bill Breakdown
                      </div>
                      <div className="flex justify-between text-base-content/65">
                        <span>Gross ({formatQty(replacementCalc.totals.total_quantity)} pcs)</span>
                        <span className="tabular-nums">
                          {formatCurrency(replacementCalc.totals.subtotal)}
                        </span>
                      </div>
                      {replacementCalc.totals.item_discount_amount > 0 && (
                        <div className="flex justify-between text-amber-700">
                          <span>Item Discounts</span>
                          <span className="tabular-nums">
                            -{formatCurrency(replacementCalc.totals.item_discount_amount)}
                          </span>
                        </div>
                      )}
                      {replacementCalc.totals.bill_discount_amount > 0 && (
                        <div className="flex justify-between text-amber-700">
                          <span>Extra Bill Disc</span>
                          <span className="tabular-nums">
                            -{formatCurrency(replacementCalc.totals.bill_discount_amount)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-base-content/65">
                        <span>Taxable Value</span>
                        <span className="tabular-nums">
                          {formatCurrency(replacementCalc.totals.taxable_amount)}
                        </span>
                      </div>
                      <div className="flex justify-between text-base-content/65">
                        <span>GST ({isIgst ? "IGST" : "CGST+SGST"})</span>
                        <span className="tabular-nums">
                          {formatCurrency(replacementCalc.totals.total_tax)}
                        </span>
                      </div>
                      {replacementCalc.totals.round_off !== 0 && (
                        <div className="flex justify-between text-base-content/60">
                          <span>Round Off</span>
                          <span className="tabular-nums">
                            {formatCurrency(replacementCalc.totals.round_off)}
                          </span>
                        </div>
                      )}
                      <div className="pt-1.5 border-t border-base-200 flex justify-between font-black text-emerald-700">
                        <span>Replacement Total</span>
                        <span className="tabular-nums">{formatCurrency(replacementAmount)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Final Net Payable / Refundable Strip */}
                  <div
                    className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                      isCustomerPays
                        ? "bg-indigo-500/10 border-indigo-500/30"
                        : isCustomerReceives
                        ? "bg-amber-500/10 border-amber-500/30"
                        : "bg-emerald-500/10 border-emerald-500/30"
                    }`}
                  >
                    <div className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-2">
                      <span>Replacement</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>Net Balance ({replacementAmount.toFixed(2)} - {returnedAmount.toFixed(2)})</span>
                    </div>
                    <div
                      className={`text-2xl font-black tabular-nums ${
                        isCustomerPays
                          ? "text-indigo-700"
                          : isCustomerReceives
                          ? "text-amber-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {isCustomerPays
                        ? `+${formatCurrency(absDiff)} Collect`
                        : isCustomerReceives
                        ? `-${formatCurrency(absDiff)} Refund`
                        : "₹0.00 Even"}
                    </div>
                  </div>
                </div>

                {/* Settlement Payment / Refund Panel */}
                <div className="lg:col-span-6 rounded-2xl border border-base-300 bg-base-100 p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center gap-2 p-2 rounded-xl border border-base-300 bg-base-200/30 cursor-pointer">
                        <input
                          type="radio"
                          name="exchangeTargetStatus"
                          checked={targetStatus === SALES_EXCHANGE_STATUSES.POSTED}
                          onChange={() => setTargetStatus(SALES_EXCHANGE_STATUSES.POSTED)}
                          className="radio radio-primary radio-xs"
                        />
                        <span className="text-[11px] font-bold">Post Exchange Now</span>
                      </label>
                      <label className="flex items-center gap-2 p-2 rounded-xl border border-base-300 bg-base-200/30 cursor-pointer">
                        <input
                          type="radio"
                          name="exchangeTargetStatus"
                          checked={targetStatus === SALES_EXCHANGE_STATUSES.DRAFT}
                          onChange={() => setTargetStatus(SALES_EXCHANGE_STATUSES.DRAFT)}
                          className="radio radio-primary radio-xs"
                        />
                        <span className="text-[11px] font-bold">Save as Draft</span>
                      </label>
                    </div>

                    {isCustomerReceives && (
                      <div className="flex items-center gap-2 min-w-[230px]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 shrink-0">
                          Credit:
                        </span>
                        <div className="flex-1 min-w-0">
                          <FormSelect
                            required
                            searchable={false}
                            size="sm"
                            minMenuWidth={220}
                            value={effectiveDifferenceSettlement}
                            onChange={setDifferenceSettlement}
                            options={[
                              { value: EXCHANGE_DIFFERENCE_SETTLEMENTS.AUTO, label: "Auto Settle" },
                              {
                                value: EXCHANGE_DIFFERENCE_SETTLEMENTS.REFUND,
                                label: "Pay Cash/Bank Refund",
                              },
                              ...(hasRegisteredCustomer
                                ? [
                                    {
                                      value: EXCHANGE_DIFFERENCE_SETTLEMENTS.CUSTOMER_CREDIT,
                                      label: "Credit Customer Ledger",
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {targetStatus === SALES_EXCHANGE_STATUSES.POSTED &&
                  (isCustomerPays ||
                    (isCustomerReceives &&
                      effectiveDifferenceSettlement !==
                        EXCHANGE_DIFFERENCE_SETTLEMENTS.CUSTOMER_CREDIT)) ? (
                    <>
                      <PaymentModeSelector
                        label={
                          isCustomerPays
                            ? `Collect Balance Payment (${formatCurrency(absDiff)})`
                            : `Pay Customer Refund (${formatCurrency(absDiff)})`
                        }
                        compact
                        methods={availableMethodsForSettlement}
                        selectedId={activeSettleMethod?.id ? String(activeSettleMethod.id) : ""}
                        disabledCustomerCredit={!hasRegisteredCustomer}
                        onSelect={(m) => {
                          setPayMethodId(String(m.id));
                          setTenderRef("");
                        }}
                      />

                      {activeSettleMethod && (
                        <div className="space-y-2">
                          <div
                            className={`grid gap-2 items-end ${
                              activeSettleMethod.requires_reference
                                ? "grid-cols-1 sm:grid-cols-12"
                                : "grid-cols-12"
                            }`}
                          >
                            <div
                              className={
                                activeSettleMethod.requires_reference
                                  ? "sm:col-span-5 min-w-0"
                                  : "col-span-8 min-w-0"
                              }
                            >
                              <StockNumberInput
                                label={isCustomerPays ? "Tendered Amount" : "Refund Amount"}
                                prefix="₹"
                                min={0}
                                step="0.01"
                                size="sm"
                                placeholder={
                                  remainingAfterSplits > 0
                                    ? `Auto (${formatQty(remainingAfterSplits)})`
                                    : "0.00"
                                }
                                value={tenderAmt}
                                onChange={setTenderAmt}
                              />
                            </div>
                            {activeSettleMethod.requires_reference && (
                              <div className="sm:col-span-5 min-w-0">
                                <StockTextInput
                                  label="UTR / Reference #"
                                  required
                                  size="sm"
                                  value={tenderRef}
                                  onChange={setTenderRef}
                                  placeholder="Txn / Approval #..."
                                />
                              </div>
                            )}
                            <div
                              className={
                                activeSettleMethod.requires_reference
                                  ? "sm:col-span-2 min-w-0"
                                  : "col-span-4 min-w-0"
                              }
                            >
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                icon={Plus}
                                className="w-full h-9"
                                onClick={handleAddSettlementSplit}
                              >
                                Split
                              </Button>
                            </div>
                          </div>

                          {paymentSplits.length > 0 && (
                            <div className="space-y-1">
                              {paymentSplits.map((sp, i) => (
                                <div
                                  key={sp.key}
                                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-base-200/60 text-xs"
                                >
                                  <div>
                                    <span className="font-bold">{sp.method_name}</span>
                                    {sp.reference_number && (
                                      <span className="font-mono text-[10px] text-base-content/60 ml-2">
                                        {sp.reference_number}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-black text-primary tabular-nums">
                                      {formatCurrency(sp.amount)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPaymentSplits((p) => p.filter((_, idx) => idx !== i))
                                      }
                                      className="p-1 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-base-200/45 text-[11px] tabular-nums">
                            <span>
                              Tendered: <strong>{formatCurrency(effectiveTendered)}</strong>
                            </span>
                            {balanceRemaining > 0 && (
                              <span className="text-rose-600 font-bold">
                                Short: {formatCurrency(balanceRemaining)}
                              </span>
                            )}
                            {changeToReturn > 0 && (
                              <span className="text-emerald-600 font-bold">
                                Cash Change: {formatCurrency(changeToReturn)}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  ) : isCustomerReceives ? (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 font-semibold">
                      Remaining difference of <strong>{formatCurrency(absDiff)}</strong> will be
                      credited to the customer&apos;s store ledger automatically.
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 font-semibold">
                      {targetStatus === SALES_EXCHANGE_STATUSES.DRAFT
                        ? "Saving as draft — no stock movement or settlement tenders will be posted yet."
                        : "Even value exchange (₹0.00 difference) — ready to post swap immediately."}
                    </div>
                  )}

                  <StockTextInput
                    label="Exchange Notes / Remarks"
                    size="xs"
                    value={notes}
                    onChange={setNotes}
                    placeholder="Optional garment size/color swap notes..."
                  />
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-base-300 bg-base-100 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-base-content/65">
            {returnCalc.totals.item_count > 0 && replacementCalc.lines.length > 0 ? (
              <span>
                Return <strong>{formatCurrency(returnedAmount)}</strong> → New Bill{" "}
                <strong>{formatCurrency(replacementAmount)}</strong> •{" "}
                <strong
                  className={
                    isCustomerPays
                      ? "text-indigo-700"
                      : isCustomerReceives
                      ? "text-amber-700"
                      : "text-emerald-700"
                  }
                >
                  {isCustomerPays
                    ? `Collect ${formatCurrency(absDiff)}`
                    : isCustomerReceives
                    ? `Refund ${formatCurrency(absDiff)}`
                    : "Even ₹0.00"}
                </strong>
              </span>
            ) : (
              <span>Scan returned piece(s) and add replacement item(s) to settle exchange</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={CheckCircle2}
              loading={saving}
              disabled={
                !selectedSaleId ||
                returnCalc.totals.item_count === 0 ||
                replacementCalc.lines.length === 0
              }
            >
              {targetStatus === SALES_EXCHANGE_STATUSES.POSTED
                ? isCustomerPays
                  ? `Post Exchange (+${formatCurrency(absDiff)})`
                  : isCustomerReceives
                  ? `Post Exchange (-${formatCurrency(absDiff)})`
                  : "Post Even Exchange (₹0)"
                : "Save Exchange Draft"}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}
