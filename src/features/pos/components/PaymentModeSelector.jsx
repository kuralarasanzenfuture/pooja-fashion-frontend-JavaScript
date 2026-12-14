import {
  Banknote,
  QrCode,
  CreditCard,
  Landmark,
  Receipt,
  UserCheck,
  Gift,
  Wallet,
  Sparkles,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";

const TYPE_ICONS = {
  cash: Banknote,
  upi: QrCode,
  card: CreditCard,
  bank_transfer: Landmark,
  cheque: Receipt,
  customer_credit: UserCheck,
  gift_card: Gift,
  other: Wallet,
};

const SHORT_LABELS = {
  cash: "CASH",
  upi: "UPI / QR",
  card: "CARD",
  bank_transfer: "BANK",
  cheque: "CHEQUE",
  customer_credit: "CREDIT",
  gift_card: "GIFT CARD",
};

function getPaymentTileLabel(method) {
  if (!method) return "";
  const typeKey = String(method.method_type || "").toLowerCase();
  if (SHORT_LABELS[typeKey]) return SHORT_LABELS[typeKey];
  if (method.method_code) return String(method.method_code).toUpperCase();
  return String(method.method_name || "").toUpperCase();
}

export default function PaymentModeSelector({
  label = "Payment Mode",
  methods = [],
  selectedId = "",
  onSelect,
  disabledCustomerCredit = false,
  onSeedClick,
  compact = false,
  className = "",
}) {
  const activeSelectedId =
    selectedId && methods.some((m) => String(m.id) === String(selectedId))
      ? String(selectedId)
      : methods[0]?.id
      ? String(methods[0].id)
      : "";

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-base-content/75">{label}</span>
        {methods.length === 0 && onSeedClick && (
          <Button
            type="button"
            variant="outline"
            size="xs"
            icon={Sparkles}
            onClick={onSeedClick}
          >
            Seed Tenders
          </Button>
        )}
      </div>

      {methods.length === 0 ? (
        <div className="p-4 rounded-2xl border border-dashed border-base-300 bg-base-200/30 text-center text-xs text-base-content/60">
          No payment tenders configured yet. Click &ldquo;Seed Tenders&rdquo; above to add Cash, UPI & Card.
        </div>
      ) : (
        <div
          className={`grid ${
            compact
              ? "grid-cols-3 gap-2"
              : "grid-cols-2 sm:grid-cols-3 gap-2.5"
          }`}
        >
          {methods.map((m) => {
            const typeKey = String(m.method_type || "other").toLowerCase();
            const IconComp = TYPE_ICONS[typeKey] || Wallet;
            const isSelected = String(m.id) === activeSelectedId;
            const isCreditDisabled =
              disabledCustomerCredit && typeKey === "customer_credit";

            return (
              <button
                key={m.id}
                type="button"
                disabled={isCreditDisabled}
                onClick={() => onSelect?.(m)}
                title={
                  isCreditDisabled
                    ? "Select a registered customer first for Customer Credit"
                    : m.method_name
                }
                className={`rounded-xl border ${
                  compact ? "py-2.5 px-2" : "py-3.5 px-2.5"
                } flex flex-col items-center justify-center gap-1.5 transition-all select-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isSelected
                    ? "border-primary bg-primary/8 text-primary shadow-2xs ring-1 ring-primary/25"
                    : "border-base-300/80 bg-base-200/55 text-base-content/75 hover:border-primary/40 hover:bg-base-200/90 hover:text-base-content"
                }`}
              >
                <IconComp
                  className={`${compact ? "w-4 h-4" : "w-5 h-5"} ${
                    isSelected ? "text-primary stroke-[2.2]" : "text-base-content/70"
                  }`}
                />
                <span className="text-[11px] font-extrabold tracking-wide leading-tight text-center truncate max-w-full">
                  {getPaymentTileLabel(m)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
