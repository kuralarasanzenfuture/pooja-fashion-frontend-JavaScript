import { useState, useMemo, useRef, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  X,
  RotateCcw,
  Search,
  ScanBarcode,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Loader2,
  User,
  MapPin,
  Plus,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { StockNumberInput, StockTextInput } from "../../stock/components/StockFormInput.jsx";
import { useAllStockLocations } from "../../stock/hooks/useStockLocations.js";
import PaymentModeSelector from "./PaymentModeSelector.jsx";
import PosPrimaryImage from "./PosPrimaryImage.jsx";
import PosStatusBadge from "./PosStatusBadge.jsx";
import { useAllPaymentMethods } from "../hooks/usePaymentMethods.js";
import { usePosPrimaryImages } from "../hooks/usePosPrimaryImages.js";
import { useSales, useSale } from "../hooks/useSales.js";
import { getSaleByNumber, lookupPosCatalog } from "../services/saleService.js";
import {
  POS_CODE_BADGE_CLASS,
  SALE_STATUSES,
  SALES_RETURN_REASONS,
  SALES_RETURN_REASON_OPTIONS,
  SALES_RETURN_SETTLEMENT_TYPES,
  SALES_RETURN_SETTLEMENT_LABELS,
  SALES_RETURN_STATUSES,
  STOCK_DISPOSITIONS,
  STOCK_DISPOSITION_OPTIONS,
  computeReturnTotals,
  extractEntity,
  extractList,
  extractPosError,
  findSaleItemForScan,
  formatCurrency,
  formatDateTime,
  formatQty,
  roundMoney,
  roundQty,
} from "../utils/posHelper.js";

let refundSplitUid = 1;

export default function SalesReturnModal(props) {
  const { isOpen = false, sourceSale = null, defaultCompanyId = "", onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );
  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-6xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[94vh] ${cardClasses}`}
      >
        <SalesReturnModalBody
          key={`ret-${sourceSale?.id || "pick"}-${defaultCompanyId || "any"}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SalesReturnModalBody({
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

  const [scanQuery, setScanQuery] = useState("");
  const [scanBusy, setScanBusy] = useState(false);
  const [lastScannedItemId, setLastScannedItemId] = useState(null);
  const scanInputRef = useRef(null);

  const [stockLocationId, setStockLocationId] = useState(
    sourceSale?.stock_location_id ? String(sourceSale.stock_location_id) : ""
  );
  const [returnReason, setReturnReason] = useState(SALES_RETURN_REASONS.WRONG_SIZE);
  const [settlementType, setSettlementType] = useState(SALES_RETURN_SETTLEMENT_TYPES.REFUND);
  const [targetStatus, setTargetStatus] = useState(SALES_RETURN_STATUSES.POSTED);
  const [notes, setNotes] = useState("");

  // { [saleItemId]: { qty: string, disposition: string, remarks: string } }
  const [lineEdits, setLineEdits] = useState({});

  // Quick & Split refund state
  const [refundMethodId, setRefundMethodId] = useState("");
  const [refundAmt, setRefundAmt] = useState("");
  const [refundRef, setRefundRef] = useState("");
  const [refundSplits, setRefundSplits] = useState([]);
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

  const { resolvePrimaryImage } = usePosPrimaryImages(saleCompanyId);

  const { data: locResp } = useAllStockLocations({
    is_active: true,
    ...(saleCompanyId ? { company_id: Number(saleCompanyId) } : {}),
  });
  const locations = useMemo(() => extractList(locResp, ["stock_locations"]), [locResp]);
  const locationOptions = useMemo(
    () =>
      locations.map((loc) => ({
        value: String(loc.id),
        label: `${loc.location_name} (${loc.location_code})`,
      })),
    [locations]
  );
  const effectiveLocationId =
    stockLocationId ||
    (selectedSale?.stock_location_id ? String(selectedSale.stock_location_id) : "") ||
    (locations[0]?.id ? String(locations[0].id) : "");

  const { data: pmResp } = useAllPaymentMethods({
    is_active: true,
    ...(saleCompanyId ? { company_id: Number(saleCompanyId) } : {}),
  });
  const refundMethods = useMemo(
    () =>
      extractList(pmResp, ["payment_methods"]).filter(
        (m) => m.method_type !== "customer_credit"
      ),
    [pmResp]
  );
  const activeRefundMethod = useMemo(
    () =>
      refundMethods.find((m) => String(m.id) === String(refundMethodId)) ||
      refundMethods[0] ||
      null,
    [refundMethods, refundMethodId]
  );

  const hasRegisteredCustomer = Boolean(selectedSale?.customer_id);

  // Focus scanner automatically once a sale bill loads
  useEffect(() => {
    if (selectedSale?.id && saleItems.length > 0) {
      const t = setTimeout(() => scanInputRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [selectedSale?.id, saleItems.length]);

  // Brief highlight clear on scanned row
  useEffect(() => {
    if (!lastScannedItemId) return undefined;
    const t = setTimeout(() => setLastScannedItemId(null), 1600);
    return () => clearTimeout(t);
  }, [lastScannedItemId]);

  // Derived settlement guarantees walk-in bills always use refund without effect setState
  const effectiveSettlementType = hasRegisteredCustomer
    ? settlementType
    : SALES_RETURN_SETTLEMENT_TYPES.REFUND;

  // Exact pro-rata return bill calculation matching backend
  const returnCalc = useMemo(() => computeReturnTotals(saleItems, lineEdits), [saleItems, lineEdits]);
  const estimatedRefundTotal = returnCalc.totals.grand_total;

  // Filtered view of bill lines while typing in the scanner/search bar
  const visibleReturnLines = useMemo(() => {
    const q = scanQuery.trim().toLowerCase();
    if (!q) return returnCalc.lines;
    return returnCalc.lines.filter((it) => {
      const hay = `${it.product_name_snapshot || ""} ${it.variant_name_snapshot || ""} ${
        it.sku_snapshot || ""
      } ${it.barcode_snapshot || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [returnCalc.lines, scanQuery]);

  // Split refund calculations
  const totalAddedSplits = useMemo(
    () =>
      refundSplits.reduce((sum, s) => sum + Math.max(0, Number(s.refund_amount || 0)), 0),
    [refundSplits]
  );
  const remainingRefundAfterSplits = Math.max(
    0,
    roundMoney(estimatedRefundTotal - totalAddedSplits)
  );

  const resetBillState = (saleDoc) => {
    setLineEdits({});
    setScanQuery("");
    setRefundSplits([]);
    setRefundAmt("");
    setRefundRef("");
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
          `Bill ${found.sale_number} has status '${found.status}'. Only posted bills can be returned.`
        );
        return;
      }
      setManualSale(found);
      setSelectedSaleId(String(found.id));
      resetBillState(found);
      toast.success(`Loaded bill ${found.sale_number}`);
    } catch (err) {
      toast.error(extractPosError(err, `Bill '${term}' not found`));
    } finally {
      setLookupBusy(false);
    }
  };

  const incrementReturnQty = (item) => {
    const origQty = roundQty(item.quantity || 0);
    const prevRet = roundQty(item.returned_quantity || 0);
    const maxRet = Math.max(0, roundQty(origQty - prevRet));
    const current = roundQty(lineEdits[item.id]?.qty ?? 0);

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
    setLineEdits((prev) => ({
      ...prev,
      [item.id]: {
        qty: String(nextQty),
        disposition: prev[item.id]?.disposition || STOCK_DISPOSITIONS.RESALABLE,
        remarks: prev[item.id]?.remarks || "",
      },
    }));
    setLastScannedItemId(String(item.id));
    return nextQty;
  };

  const handleReturnScanKeyDown = async (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = scanQuery.trim();
    if (!q || !selectedSale?.id) return;

    // 1. Direct fast match against loaded bill items (barcode_snapshot / sku_snapshot)
    const directMatch = findSaleItemForScan(saleItems, q, [], lineEdits);
    if (directMatch.item) {
      const nextQty = incrementReturnQty(directMatch.item);
      if (nextQty !== false) {
        toast.success(
          `Return +1: ${directMatch.item.product_name_snapshot} (${formatQty(nextQty)} / ${formatQty(
            directMatch.remaining
          )})`
        );
        setScanQuery("");
      }
      scanInputRef.current?.focus();
      return;
    }

    // 2. Fallback: look up barcode/SKU in POS catalog to resolve variant_id cleanly
    if (!saleCompanyId) {
      toast.error(`No item on ${selectedSale.sale_number} matched "${q}"`);
      return;
    }

    setScanBusy(true);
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
      const catalogMatch = findSaleItemForScan(saleItems, q, resolvedIds, lineEdits);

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
        setScanQuery("");
      }
    } catch (err) {
      toast.error(extractPosError(err, "Failed to verify scanned barcode"));
    } finally {
      setScanBusy(false);
      scanInputRef.current?.focus();
    }
  };

  const handleReturnAllRemaining = () => {
    const next = {};
    for (const it of saleItems) {
      const rem = Math.max(0, roundQty(Number(it.quantity || 0) - Number(it.returned_quantity || 0)));
      if (rem > 0) {
        next[it.id] = {
          qty: String(rem),
          disposition: lineEdits[it.id]?.disposition || STOCK_DISPOSITIONS.RESALABLE,
          remarks: lineEdits[it.id]?.remarks || "",
        };
      }
    }
    setLineEdits(next);
  };

  const handleAddRefundSplit = () => {
    if (!activeRefundMethod) {
      toast.error("No refund tender methods available");
      return;
    }
    const amt = Number(
      refundAmt !== "" ? refundAmt : remainingRefundAfterSplits > 0 ? remainingRefundAfterSplits : 0
    );
    if (!(amt > 0)) {
      toast.error("Enter a refund amount greater than 0");
      return;
    }
    if (amt > remainingRefundAfterSplits + 0.01) {
      toast.error(
        `Refund split (${formatCurrency(amt)}) cannot exceed remaining return total (${formatCurrency(
          remainingRefundAfterSplits
        )})`
      );
      return;
    }
    if (activeRefundMethod.requires_reference && !refundRef.trim()) {
      toast.error(`${activeRefundMethod.method_name} requires a UTR / Reference #`);
      return;
    }
    setRefundSplits((prev) => [
      ...prev,
      {
        key: `rpay-${refundSplitUid++}`,
        payment_method_id: String(activeRefundMethod.id),
        method_name: activeRefundMethod.method_name,
        refund_amount: roundMoney(amt),
        reference_number: refundRef.trim(),
      },
    ]);
    setRefundAmt("");
    setRefundRef("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!selectedSale?.id) {
      setError("Select or scan an original posted sales bill first.");
      return;
    }

    const itemsPayload = [];
    for (const line of returnCalc.lines) {
      if (line.return_qty > 0) {
        itemsPayload.push({
          original_sale_item_id: Number(line.id),
          return_quantity: line.return_qty,
          stock_disposition: line.stock_disposition || STOCK_DISPOSITIONS.RESALABLE,
          ...(line.remarks?.trim() ? { remarks: line.remarks.trim() } : {}),
        });
      }
    }

    if (itemsPayload.length === 0) {
      setError("Scan or enter return quantity (> 0) for at least one item.");
      return;
    }

    if (
      effectiveSettlementType === SALES_RETURN_SETTLEMENT_TYPES.CUSTOMER_CREDIT &&
      !selectedSale.customer_id
    ) {
      setError("Customer Credit note requires a registered customer on the original bill.");
      return;
    }

    let refundsPayload = [];
    if (
      effectiveSettlementType === SALES_RETURN_SETTLEMENT_TYPES.REFUND &&
      targetStatus === SALES_RETURN_STATUSES.POSTED &&
      estimatedRefundTotal > 0
    ) {
      const combinedSplits = [...refundSplits];
      if (activeRefundMethod) {
        const pendingAmt =
          refundAmt !== ""
            ? roundMoney(refundAmt)
            : combinedSplits.length === 0
            ? estimatedRefundTotal
            : 0;

        if (pendingAmt > 0) {
          if (activeRefundMethod.requires_reference && !refundRef.trim()) {
            setError(
              `${activeRefundMethod.method_name} refund requires a UTR / Transaction reference number.`
            );
            return;
          }
          combinedSplits.push({
            payment_method_id: String(activeRefundMethod.id),
            refund_amount: pendingAmt,
            reference_number: refundRef.trim(),
          });
        }
      }

      if (combinedSplits.length === 0) {
        setError("Configure at least one refund payment mode to pay back the customer.");
        return;
      }

      const sumSplits = combinedSplits.reduce((s, r) => s + Number(r.refund_amount || 0), 0);
      if (sumSplits > estimatedRefundTotal + 0.01) {
        setError(
          `Refund total (${formatCurrency(sumSplits)}) exceeds return value (${formatCurrency(
            estimatedRefundTotal
          )})`
        );
        return;
      }

      refundsPayload = combinedSplits.map((r) => ({
        payment_method_id: Number(r.payment_method_id),
        refund_amount: roundMoney(r.refund_amount),
        ...(r.reference_number ? { reference_number: r.reference_number } : {}),
      }));
    }

    const payload = {
      ...(saleCompanyId ? { company_id: Number(saleCompanyId) } : {}),
      original_sale_id: Number(selectedSale.id),
      ...(effectiveLocationId ? { stock_location_id: Number(effectiveLocationId) } : {}),
      return_reason: returnReason,
      settlement_type: effectiveSettlementType,
      status: targetStatus,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      items: itemsPayload,
      ...(refundsPayload.length > 0 ? { refunds: refundsPayload } : {}),
    };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <>
      <div className="px-6 py-4 bg-base-200/60 border-b border-base-300 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500/20 to-amber-500/20 border border-rose-500/30 flex items-center justify-center text-rose-600">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-base-content">
              Sales Return & Credit Note Counter
            </h3>
            <p className="text-xs text-base-content/60">
              Scan returned garment barcodes from the customer bill, inspect condition & settle GST refund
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
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Top Bill Selector / Barcode Lookup Strip */}
          {!sourceSale?.id ? (
            <div className="rounded-2xl border border-base-300 bg-base-200/35 p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                {canSelectCompany && (
                  <div className="md:col-span-3">
                    <CompanySelect
                      value={companyId}
                      onChange={(val) => {
                        setCompanyId(val);
                        setSelectedSaleId("");
                        setManualSale(null);
                        resetBillState(null);
                      }}
                    />
                  </div>
                )}

                <div className={canSelectCompany ? "md:col-span-5" : "md:col-span-6"}>
                  <FormSelect
                    label="Select Original Posted Bill"
                    required
                    value={selectedSaleId}
                    onChange={(val) => {
                      const picked = postedSales.find((s) => String(s.id) === String(val));
                      setManualSale(picked || null);
                      setSelectedSaleId(val);
                      resetBillState(picked);
                    }}
                    options={postedSales.map((s) => ({
                      value: String(s.id),
                      label: `${s.sale_number}${s.invoice_number ? ` / ${s.invoice_number}` : ""} • ${
                        s.customer_name_snapshot || "Walk-in"
                      } (${formatCurrency(s.grand_total)})`,
                    }))}
                    placeholder="Choose bill to return against..."
                    searchable
                    size="sm"
                  />
                </div>

                <div className={canSelectCompany ? "md:col-span-4 min-w-0" : "md:col-span-6 min-w-0"}>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4 mb-1.5">
                    Scan Receipt Barcode or Lookup Bill #
                  </label>
                  <div className="flex items-center gap-2 min-w-0">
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
                      className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-base-100 border border-slate-200/90 dark:border-base-300 focus:border-primary text-xs font-mono outline-none shadow-2xs"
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
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex flex-wrap items-center justify-between gap-3">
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
                {(selectedSale?.sale_date || sourceSale.sale_date) && (
                  <span className="text-xs text-base-content/55">
                    • {formatDateTime(selectedSale?.sale_date || sourceSale.sale_date)}
                  </span>
                )}
              </div>
              <div className="text-right">
                <span className="text-[11px] uppercase font-bold text-base-content/55 block">
                  Original Bill Total
                </span>
                <span className="text-sm font-black text-base-content tabular-nums">
                  {formatCurrency(selectedSale?.grand_total ?? sourceSale.grand_total)}
                </span>
              </div>
            </div>
          )}

          {/* Customer / Bill Meta Banner when manually picked */}
          {!sourceSale?.id && selectedSale && (
            <div className="px-4 py-2.5 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className={POS_CODE_BADGE_CLASS}>{selectedSale.sale_number}</span>
                {selectedSale.invoice_number && (
                  <span className="font-mono font-bold text-indigo-600">
                    {selectedSale.invoice_number}
                  </span>
                )}
                <span className="font-bold text-base-content flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-primary" />
                  {selectedSale.customer_name_snapshot || "Walk-in Customer"}
                </span>
                {selectedSale.customer_phone_snapshot && (
                  <span className="text-base-content/60 font-mono">
                    ({selectedSale.customer_phone_snapshot})
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    hasRegisteredCustomer
                      ? "bg-emerald-500/10 text-emerald-700"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {hasRegisteredCustomer ? "Registered Account" : "Walk-in Counter"}
                </span>
              </div>
              <div className="flex items-center gap-4 tabular-nums">
                <span className="text-base-content/60">
                  Original Total:{" "}
                  <strong className="text-base-content">
                    {formatCurrency(selectedSale.grand_total)}
                  </strong>
                </span>
                <span className="text-base-content/60">
                  Paid:{" "}
                  <strong className="text-emerald-600">
                    {formatCurrency(selectedSale.paid_amount)}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* Main 2-column Workspace */}
          {selectedSaleId && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT: POS Barcode Scanner + Return Line Items */}
              <div className="lg:col-span-7 xl:col-span-8 space-y-4">
                {/* Barcode Scan Input Bar matching POS Billing UX */}
                <div className="rounded-2xl border border-rose-500/25 bg-base-100 p-3.5 shadow-2xs space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 shrink-0">
                      <ScanBarcode className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <input
                        ref={scanInputRef}
                        type="text"
                        value={scanQuery}
                        onChange={(e) => setScanQuery(e.target.value)}
                        onKeyDown={handleReturnScanKeyDown}
                        placeholder="Scan returned garment barcode, type SKU or filter bill item (Press Enter for +1 return)..."
                        className="w-full h-10 px-3.5 rounded-xl bg-base-200/50 border border-slate-200/90 dark:border-base-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm font-semibold outline-none"
                      />
                    </div>
                    {(scanBusy || fetchingFullSale) && (
                      <Loader2 className="w-5 h-5 animate-spin text-rose-600 shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-base-content/55 px-1">
                    <span>
                      Press <kbd className="px-1.5 py-0.5 rounded bg-base-200 font-mono">Enter</kbd>{" "}
                      after barcode scan to auto-increment item return qty by +1 up to remaining qty.
                    </span>
                    {scanQuery && (
                      <button
                        type="button"
                        onClick={() => setScanQuery("")}
                        className="text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        Reset Filter
                      </button>
                    )}
                  </div>
                </div>

                {/* Bill Lines Container */}
                <div className="rounded-2xl border border-base-300 bg-base-100 overflow-hidden shadow-2xs">
                  <div className="px-4 py-3 bg-base-200/50 border-b border-base-300 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/75">
                        Bill Items ({saleItems.length})
                      </span>
                      {returnCalc.totals.item_count > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 text-[11px] font-bold tabular-nums">
                          {returnCalc.totals.item_count} lines •{" "}
                          {formatQty(returnCalc.totals.total_quantity)} returning
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleReturnAllRemaining}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 text-[11px] font-bold cursor-pointer"
                      >
                        Return All Remaining
                      </button>
                      {returnCalc.totals.item_count > 0 && (
                        <button
                          type="button"
                          onClick={() => setLineEdits({})}
                          className="px-2.5 py-1 rounded-lg hover:bg-base-200 text-[11px] font-bold text-base-content/65 cursor-pointer"
                        >
                          Clear Qty
                        </button>
                      )}
                    </div>
                  </div>

                  {fetchingFullSale && saleItems.length === 0 ? (
                    <div className="p-10 text-center text-xs text-base-content/55 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      Loading bill items...
                    </div>
                  ) : visibleReturnLines.length === 0 ? (
                    <div className="p-8 text-center text-xs text-base-content/55">
                      No items on this bill match &ldquo;{scanQuery}&rdquo;.
                    </div>
                  ) : (
                    <div className="divide-y divide-base-200">
                      {visibleReturnLines.map((it) => {
                        const imgUrl = resolvePrimaryImage(it);
                        const isFullyReturnedBefore = it.remaining_qty <= 0;
                        const isReturningNow = it.return_qty > 0;
                        const isHighlighted = String(lastScannedItemId) === String(it.id);

                        return (
                          <div
                            key={it.id}
                            className={`p-4 space-y-3 transition-colors ${
                              isHighlighted
                                ? "bg-rose-500/10 ring-1 ring-inset ring-rose-500/35"
                                : isReturningNow
                                ? "bg-rose-500/[0.03]"
                                : isFullyReturnedBefore
                                ? "opacity-55 bg-base-200/20"
                                : "hover:bg-base-200/20"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                <PosPrimaryImage
                                  src={imgUrl}
                                  alt={it.product_name_snapshot}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <div className="font-extrabold text-sm text-base-content truncate flex items-center gap-2">
                                    <span>{it.product_name_snapshot}</span>
                                    {isHighlighted && (
                                      <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold">
                                        SCANNED
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-base-content/60 flex items-center gap-1.5 flex-wrap mt-0.5">
                                    {it.variant_name_snapshot && (
                                      <span>{it.variant_name_snapshot}</span>
                                    )}
                                    {it.sku_snapshot && (
                                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-200">
                                        {it.sku_snapshot}
                                      </span>
                                    )}
                                    {it.barcode_snapshot && (
                                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-700">
                                        {it.barcode_snapshot}
                                      </span>
                                    )}
                                    <span className="text-[11px] font-semibold text-indigo-600">
                                      GST {it.gst_rate}%
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-base-content/60 flex items-center gap-3 mt-1 tabular-nums flex-wrap">
                                    <span>
                                      Rate: <strong>{formatCurrency(it.unit_price)}</strong>
                                    </span>
                                    <span>
                                      Sold: <strong>{formatQty(it.orig_qty)}</strong>
                                    </span>
                                    {it.already_returned > 0 && (
                                      <span className="text-amber-600 font-semibold">
                                        Prev Returned: {formatQty(it.already_returned)}
                                      </span>
                                    )}
                                    <span
                                      className={`font-bold ${
                                        it.remaining_qty > 0
                                          ? "text-emerald-600"
                                          : "text-base-content/45"
                                      }`}
                                    >
                                      Returnable: {formatQty(it.remaining_qty)}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0 space-y-1">
                                <div className="text-[11px] text-base-content/50 tabular-nums">
                                  Bill Line: {formatCurrency(it.line_total)}
                                </div>
                                {isReturningNow && (
                                  <div className="text-sm font-black text-rose-600 tabular-nums">
                                    Return: {formatCurrency(it.return_line_total)}
                                  </div>
                                )}
                              </div>
                            </div>

                            {!isFullyReturnedBefore ? (
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                                <div className="sm:col-span-4 min-w-0 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2 min-w-0">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 leading-4 truncate">
                                      Return Qty ({it.unit_code || "QTY"})
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLineEdits((prev) => ({
                                          ...prev,
                                          [it.id]: {
                                            qty: String(it.remaining_qty),
                                            disposition:
                                              prev[it.id]?.disposition ||
                                              STOCK_DISPOSITIONS.RESALABLE,
                                            remarks: prev[it.id]?.remarks || "",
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
                                    value={lineEdits[it.id]?.qty ?? ""}
                                    onChange={(val) => {
                                      const numVal = Number(val || 0);
                                      const capped =
                                        val === ""
                                          ? ""
                                          : String(Math.min(it.remaining_qty, Math.max(0, numVal)));
                                      setLineEdits((prev) => ({
                                        ...prev,
                                        [it.id]: {
                                          qty: capped,
                                          disposition:
                                            prev[it.id]?.disposition ||
                                            STOCK_DISPOSITIONS.RESALABLE,
                                          remarks: prev[it.id]?.remarks || "",
                                        },
                                      }));
                                    }}
                                  />
                                </div>

                                <div className="sm:col-span-4 min-w-0 space-y-1.5">
                                  <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
                                    Condition / Restock
                                  </label>
                                  <FormSelect
                                    required
                                    searchable={false}
                                    size="sm"
                                    minMenuWidth={220}
                                    value={
                                      lineEdits[it.id]?.disposition || STOCK_DISPOSITIONS.RESALABLE
                                    }
                                    onChange={(val) =>
                                      setLineEdits((prev) => ({
                                        ...prev,
                                        [it.id]: {
                                          qty: prev[it.id]?.qty ?? "",
                                          disposition: val,
                                          remarks: prev[it.id]?.remarks || "",
                                        },
                                      }))
                                    }
                                    options={STOCK_DISPOSITION_OPTIONS}
                                  />
                                </div>

                                <div className="sm:col-span-4 min-w-0">
                                  <StockTextInput
                                    label="Item Note"
                                    size="sm"
                                    value={lineEdits[it.id]?.remarks || ""}
                                    onChange={(val) =>
                                      setLineEdits((prev) => ({
                                        ...prev,
                                        [it.id]: {
                                          qty: prev[it.id]?.qty ?? "",
                                          disposition:
                                            prev[it.id]?.disposition ||
                                            STOCK_DISPOSITIONS.RESALABLE,
                                          remarks: val,
                                        },
                                      }))
                                    }
                                    placeholder="Optional note..."
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="text-[11px] font-semibold text-base-content/50 italic">
                                Already returned in full against earlier return notes.
                              </div>
                            )}

                            {/* Pro-rata per-line breakdown when returning */}
                            {isReturningNow && (
                              <div className="px-3 py-1.5 rounded-xl bg-base-200/55 border border-base-300/70 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums text-base-content/70">
                                <div className="flex flex-wrap items-center gap-3">
                                  <span>Gross: {formatCurrency(it.gross_amount)}</span>
                                  {it.return_discount_amount > 0 && (
                                    <span className="text-amber-700">
                                      Disc Reversed: -{formatCurrency(it.return_discount_amount)}
                                    </span>
                                  )}
                                  <span>Taxable: {formatCurrency(it.return_taxable_amount)}</span>
                                  <span>GST Reversed: {formatCurrency(it.return_tax_amount)}</span>
                                </div>
                                <span className="font-extrabold text-rose-600">
                                  Line Credit: {formatCurrency(it.return_line_total)}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT: Return Meta + Bill Math Summary + Refund Settlement */}
              <div className="lg:col-span-5 xl:col-span-4 space-y-4">
                {/* Reason, Restock Location & Action Mode */}
                <div className="rounded-2xl border border-base-300 bg-base-100 p-4 space-y-3 shadow-2xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
                        Return Reason *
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

                    <div className="space-y-1.5 min-w-0">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 flex items-center gap-1 leading-4 truncate">
                        <MapPin className="w-3 h-3 text-primary shrink-0" /> Restock Location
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
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block leading-4">
                      Settlement Type *
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        SALES_RETURN_SETTLEMENT_TYPES.REFUND,
                        SALES_RETURN_SETTLEMENT_TYPES.CUSTOMER_CREDIT,
                      ].map((stype) => {
                        const isDisabled =
                          stype === SALES_RETURN_SETTLEMENT_TYPES.CUSTOMER_CREDIT &&
                          !hasRegisteredCustomer;
                        const active = effectiveSettlementType === stype;
                        return (
                          <button
                            key={stype}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => setSettlementType(stype)}
                            className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all text-center ${
                              isDisabled
                                ? "opacity-40 cursor-not-allowed border-base-300 bg-base-200/40 text-base-content/45"
                                : active
                                ? "bg-rose-500/10 border-rose-500 text-rose-700 cursor-pointer shadow-2xs"
                                : "bg-base-100 border-base-300 text-base-content/70 hover:bg-base-200/40 cursor-pointer"
                            }`}
                          >
                            {SALES_RETURN_SETTLEMENT_LABELS[stype]}
                          </button>
                        );
                      })}
                    </div>
                    {!hasRegisteredCustomer && (
                      <p className="text-[10px] text-base-content/55 mt-1">
                        Walk-in bills settle via Cash / UPI / Card / Bank Refund only.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="flex items-center gap-2 p-2 rounded-xl border border-base-300 bg-base-200/30 cursor-pointer">
                      <input
                        type="radio"
                        name="returnTargetStatus"
                        checked={targetStatus === SALES_RETURN_STATUSES.POSTED}
                        onChange={() => setTargetStatus(SALES_RETURN_STATUSES.POSTED)}
                        className="radio radio-primary radio-xs"
                      />
                      <span className="text-[11px] font-bold">Post & Restock Now</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded-xl border border-base-300 bg-base-200/30 cursor-pointer">
                      <input
                        type="radio"
                        name="returnTargetStatus"
                        checked={targetStatus === SALES_RETURN_STATUSES.DRAFT}
                        onChange={() => setTargetStatus(SALES_RETURN_STATUSES.DRAFT)}
                        className="radio radio-primary radio-xs"
                      />
                      <span className="text-[11px] font-bold">Save as Draft</span>
                    </label>
                  </div>
                </div>

                {/* Exact Pro-Rata Return Bill Summary */}
                <div className="rounded-2xl border border-base-300 bg-base-100 p-4 space-y-2.5 shadow-2xs">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-base-content/65">
                    Return Bill Calculation
                  </div>

                  <div className="p-3.5 rounded-2xl bg-base-200/45 border border-base-300 space-y-1.5 text-xs">
                    <div className="flex justify-between text-base-content/70">
                      <span>Returning Pieces</span>
                      <span className="font-bold tabular-nums">
                        {returnCalc.totals.item_count} SKUs ({formatQty(returnCalc.totals.total_quantity)} qty)
                      </span>
                    </div>
                    <div className="flex justify-between text-base-content/70">
                      <span>Gross Return Value</span>
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(returnCalc.totals.subtotal)}
                      </span>
                    </div>
                    {returnCalc.totals.discount_amount > 0 && (
                      <div className="flex justify-between text-amber-700">
                        <span>Item Discounts Reversed</span>
                        <span className="tabular-nums">
                          -{formatCurrency(returnCalc.totals.discount_amount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-base-content/70">
                      <span>Taxable Return Value</span>
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(returnCalc.totals.taxable_amount)}
                      </span>
                    </div>
                    {returnCalc.totals.cgst_amount > 0 && (
                      <div className="flex justify-between text-base-content/65">
                        <span>CGST Reversed</span>
                        <span className="tabular-nums">
                          {formatCurrency(returnCalc.totals.cgst_amount)}
                        </span>
                      </div>
                    )}
                    {returnCalc.totals.sgst_amount > 0 && (
                      <div className="flex justify-between text-base-content/65">
                        <span>SGST Reversed</span>
                        <span className="tabular-nums">
                          {formatCurrency(returnCalc.totals.sgst_amount)}
                        </span>
                      </div>
                    )}
                    {returnCalc.totals.igst_amount > 0 && (
                      <div className="flex justify-between text-base-content/65">
                        <span>IGST Reversed</span>
                        <span className="tabular-nums">
                          {formatCurrency(returnCalc.totals.igst_amount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-base-content/75 font-semibold">
                      <span>Total GST Reversed</span>
                      <span className="tabular-nums">
                        {formatCurrency(returnCalc.totals.tax_amount)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-base-300 flex items-center justify-between">
                      <span className="text-sm font-black uppercase text-base-content">
                        Total Return Credit
                      </span>
                      <span className="text-2xl font-black text-rose-600 tabular-nums">
                        {formatCurrency(estimatedRefundTotal)}
                      </span>
                    </div>
                  </div>

                  {Number(selectedSale?.bill_discount_amount || 0) > 0 && (
                    <p className="text-[11px] text-amber-700 bg-amber-500/10 border border-amber-500/20 rounded-xl px-2.5 py-1.5">
                      Note: Original bill included an extra bill discount of{" "}
                      <strong>{formatCurrency(selectedSale.bill_discount_amount)}</strong>. Return
                      totals are calculated pro-rata from billed line prices, item discounts & GST.
                    </p>
                  )}
                </div>

                {/* Refund Payout Modes */}
                {effectiveSettlementType === SALES_RETURN_SETTLEMENT_TYPES.REFUND &&
                  targetStatus === SALES_RETURN_STATUSES.POSTED &&
                  estimatedRefundTotal > 0 && (
                    <div className="rounded-2xl border border-base-300 bg-base-100 p-4 space-y-3 shadow-2xs">
                      <PaymentModeSelector
                        label="Refund Payout Mode"
                        compact
                        methods={refundMethods}
                        selectedId={activeRefundMethod?.id ? String(activeRefundMethod.id) : ""}
                        disabledCustomerCredit
                        onSelect={(m) => {
                          setRefundMethodId(String(m.id));
                          setRefundRef("");
                        }}
                      />

                      {activeRefundMethod && (
                        <div className="space-y-2">
                          <div
                            className={`grid gap-2 items-end ${
                              activeRefundMethod.requires_reference
                                ? "grid-cols-1 sm:grid-cols-12"
                                : "grid-cols-12"
                            }`}
                          >
                            <div
                              className={
                                activeRefundMethod.requires_reference
                                  ? "sm:col-span-5 min-w-0"
                                  : "col-span-8 min-w-0"
                              }
                            >
                              <StockNumberInput
                                label="Refund Amount"
                                prefix="₹"
                                min={0}
                                step="0.01"
                                size="sm"
                                placeholder={
                                  remainingRefundAfterSplits > 0
                                    ? `Auto (${formatQty(remainingRefundAfterSplits)})`
                                    : "0.00"
                                }
                                value={refundAmt}
                                onChange={setRefundAmt}
                              />
                            </div>
                            {activeRefundMethod.requires_reference && (
                              <div className="sm:col-span-5 min-w-0">
                                <StockTextInput
                                  label="UTR / Ref #"
                                  required
                                  size="sm"
                                  value={refundRef}
                                  onChange={setRefundRef}
                                  placeholder="Txn ref..."
                                />
                              </div>
                            )}
                            <div
                              className={
                                activeRefundMethod.requires_reference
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
                                onClick={handleAddRefundSplit}
                              >
                                Split
                              </Button>
                            </div>
                          </div>

                          {refundSplits.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {refundSplits.map((sp, i) => (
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
                                    <span className="font-black text-rose-600 tabular-nums">
                                      {formatCurrency(sp.refund_amount)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRefundSplits((p) => p.filter((_, idx) => idx !== i))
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
                        </div>
                      )}
                    </div>
                  )}

                <StockTextInput
                  label="Return Notes / Approval Remarks"
                  size="sm"
                  value={notes}
                  onChange={setNotes}
                  placeholder="Optional customer note or inspection remark..."
                />
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-base-300 bg-base-100 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-base-content/65">
            {returnCalc.totals.item_count > 0 ? (
              <span>
                Returning <strong>{formatQty(returnCalc.totals.total_quantity)} pcs</strong> • Credit{" "}
                <strong className="text-rose-600">{formatCurrency(estimatedRefundTotal)}</strong> via{" "}
                <strong>{SALES_RETURN_SETTLEMENT_LABELS[effectiveSettlementType]}</strong>
              </span>
            ) : (
              <span>Select a bill and scan returned items to calculate credit note</span>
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
              disabled={!selectedSaleId || returnCalc.totals.item_count === 0}
            >
              {targetStatus === SALES_RETURN_STATUSES.POSTED
                ? `Post Return (${formatCurrency(estimatedRefundTotal)})`
                : "Save Return Draft"}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}
