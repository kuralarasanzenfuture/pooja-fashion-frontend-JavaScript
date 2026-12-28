import { useState, useMemo, useEffect } from "react";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Receipt,
  ScanBarcode,
  Plus,
  Trash2,
  PauseCircle,
  Save,
  Printer,
  User,
  Monitor,
  Clock,
  Loader2,
  FileText,
  ArrowRightLeft,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import ImageViewerModal from "../../../common/components/ui/ImageViewerModal.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { CompanySelect } from "../../company/components/index.js";
import { useCompany } from "../../company/hooks/useCompanies.js";
import { useCompanyAddressesByCompany } from "../../company/hooks/useCompanyAddresses.js";
import { useCompanyTaxDetailsByCompany } from "../../company/hooks/useCompanyTaxDetails.js";
import { useCompanyContactsByCompany } from "../../company/hooks/useCompanyContacts.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllCustomers } from "../../customers/hooks/useCustomers.js";
import { useAllStockLocations } from "../../stock/hooks/useStockLocations.js";
import { StockNumberInput, StockTextInput } from "../../stock/components/StockFormInput.jsx";
import { queryKeys } from "../../../query/queryKeys.js";
import { getAllPaymentMethods, createPaymentMethod } from "../services/paymentMethodService.js";
import { useAllPosRegisters } from "../hooks/usePosRegisters.js";
import { useOpenPosSessions, useOpenPosSession } from "../hooks/usePosSessions.js";
import { useAllPaymentMethods, useSeedDefaultPaymentMethods } from "../hooks/usePaymentMethods.js";
import { usePosPrimaryImages } from "../hooks/usePosPrimaryImages.js";
import {
  usePosCatalogLookup,
  useSale,
  useCreateSale,
  useUpdateSale,
  usePostSale,
} from "../hooks/useSales.js";
import { OpenPosSessionModal } from "../components/PosSessionModal.jsx";
import PaymentMethodSeedModal from "../components/PaymentMethodSeedModal.jsx";
import PaymentModeSelector from "../components/PaymentModeSelector.jsx";
import PosPrimaryImage from "../components/PosPrimaryImage.jsx";
import SaleReceiptModal from "../components/SaleReceiptModal.jsx";
import {
  INVOICE_TEMPLATES,
  getInvoicePrintSettings,
  saveInvoicePrintSettings,
  resolveCompanyReceiptProfile,
  printThermalReceipt,
} from "../utils/receiptPrint.js";
import POSSalesPage from "./POSSalesPage.jsx";
import SalesReturnsPage from "./SalesReturnsPage.jsx";
import SalesExchangesPage from "./SalesExchangesPage.jsx";
import {
  SALE_STATUSES,
  SALE_TYPES,
  computePosTotals,
  extractEntity,
  extractList,
  extractPosError,
  formatCatalogOption,
  formatCurrency,
  formatCustomerOption,
  formatQty,
} from "../utils/posHelper.js";
import { ROUTES } from "../../../constants/routes.js";

let cartSeq = 1;
let paySeq = 1;

export default function POSBillingPage() {
  const [searchParams] = useSearchParams();
  const view = searchParams.get("view") || "new";
  const resumeId = searchParams.get("resumeId") || "";

  if (view === "invoices") return <POSSalesPage key="bill-invoices" presetMode="all" />;
  if (view === "hold") return <POSSalesPage key="bill-hold" presetMode="hold" />;
  if (view === "quotations") return <POSSalesPage key="bill-quotations" presetMode="draft" />;
  if (view === "returns") return <SalesReturnsPage key="bill-returns" />;
  if (view === "exchanges") return <SalesExchangesPage key="bill-exchanges" />;

  return <POSTerminalLoader key={`term-${resumeId || "fresh"}`} resumeId={resumeId} />;
}

function POSTerminalLoader({ resumeId }) {
  const { data: resumeResp, isLoading } = useSale(resumeId, { enabled: Boolean(resumeId) });
  const resumeDoc = useMemo(() => extractEntity(resumeResp) || null, [resumeResp]);

  if (resumeId && isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-base-content/60">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm font-semibold">Loading held bill into POS terminal...</p>
      </div>
    );
  }

  return (
    <POSTerminalWorkspace
      key={resumeDoc?.id ? `loaded-${resumeDoc.id}-${resumeDoc.updated_at || ""}` : "new-bill"}
      initialSale={resumeDoc}
    />
  );
}

function POSTerminalWorkspace({ initialSale = null }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const isResumeEdit = Boolean(initialSale?.id);

  const [companyId, setCompanyId] = useState(
    String(initialSale?.company_id || userCompanyId || "")
  );
  const [registerId, setRegisterId] = useState(
    initialSale?.pos_register_id ? String(initialSale.pos_register_id) : ""
  );
  const [stockLocationId, setStockLocationId] = useState(
    initialSale?.stock_location_id ? String(initialSale.stock_location_id) : ""
  );
  const [priceType, setPriceType] = useState("RETAIL");
  const [saleType, setSaleType] = useState(initialSale?.sale_type || SALE_TYPES.POS);
  const [customerId, setCustomerId] = useState(
    initialSale?.customer_id ? String(initialSale.customer_id) : ""
  );
  const [walkInName, setWalkInName] = useState(
    initialSale?.customer_name_snapshot || "Walk-in Customer"
  );
  const [walkInPhone, setWalkInPhone] = useState(initialSale?.customer_phone_snapshot || "");
  const [isIgst, setIsIgst] = useState(() =>
    Array.isArray(initialSale?.items)
      ? initialSale.items.some((it) => Number(it.igst_rate || 0) > 0)
      : false
  );

  const [cart, setCart] = useState(() => {
    if (Array.isArray(initialSale?.items) && initialSale.items.length > 0) {
      return initialSale.items.map((it, idx) => ({
        key: `res-${it.id || idx}`,
        variant_id: String(it.variant_id),
        product_id: String(it.product_id),
        unit_id: it.unit_id ? String(it.unit_id) : "",
        unit_code: it.unit_code || "",
        sku: it.sku_snapshot || "",
        barcode: it.barcode_snapshot || "",
        product_name: it.product_name_snapshot || "Product",
        variant_name: it.variant_name_snapshot || "",
        quantity: String(it.quantity ?? 1),
        unit_price: String(it.unit_price ?? 0),
        unit_cost: Number(it.unit_cost || 0),
        discount_amount: String(it.discount_amount ?? 0),
        cgst_rate: Number(it.cgst_rate || 0),
        sgst_rate: Number(it.sgst_rate || 0),
        igst_rate: Number(it.igst_rate || 0),
        available_quantity: null,
      }));
    }
    return [];
  });

  const [scanQuery, setScanQuery] = useState("");
  const [billDiscount, setBillDiscount] = useState(
    initialSale?.bill_discount_amount ? String(initialSale.bill_discount_amount) : "0"
  );
  const [autoRoundOff, setAutoRoundOff] = useState(true);
  const [notes, setNotes] = useState(initialSale?.notes || "");
  const [payments, setPayments] = useState([]);
  const [quickTenderAmt, setQuickTenderAmt] = useState("");
  const [quickTenderRef, setQuickTenderRef] = useState("");
  const [selectedQuickMethodId, setSelectedQuickMethodId] = useState("");

  const [openShiftModal, setOpenShiftModal] = useState(false);
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [completedReceiptSale, setCompletedReceiptSale] = useState(null);
  const [imageViewer, setImageViewer] = useState({
    isOpen: false,
    src: "",
    title: "",
    subtitle: "",
  });

  const activeCompanyId = companyId || userCompanyId || "";
  const { resolvePrimaryImage } = usePosPrimaryImages(activeCompanyId);

  const [printSettings, setPrintSettings] = useState(() => getInvoicePrintSettings());
  useEffect(() => {
    const syncPrintSettings = (event) => {
      setPrintSettings(event?.detail || getInvoicePrintSettings());
    };
    window.addEventListener("pos-invoice-template-changed", syncPrintSettings);
    return () => window.removeEventListener("pos-invoice-template-changed", syncPrintSettings);
  }, []);

  const { data: companyResp } = useCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const { data: addressesResp } = useCompanyAddressesByCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const { data: taxDetailsResp } = useCompanyTaxDetailsByCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const { data: contactsResp } = useCompanyContactsByCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });

  const activeReceiptProfile = useMemo(
    () =>
      resolveCompanyReceiptProfile({
        companyResp,
        addressesResp,
        taxDetailsResp,
        contactsResp,
      }),
    [companyResp, addressesResp, taxDetailsResp, contactsResp]
  );

  const activeTemplateMeta =
    INVOICE_TEMPLATES.find((t) => t.id === printSettings.template) || INVOICE_TEMPLATES[0];

  const handleQuickToggleTemplate = () => {
    const nextId = printSettings.template === "4inch" ? "3inch" : "4inch";
    const updated = saveInvoicePrintSettings({
      template: nextId,
      autoPrintOnBill: printSettings.autoPrintOnBill,
    });
    setPrintSettings(updated);
    const nextMeta = INVOICE_TEMPLATES.find((t) => t.id === nextId);
    toast.success(`Billing invoice format switched to ${nextMeta?.shortLabel || nextId}`);
  };

  const { data: registersResp } = useAllPosRegisters({
    is_active: true,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const registers = useMemo(() => extractList(registersResp), [registersResp]);
  const selectedRegister = useMemo(
    () =>
      registers.find((r) => String(r.id) === String(registerId)) ||
      registers.find((r) => r.is_default) ||
      registers[0] ||
      null,
    [registers, registerId]
  );

  const effectiveRegisterId = registerId || (selectedRegister?.id ? String(selectedRegister.id) : "");

  const { data: openSesResp } = useOpenPosSessions({
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const openSessions = useMemo(() => extractList(openSesResp, ["sessions"]), [openSesResp]);
  const activeSession = useMemo(() => {
    if (!effectiveRegisterId) return openSessions[0] || null;
    return (
      openSessions.find((s) => String(s.pos_register_id) === String(effectiveRegisterId)) ||
      openSessions[0] ||
      null
    );
  }, [openSessions, effectiveRegisterId]);

  const { data: locResp } = useAllStockLocations({
    is_active: true,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const locations = useMemo(() => extractList(locResp, ["stock_locations"]), [locResp]);
  const effectiveLocationId =
    stockLocationId ||
    (selectedRegister?.stock_location_id ? String(selectedRegister.stock_location_id) : "") ||
    (locations[0]?.id ? String(locations[0].id) : "");

  const { data: custResp } = useAllCustomers({
    status: "active",
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const customers = useMemo(() => extractList(custResp, ["customers"]), [custResp]);
  const customerOptions = useMemo(
    () => [
      { value: "", label: "Walk-in Customer (Cash Counter)" },
      ...customers.map(formatCustomerOption),
    ],
    [customers]
  );

  const { data: pmResp } = useAllPaymentMethods({
    is_active: true,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const paymentMethods = useMemo(() => extractList(pmResp, ["payment_methods"]), [pmResp]);
  const activeQuickMethod = useMemo(
    () =>
      paymentMethods.find((m) => String(m.id) === String(selectedQuickMethodId)) ||
      paymentMethods[0] ||
      null,
    [paymentMethods, selectedQuickMethodId]
  );

  const { data: catalogResp, isFetching: catalogBusy } = usePosCatalogLookup(
    {
      q: scanQuery.trim(),
      price_type: priceType,
      limit: 25,
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      ...(effectiveLocationId ? { stock_location_id: Number(effectiveLocationId) } : {}),
    },
    { enabled: scanQuery.trim().length > 0 }
  );
  const catalogHits = useMemo(() => extractList(catalogResp), [catalogResp]);

  const { lines: calculatedLines, totals } = useMemo(
    () =>
      computePosTotals(
        cart.map((c) => {
          const totalGstRate = Number(c.cgst_rate || 0) + Number(c.sgst_rate || 0) + Number(c.igst_rate || 0);
          return {
            ...c,
            cgst_rate: isIgst ? 0 : c.cgst_rate > 0 ? c.cgst_rate : totalGstRate / 2,
            sgst_rate: isIgst ? 0 : c.sgst_rate > 0 ? c.sgst_rate : totalGstRate / 2,
            igst_rate: isIgst ? totalGstRate : 0,
          };
        }),
        {
          bill_discount_amount: Number(billDiscount || 0),
          auto_round_off: autoRoundOff,
        }
      ),
    [cart, isIgst, billDiscount, autoRoundOff]
  );

  const totalAddedTender = useMemo(
    () => payments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [payments]
  );
  const grandTotal = totals.grand_total;
  const remainingAfterSplits = Math.max(0, Number((grandTotal - totalAddedTender).toFixed(2)));
  const pendingDraftAmount =
    quickTenderAmt !== ""
      ? Math.max(0, Number(quickTenderAmt || 0))
      : payments.length === 0
      ? grandTotal
      : 0;
  const effectiveTendered = Number((totalAddedTender + pendingDraftAmount).toFixed(2));
  const balanceDue = Math.max(0, Number((grandTotal - effectiveTendered).toFixed(2)));
  const changeToReturn = Math.max(0, Number((effectiveTendered - grandTotal).toFixed(2)));

  const openSessionMut = useOpenPosSession();
  const seedTendersMut = useSeedDefaultPaymentMethods();
  const createSaleMut = useCreateSale();
  const updateSaleMut = useUpdateSale();
  const postSaleMut = usePostSale();

  const addCatalogItemToCart = (item) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex((c) => String(c.variant_id) === String(item.variant_id));
      if (existingIdx >= 0) {
        return prev.map((c, idx) =>
          idx === existingIdx ? { ...c, quantity: String(Number(c.quantity || 0) + 1) } : c
        );
      }
      return [
        ...prev,
        {
          key: `cart-${cartSeq++}`,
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
          cgst_rate: Number(item.cgst_rate || 0),
          sgst_rate: Number(item.sgst_rate || 0),
          igst_rate: Number(item.igst_rate || 0),
          available_quantity: item.available_quantity ?? null,
          image_url: resolvePrimaryImage(item) || null,
        },
      ];
    });
    setScanQuery("");
  };

  const handleScanKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (!scanQuery.trim() || catalogHits.length === 0) return;
    const qLower = scanQuery.trim().toLowerCase();
    const exactMatch = catalogHits.find(
      (h) =>
        (h.barcode && String(h.barcode).toLowerCase() === qLower) ||
        (h.sku && String(h.sku).toLowerCase() === qLower) ||
        (h.variant_code && String(h.variant_code).toLowerCase() === qLower)
    );
    const chosen = exactMatch || (catalogHits.length === 1 ? catalogHits[0] : null);
    if (chosen) {
      addCatalogItemToCart(chosen);
      toast.success(`Added ${chosen.product_name}`);
    }
  };

  const handleCustomerChange = (cid) => {
    setCustomerId(cid);
    if (!cid) {
      setWalkInName("Walk-in Customer");
      setWalkInPhone("");
      return;
    }
    const picked = customers.find((c) => String(c.id) === String(cid));
    if (picked) {
      setWalkInName(picked.display_name || picked.customer_name || "Customer");
      setWalkInPhone(picked.phone || "");
    }
  };

  const handleAddQuickPayment = (methodObj = null) => {
    const chosen = methodObj || activeQuickMethod;
    if (!chosen) {
      toast.error("No payment methods available. Click 'Seed Tenders' or configure Payment Methods.");
      return;
    }
    if (chosen.method_type === "customer_credit" && !customerId) {
      toast.error("Please select a registered customer to use Customer Credit.");
      return;
    }
    const amt = Number(
      quickTenderAmt !== "" ? quickTenderAmt : remainingAfterSplits > 0 ? remainingAfterSplits : 0
    );
    if (!(amt > 0)) {
      toast.error("Enter a tender amount greater than 0.");
      return;
    }
    if (chosen.requires_reference && !quickTenderRef.trim()) {
      toast.error(`${chosen.method_name} requires a transaction reference / UTR.`);
      return;
    }
    setPayments((prev) => [
      ...prev,
      {
        key: `pay-${paySeq++}`,
        payment_method_id: String(chosen.id),
        method_name: chosen.method_name,
        method_type: chosen.method_type,
        amount: amt,
        reference_number: quickTenderRef.trim(),
      },
    ]);
    setQuickTenderAmt("");
    setQuickTenderRef("");
  };

  const resetTerminal = () => {
    setCart([]);
    setPayments([]);
    setBillDiscount("0");
    setNotes("");
    setQuickTenderAmt("");
    setQuickTenderRef("");
    setCustomerId("");
    setWalkInName("Walk-in Customer");
    setWalkInPhone("");
    if (isResumeEdit) navigate(`${ROUTES.BILLING}?view=new`);
  };

  const handleSubmitSale = async (targetStatus) => {
    if (cart.length === 0) {
      toast.error("Scan or add at least one product to the cart first.");
      return;
    }

    // Build item lines matching saleItemInputSchema
    const itemsPayload = calculatedLines.map((c) => ({
      product_id: Number(c.product_id),
      variant_id: Number(c.variant_id),
      ...(c.unit_id ? { unit_id: Number(c.unit_id) } : {}),
      quantity: Number(c.quantity || 1),
      unit_price: Number(c.unit_price || 0),
      unit_cost: Number(c.unit_cost || 0),
      discount_amount: Number(c.discount_amount || 0),
      cgst_rate: c.cgst_rate,
      sgst_rate: c.sgst_rate,
      igst_rate: c.igst_rate,
    }));

    // Combine added splits with active selected Payment Mode entry seamlessly
    const draftPayments = [...payments];
    if (targetStatus === SALE_STATUSES.POSTED && activeQuickMethod) {
      const pendingAmt =
        quickTenderAmt !== ""
          ? Number(quickTenderAmt || 0)
          : draftPayments.length === 0
          ? grandTotal
          : 0;
      if (pendingAmt > 0) {
        if (activeQuickMethod.method_type === "customer_credit" && !customerId) {
          toast.error("Please select a registered customer to post a Customer Credit sale.");
          return;
        }
        if (activeQuickMethod.requires_reference && !quickTenderRef.trim()) {
          toast.error(`${activeQuickMethod.method_name} requires a transaction reference / UTR.`);
          return;
        }
        draftPayments.push({
          payment_method_id: String(activeQuickMethod.id),
          method_type: activeQuickMethod.method_type,
          amount: pendingAmt,
          reference_number: quickTenderRef.trim(),
        });
      }
    }

    // Cap recorded tender payments at grandTotal so excess cash returns as customer change
    let remainingBudget = grandTotal;
    const cappedPayments = [];
    for (const p of draftPayments) {
      if (remainingBudget <= 0) break;
      const alloc = Math.min(remainingBudget, Number(p.amount || 0));
      if (alloc > 0) {
        cappedPayments.push({
          payment_method_id: Number(p.payment_method_id),
          amount: Number(alloc.toFixed(2)),
          ...(p.reference_number ? { reference_number: p.reference_number } : {}),
        });
        remainingBudget = Number((remainingBudget - alloc).toFixed(2));
      }
    }

    const basePayload = {
      ...(canSelectCompany && activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      ...(effectiveRegisterId ? { pos_register_id: Number(effectiveRegisterId) } : {}),
      ...(activeSession?.id ? { pos_session_id: Number(activeSession.id) } : {}),
      ...(effectiveLocationId ? { stock_location_id: Number(effectiveLocationId) } : {}),
      ...(customerId ? { customer_id: Number(customerId) } : {}),
      sale_type: saleType,
      customer_name_snapshot: walkInName.trim() || "Walk-in Customer",
      ...(walkInPhone.trim() ? { customer_phone_snapshot: walkInPhone.trim() } : {}),
      bill_discount_amount: Number(billDiscount || 0),
      round_off: totals.round_off,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      items: itemsPayload,
      payments: cappedPayments,
    };

    try {
      let resultDoc = null;
      if (isResumeEdit) {
        await updateSaleMut.mutateAsync({ id: initialSale.id, data: basePayload });
        if (targetStatus === SALE_STATUSES.POSTED) {
          const postRes = await postSaleMut.mutateAsync({
            id: initialSale.id,
            data: {
              ...(activeSession?.id ? { pos_session_id: Number(activeSession.id) } : {}),
              payments: cappedPayments,
            },
          });
          resultDoc = extractEntity(postRes);
        } else {
          resultDoc = initialSale;
        }
      } else {
        const res = await createSaleMut.mutateAsync({
          ...basePayload,
          status: targetStatus,
        });
        resultDoc = extractEntity(res);
      }

      if (targetStatus === SALE_STATUSES.POSTED) {
        toast.success(`Bill ${resultDoc?.sale_number || ""} posted successfully!`);
        if (printSettings.autoPrintOnBill && resultDoc) {
          const cashierName =
            user?.fullName || user?.full_name || user?.name || user?.username || "Cashier";
          printThermalReceipt({
            sale: resultDoc,
            profile: activeReceiptProfile,
            cashierName,
            template: printSettings.template,
          });
        }
        setCompletedReceiptSale(resultDoc);
      } else if (targetStatus === SALE_STATUSES.HELD) {
        toast.success("Bill parked in Held Bills queue");
      } else {
        toast.success("Bill saved as draft");
      }
      resetTerminal();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to save sale"));
    }
  };

  const handleOpenShift = async (payload, done) => {
    try {
      await openSessionMut.mutateAsync(payload);
      toast.success("Cashier shift session opened!");
      setOpenShiftModal(false);
      done?.();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to open shift"));
    }
  };

  const savingBusy =
    createSaleMut.isPending || updateSaleMut.isPending || postSaleMut.isPending;

  return (
    <div className="space-y-4 pb-10">
      <PageHeader
        title="Fast POS Billing Counter"
        subtitle="Scan barcodes, apply item/bill discounts, collect split tenders & print GST receipts"
        icon={Receipt}
        accent="indigo"
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2 w-full sm:w-auto">
            {canSelectCompany && (
              <div className="w-full sm:w-52 shrink-0">
                <CompanySelect
                  value={companyId}
                  onChange={(val) => {
                    setCompanyId(val);
                    setRegisterId("");
                    setStockLocationId("");
                    setCart([]);
                  }}
                  label=""
                  placeholder="Select Company..."
                  size="sm"
                  dropdownAlign="right"
                />
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              icon={PauseCircle}
              onClick={() => navigate(`${ROUTES.BILLING}?view=hold`)}
            >
              Held Bills
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Receipt}
              onClick={() => navigate(`${ROUTES.BILLING}?view=invoices`)}
            >
              Invoices
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Monitor}
              onClick={() => navigate(ROUTES.POS_SESSIONS)}
            >
              Shifts
            </Button>
            <div className="inline-flex items-center rounded-xl border border-base-300 bg-base-200/50 p-0.5 shrink-0">
              <button
                type="button"
                onClick={handleQuickToggleTemplate}
                title="Switch active invoice print template (3-inch vs 4-inch)"
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold text-primary hover:bg-base-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>{activeTemplateMeta.shortLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(ROUTES.POS_INVOICE_TEMPLATES)}
                title="Preview & configure 3-inch / 4-inch invoice templates"
                className="px-2 py-1 rounded-lg text-[11px] font-bold text-base-content/70 hover:text-base-content hover:bg-base-100 border-l border-base-300 whitespace-nowrap cursor-pointer transition-colors"
              >
                Templates
              </button>
            </div>
            {activeSession ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/25 text-xs font-extrabold whitespace-nowrap shrink-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                {activeSession.session_number}
              </span>
            ) : (
              <Button
                variant="clip-six"
                size="sm"
                icon={Clock}
                onClick={() => setOpenShiftModal(true)}
              >
                Open Shift
              </Button>
            )}
          </div>
        }
      />

      {/* Register, Location & Pricing Strip */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-3.5 sm:p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-end">
        <FormSelect
          label="POS Counter"
          size="sm"
          value={effectiveRegisterId}
          onChange={setRegisterId}
          options={registers.map((r) => ({
            value: String(r.id),
            label: `${r.register_name} (${r.register_code})`,
          }))}
          placeholder="Select Counter..."
        />

        <FormSelect
          label="Stock Location"
          size="sm"
          value={effectiveLocationId}
          onChange={setStockLocationId}
          options={locations.map((l) => ({
            value: String(l.id),
            label: `${l.location_name} (${l.location_code})`,
          }))}
          placeholder="Select Location..."
          searchable
        />

        <FormSelect
          label="Pricing Tier"
          size="sm"
          value={priceType}
          onChange={setPriceType}
          options={[
            { value: "RETAIL", label: "Retail MRP / Counter Price" },
            { value: "WHOLESALE", label: "Wholesale Rate" },
            { value: "SPECIAL", label: "VIP / Special Rate" },
            { value: "ONLINE", label: "Online Store Price" },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 rounded-xl bg-base-200/50 border border-base-300 min-h-9 py-1">
          <span className="text-[11px] font-bold uppercase text-base-content/65 whitespace-nowrap">Tax Mode:</span>
          <SlidingTabs
            variant="pill"
            size="xs"
            activeTab={isIgst ? "igst" : "gst"}
            onChange={(val) => setIsIgst(val === "igst")}
            tabs={[
              { id: "gst", label: "CGST+SGST" },
              { id: "igst", label: "IGST" },
            ]}
          />
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Scanner + Catalog + Cart */}
        <div className="xl:col-span-7 2xl:col-span-8 space-y-4 min-w-0">
          {/* Barcode Scanner / Product Search Bar */}
          <div className="rounded-3xl border border-indigo-500/25 bg-base-100 p-3.5 sm:p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="p-2 sm:p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-600 shrink-0">
                <ScanBarcode className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <input
                  type="text"
                  value={scanQuery}
                  onChange={(e) => setScanQuery(e.target.value)}
                  onKeyDown={handleScanKeyDown}
                  placeholder="Scan barcode, type SKU or search product name (Press Enter)..."
                  className="w-full h-10 sm:h-11 px-3 sm:px-4 rounded-2xl bg-base-200/50 border border-slate-200/90 dark:border-base-300 focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm font-semibold outline-none"
                  autoFocus
                />
              </div>
              {catalogBusy && <Loader2 className="w-5 h-5 animate-spin text-primary shrink-0" />}
            </div>

            {scanQuery.trim().length > 0 && (
              <div className="pt-2 border-t border-base-200">
                {catalogHits.length === 0 && !catalogBusy ? (
                  <p className="text-xs text-base-content/55 py-2">
                    No matching products or barcodes found for &ldquo;{scanQuery}&rdquo;.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                    {catalogHits.map((hit) => {
                      const opt = formatCatalogOption(hit);
                      const hitPrimaryImg = resolvePrimaryImage(hit);
                      return (
                        <button
                          key={hit.variant_id}
                          type="button"
                          onClick={() => addCatalogItemToCart(hit)}
                          className="text-left p-3 rounded-2xl border border-base-300 bg-base-200/30 hover:border-primary hover:bg-primary/5 transition-all cursor-pointer flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PosPrimaryImage src={hitPrimaryImg} alt={opt.label} size="sm" />
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-base-content truncate">
                                {opt.label}
                              </div>
                              <div className="text-[11px] font-mono text-base-content/60 truncate mt-0.5">
                                {hit.sku || hit.variant_code || `#${hit.variant_id}`}
                                {hit.barcode ? ` • ${hit.barcode}` : ""}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-black text-primary tabular-nums">
                              {formatCurrency(hit.selling_price ?? hit.mrp ?? 0)}
                            </div>
                            <div
                              className={`text-[10px] font-bold tabular-nums ${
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
          </div>

          {/* Cart Items Card */}
          <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 bg-base-200/50 border-b border-base-300 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-base-content">
                Active Billing Cart ({cart.length} items • {formatQty(totals.total_quantity)} qty)
              </h3>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {calculatedLines.length === 0 ? (
              <div className="p-8 sm:p-12 text-center">
                <ScanBarcode className="w-10 h-10 text-base-content/25 mx-auto mb-2" />
                <p className="text-sm font-bold text-base-content">Cart is empty</p>
                <p className="text-xs text-base-content/55 mt-1">
                  Scan a garment barcode or search SKU above to start billing.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-base-200">
                {calculatedLines.map((item, idx) => {
                  const linePrimaryImg = resolvePrimaryImage(item);
                  return (
                  <div key={item.key} className="p-3.5 sm:p-4 space-y-3 hover:bg-base-200/20">
                    <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <PosPrimaryImage
                          src={linePrimaryImg}
                          alt={`${item.product_name}${item.variant_name ? ` — ${item.variant_name}` : ""}`}
                          size="md"
                          onPreview={
                            linePrimaryImg
                              ? (src) =>
                                  setImageViewer({
                                    isOpen: true,
                                    src,
                                    title: item.product_name,
                                    subtitle: [item.variant_name, item.sku].filter(Boolean).join(" • "),
                                  })
                              : null
                          }
                        />
                        <div className="min-w-0">
                          <div className="font-extrabold text-sm text-base-content truncate">
                            {item.product_name}
                          </div>
                          <div className="text-xs text-base-content/60 flex items-center gap-2 flex-wrap mt-0.5">
                            <span>{item.variant_name || `Variant #${item.variant_id}`}</span>
                            {item.sku && (
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-200">
                                {item.sku}
                              </span>
                            )}
                            <span className="text-[11px] font-semibold text-indigo-600">
                              GST: {Number(item.cgst_rate || 0) + Number(item.sgst_rate || 0) + Number(item.igst_rate || 0)}%
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-black text-primary tabular-nums">
                          {formatCurrency(item.line_total)}
                        </span>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Remove Line">
                          <button
                            type="button"
                            onClick={() => setCart((p) => p.filter((_, i) => i !== idx))}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            aria-label="Remove Line"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <StockNumberInput
                        label="Qty"
                        stepper
                        min={0.001}
                        suffix={item.unit_code || "QTY"}
                        size="sm"
                        value={item.quantity}
                        onChange={(val) =>
                          setCart((p) =>
                            p.map((r, i) => (i === idx ? { ...r, quantity: val } : r))
                          )
                        }
                      />
                      <StockNumberInput
                        label="Unit Rate"
                        prefix="₹"
                        min={0}
                        step="0.01"
                        size="sm"
                        value={item.unit_price}
                        onChange={(val) =>
                          setCart((p) =>
                            p.map((r, i) => (i === idx ? { ...r, unit_price: val } : r))
                          )
                        }
                      />
                      <StockNumberInput
                        label="Line Discount"
                        prefix="₹"
                        min={0}
                        step="0.01"
                        size="sm"
                        value={item.discount_amount}
                        onChange={(val) =>
                          setCart((p) =>
                            p.map((r, i) => (i === idx ? { ...r, discount_amount: val } : r))
                          )
                        }
                      />
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Customer, Totals & Split Payment */}
        <div className="xl:col-span-5 2xl:col-span-4 space-y-4 min-w-0">
          {/* Customer & Bill Type Card */}
          <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/65 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-primary shrink-0" /> Customer & Bill Format
              </span>
              <SlidingTabs
                variant="pill"
                size="xs"
                activeTab={saleType}
                onChange={setSaleType}
                tabs={[
                  { id: SALE_TYPES.POS, label: "POS Receipt" },
                  { id: SALE_TYPES.INVOICE, label: "Tax Invoice" },
                ]}
              />
            </div>

            <FormSelect
              value={customerId}
              onChange={handleCustomerChange}
              options={customerOptions}
              placeholder="Walk-in Customer..."
              searchable
              size="sm"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <StockTextInput
                label="Customer Name"
                size="xs"
                value={walkInName}
                onChange={setWalkInName}
                placeholder="Walk-in Customer"
              />
              <StockTextInput
                label="Mobile / Phone"
                size="xs"
                value={walkInPhone}
                onChange={setWalkInPhone}
                placeholder="Optional WhatsApp / Ph..."
              />
            </div>
          </div>

          {/* Totals & Discounts Card */}
          <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <StockNumberInput
                label="Extra Bill Disc"
                prefix="₹"
                min={0}
                step="0.01"
                size="xs"
                value={billDiscount}
                onChange={setBillDiscount}
              />

              <label className="flex items-center gap-2 p-2 rounded-xl border border-base-300 bg-base-200/35 cursor-pointer min-h-8">
                <input
                  type="checkbox"
                  checked={autoRoundOff}
                  onChange={(e) => setAutoRoundOff(e.target.checked)}
                  className="checkbox checkbox-primary checkbox-xs"
                />
                <span className="text-[11px] font-bold">Auto Round Off</span>
              </label>
            </div>

            <div className="p-3.5 rounded-2xl bg-base-200/45 border border-base-300 space-y-1.5 text-xs">
              <div className="flex justify-between text-base-content/70">
                <span>Subtotal</span>
                <span className="font-semibold tabular-nums">{formatCurrency(totals.subtotal)}</span>
              </div>
              {totals.item_discount_amount > 0 && (
                <div className="flex justify-between text-amber-600">
                  <span>Item Discounts</span>
                  <span className="tabular-nums">-{formatCurrency(totals.item_discount_amount)}</span>
                </div>
              )}
              {totals.bill_discount_amount > 0 && (
                <div className="flex justify-between text-amber-600">
                  <span>Bill Discount</span>
                  <span className="tabular-nums">-{formatCurrency(totals.bill_discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base-content/70">
                <span>GST ({isIgst ? "IGST" : "CGST + SGST"})</span>
                <span className="tabular-nums">{formatCurrency(totals.total_tax)}</span>
              </div>
              {totals.round_off !== 0 && (
                <div className="flex justify-between text-base-content/60">
                  <span>Round Off</span>
                  <span className="tabular-nums">{formatCurrency(totals.round_off)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-base-300 flex items-center justify-between">
                <span className="text-sm font-black uppercase text-base-content">Grand Total</span>
                <span className="text-2xl font-black text-primary tabular-nums">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Mode & Collection Card */}
          <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3.5">
            <PaymentModeSelector
              label="Payment Mode"
              methods={paymentMethods}
              selectedId={activeQuickMethod?.id ? String(activeQuickMethod.id) : ""}
              disabledCustomerCredit={!customerId}
              onSelect={(m) => {
                setSelectedQuickMethodId(String(m.id));
                setQuickTenderRef("");
              }}
              onSeedClick={() => setSeedModalOpen(true)}
            />

            {activeQuickMethod && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className={activeQuickMethod.requires_reference ? "sm:col-span-6" : "sm:col-span-8"}>
                    <StockNumberInput
                      label={`${activeQuickMethod.method_type === "cash" ? "Cash" : activeQuickMethod.method_name} amount`}
                      prefix="₹"
                      min={0}
                      step="0.01"
                      placeholder={
                        remainingAfterSplits > 0
                          ? `${activeQuickMethod.method_type === "cash" ? "Cash" : "Tender"} amount (${formatQty(remainingAfterSplits)})`
                          : "0.00"
                      }
                      size="sm"
                      value={quickTenderAmt}
                      onChange={setQuickTenderAmt}
                    />
                  </div>

                  {activeQuickMethod.requires_reference && (
                    <div className="sm:col-span-6">
                      <StockTextInput
                        label="Reference / UTR #"
                        required
                        size="sm"
                        value={quickTenderRef}
                        onChange={setQuickTenderRef}
                        placeholder="Txn / Approval #..."
                      />
                    </div>
                  )}

                  <div className={activeQuickMethod.requires_reference ? "sm:col-span-12" : "sm:col-span-4"}>
                    <div className="tooltip tooltip-top w-full" data-tip="Add as Split Tender">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full h-9"
                        icon={Plus}
                        onClick={() => handleAddQuickPayment()}
                      >
                        {activeQuickMethod.requires_reference ? "Add Split Tender" : "Split"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {payments.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {payments.map((p, idx) => (
                  <div
                    key={p.key}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-emerald-700">{p.method_name}</span>
                      {p.reference_number && (
                        <span className="ml-2 font-mono text-[10px] opacity-75">
                          ({p.reference_number})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-emerald-700 tabular-nums">
                        {formatCurrency(p.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPayments((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:opacity-75 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-base-200 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span>Tendered: {formatCurrency(effectiveTendered)}</span>
              {changeToReturn > 0 ? (
                <span className="text-emerald-600 font-black">
                  Change Return: {formatCurrency(changeToReturn)}
                </span>
              ) : (
                <span className={balanceDue > 0 ? "text-rose-600" : "text-emerald-600"}>
                  Due: {formatCurrency(balanceDue)}
                </span>
              )}
            </div>

            <StockTextInput
              label="Bill Remarks"
              icon={FileText}
              size="xs"
              value={notes}
              onChange={setNotes}
              placeholder="Gift wrap / alteration note..."
            />

            {/* Primary Save & Print CTA */}
            <div className="space-y-2 pt-1">
              <Button
                type="button"
                variant="clip-six"
                size="md"
                icon={Printer}
                loading={savingBusy}
                disabled={cart.length === 0}
                className="w-full"
                onClick={() => handleSubmitSale(SALE_STATUSES.POSTED)}
              >
                Save & Print ({formatCurrency(grandTotal)})
              </Button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={PauseCircle}
                  disabled={savingBusy || cart.length === 0}
                  onClick={() => handleSubmitSale(SALE_STATUSES.HELD)}
                >
                  Hold Bill
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Save}
                  disabled={savingBusy || cart.length === 0}
                  onClick={() => handleSubmitSale(SALE_STATUSES.DRAFT)}
                >
                  Save Draft
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Exchange / Return Shortcuts */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              icon={ArrowRightLeft}
              onClick={() => navigate(`${ROUTES.BILLING}?view=exchanges`)}
            >
              Exchanges Desk
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => navigate(`${ROUTES.BILLING}?view=returns`)}
            >
              Returns Desk
            </Button>
          </div>
        </div>
      </div>

      <OpenPosSessionModal
        isOpen={openShiftModal}
        defaultRegisterId={effectiveRegisterId}
        defaultCompanyId={activeCompanyId ? String(activeCompanyId) : ""}
        saving={openSessionMut.isPending}
        onClose={() => setOpenShiftModal(false)}
        onSubmit={handleOpenShift}
      />

      <PaymentMethodSeedModal
        isOpen={seedModalOpen}
        defaultCompanyId={activeCompanyId ? String(activeCompanyId) : ""}
        seeding={seedTendersMut.isPending}
        onClose={() => setSeedModalOpen(false)}
        onConfirm={async (cid, rowsToSeed, isAllMissing) => {
          try {
            if (isAllMissing) {
              await seedTendersMut.mutateAsync({ company_id: Number(cid) });
            } else {
              const existingResp = await getAllPaymentMethods({ company_id: Number(cid) });
              const existingCodes = new Set(
                extractList(existingResp, ["payment_methods"]).map((m) =>
                  String(m.method_code || "").toUpperCase()
                )
              );
              for (const pm of rowsToSeed) {
                const code = String(pm.method_code || "").toUpperCase();
                if (!existingCodes.has(code)) {
                  await createPaymentMethod({
                    company_id: Number(cid),
                    method_code: code,
                    method_name: pm.method_name,
                    method_type: pm.method_type,
                    requires_reference: Boolean(pm.requires_reference),
                    display_order: Number(pm.display_order || 0),
                    is_active: true,
                  });
                }
              }
              qc.invalidateQueries({ queryKey: queryKeys.paymentMethods.all });
            }
            toast.success("Default payment methods seeded!");
            return true;
          } catch (err) {
            toast.error(extractPosError(err, "Failed to seed tenders"));
            return false;
          }
        }}
      />

      <SaleReceiptModal
        key={`${completedReceiptSale?.id || "idle"}-${printSettings.template}`}
        isOpen={Boolean(completedReceiptSale)}
        saleId={completedReceiptSale?.id}
        initialSale={completedReceiptSale}
        onClose={() => setCompletedReceiptSale(null)}
      />

      <ImageViewerModal
        isOpen={imageViewer.isOpen}
        src={imageViewer.src}
        title={imageViewer.title}
        subtitle={imageViewer.subtitle}
        onClose={() => setImageViewer((p) => ({ ...p, isOpen: false }))}
      />
    </div>
  );
}
