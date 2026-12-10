import { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ShoppingBag, ClipboardList, FileText, PackageCheck, ArrowLeft } from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../common/components/tabs/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { ROUTES } from "../../../constants/routes.js";
import { useCreatePurchaseOrder } from "../hooks/usePurchaseOrders.js";
import { useCreateGoodsReceipt } from "../hooks/useGoodsReceipts.js";
import { useCreatePurchaseInvoice } from "../hooks/usePurchaseInvoices.js";
import { PurchaseOrderFormBody } from "../components/PurchaseOrderModal.jsx";
import { GoodsReceiptFormBody } from "../components/GoodsReceiptModal.jsx";
import { PurchaseInvoiceFormBody } from "../components/PurchaseInvoiceModal.jsx";
import { extractEntity, extractPurchaseError } from "../utils/purchaseHelper.js";

const TABS = [
  { id: "po", label: "Purchase Order (PO)", icon: ClipboardList },
  { id: "invoice", label: "Purchase Invoice (Direct)", icon: FileText },
  { id: "grn", label: "Goods Receipt (GRN)", icon: PackageCheck },
];

export default function NewPurchasePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    ["po", "invoice", "grn"].includes(initialTab) ? initialTab : "po"
  );

  const createPO = useCreatePurchaseOrder();
  const createInv = useCreatePurchaseInvoice();
  const createGrn = useCreateGoodsReceipt();

  const handleTabChange = (nextId) => {
    setActiveTab(nextId);
    setSearchParams({ tab: nextId }, { replace: true });
  };

  const tabItems = useMemo(
    () =>
      TABS.map((t) => ({
        id: t.id,
        label: t.label,
        icon: t.icon,
      })),
    []
  );

  const handleCreatePO = async (payload) => {
    try {
      const res = await createPO.mutateAsync(payload);
      const created = extractEntity(res);
      toast.success(res?.message || "Purchase Order created");
      if (created?.id) navigate(`/purchases/orders/${created.id}`);
      else navigate(ROUTES.PURCHASE_ORDERS);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create Purchase Order"));
    }
  };

  const handleCreateInvoice = async (payload) => {
    try {
      const res = await createInv.mutateAsync(payload);
      const created = extractEntity(res);
      toast.success(res?.message || "Purchase Invoice saved");
      if (created?.id) navigate(`/purchases/invoices/${created.id}`);
      else navigate(ROUTES.PURCHASE_INVOICES);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create Purchase Invoice"));
    }
  };

  const handleCreateGrn = async (payload) => {
    try {
      const res = await createGrn.mutateAsync(payload);
      const created = extractEntity(res);
      toast.success(res?.message || "Goods Receipt created");
      if (created?.id) navigate(`/purchases/goods-receipts/${created.id}`);
      else navigate(ROUTES.PURCHASE_GOODS_RECEIPTS);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create Goods Receipt"));
    }
  };

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="New Purchase Entry"
        subtitle="Raise a Purchase Order, book a Direct Tax Invoice, or record Stock Inward GRN"
        icon={ShoppingBag}
        accent="indigo"
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate(ROUTES.PURCHASES)}
          >
            Back to Hub
          </Button>
        }
      />

      <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
        <div className="px-6 pt-4 border-b border-base-200 bg-base-200/30">
          <SlidingTabs tabs={tabItems} activeTab={activeTab} onChange={handleTabChange} />
        </div>

        <AnimatedTabContent activeKey={activeTab}>
          {activeTab === "po" && (
            <PurchaseOrderFormBody
              isEmbeddedPage
              saving={createPO.isPending}
              onSubmit={handleCreatePO}
            />
          )}
          {activeTab === "invoice" && (
            <PurchaseInvoiceFormBody
              isEmbeddedPage
              saving={createInv.isPending}
              onSubmit={handleCreateInvoice}
            />
          )}
          {activeTab === "grn" && (
            <GoodsReceiptFormBody
              isEmbeddedPage
              saving={createGrn.isPending}
              onSubmit={handleCreateGrn}
            />
          )}
        </AnimatedTabContent>
      </div>
    </div>
  );
}
