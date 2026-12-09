import { useState } from "react";
import {
  MapPin,
  Plus,
  Copy,
  Check,
  Edit2,
  Trash2,
  Navigation,
  Phone,
  Truck,
  FileText,
  Layers,
  Power,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import {
  useCustomerAddressesByCustomer,
  useCreateCustomerAddress,
  useUpdateCustomerAddress,
  useSetDefaultBillingAddress,
  useSetDefaultShippingAddress,
  useUpdateCustomerAddressStatus,
  useDeleteCustomerAddress,
} from "../hooks/useCustomerAddresses.js";
import CustomerAddressModal from "./CustomerAddressModal.jsx";
import { extractList, extractCustomerError } from "../utils/customerHelper.js";

const ADDRESS_TYPE_STYLES = {
  billing: {
    label: "Billing",
    icon: FileText,
    cls: "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20",
  },
  shipping: {
    label: "Shipping",
    icon: Truck,
    cls: "bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/20",
  },
  both: {
    label: "Billing & Shipping",
    icon: Layers,
    cls: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20",
  },
};

export default function CustomerAddressesTab({ customerId, customerName }) {
  const { data: addrResp, isLoading } = useCustomerAddressesByCustomer(customerId);
  const addresses = extractList(addrResp, ["addresses"]);

  const createMut = useCreateCustomerAddress();
  const updateMut = useUpdateCustomerAddress();
  const billingMut = useSetDefaultBillingAddress();
  const shippingMut = useSetDefaultShippingAddress();
  const statusMut = useUpdateCustomerAddressStatus();
  const deleteMut = useDeleteCustomerAddress();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (addr) => {
    const formatted = [
      addr.address_name,
      addr.address_line1,
      addr.address_line2,
      addr.landmark,
      [addr.city, addr.district, addr.state, addr.postal_code].filter(Boolean).join(", "),
      addr.country || "India",
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard.writeText(formatted);
    setCopiedId(addr.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: editing.id, data: payload });
        toast.success("Customer address updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Customer address added.");
      }
      setModalOpen(false);
      setEditing(null);
      return true;
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to save address."));
      return false;
    }
  };

  const handleSetBilling = async (addr) => {
    try {
      await billingMut.mutateAsync(addr.id);
      toast.success("Updated default billing address.");
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to update default billing."));
    }
  };

  const handleSetShipping = async (addr) => {
    try {
      await shippingMut.mutateAsync(addr.id);
      toast.success("Updated default shipping address.");
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to update default shipping."));
    }
  };

  const handleToggleStatus = async (addr) => {
    try {
      await statusMut.mutateAsync({ id: addr.id, is_active: !addr.is_active });
      toast.success(`Address ${addr.is_active ? "deactivated" : "activated"}.`);
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to update status."));
    }
  };

  const handleDelete = async (addr) => {
    try {
      await deleteMut.mutateAsync({ id: addr.id });
      toast.success("Address removed.");
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to remove address."));
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 flex items-center justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-base-content">
            Billing & Shipping Addresses
          </h3>
          <p className="text-xs text-base-content/60">
            Manage delivery destinations and GST state codes for {customerName || "this customer"}.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <div className="p-10 rounded-3xl bg-base-200/40 border border-base-300 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <MapPin className="w-7 h-7" />
          </div>
          <h4 className="text-sm font-bold text-base-content">No Addresses Recorded</h4>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            Add billing and shipping locations so GST place-of-supply and courier labels populate automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {addresses.map((addr) => {
            const typeCfg = ADDRESS_TYPE_STYLES[addr.address_type] || ADDRESS_TYPE_STYLES.both;
            const TypeIcon = typeCfg.icon;
            const isDefBill = Boolean(addr.is_default_billing);
            const isDefShip = Boolean(addr.is_default_shipping);
            const isActive = addr.is_active !== false;

            return (
              <div
                key={addr.id}
                className={`rounded-3xl p-5 border transition-all flex flex-col justify-between ${
                  isDefBill || isDefShip
                    ? "bg-base-100 border-primary/40 shadow-xs ring-1 ring-primary/15"
                    : "bg-base-100 border-base-300"
                } ${!isActive ? "opacity-65 bg-base-200/40" : ""}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${typeCfg.cls}`}
                      >
                        <TypeIcon className="w-3 h-3" /> {typeCfg.label}
                      </span>
                      {isDefBill && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                          Default Billing
                        </span>
                      )}
                      {isDefShip && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-violet-500/10 text-violet-600 border border-violet-500/20">
                          Default Shipping
                        </span>
                      )}
                      {!isActive && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-500/10 text-rose-600 border border-rose-500/20">
                          Inactive
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy(addr)}
                      className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 hover:text-primary cursor-pointer"
                      aria-label="Copy address"
                    >
                      {copiedId === addr.id ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {addr.address_name && (
                    <p className="text-xs font-extrabold uppercase tracking-wider text-primary mb-1">
                      {addr.address_name}
                    </p>
                  )}
                  <p className="text-sm font-bold text-base-content">{addr.address_line1}</p>
                  {addr.address_line2 && (
                    <p className="text-xs text-base-content/75 mt-0.5">{addr.address_line2}</p>
                  )}
                  {addr.landmark && (
                    <p className="text-xs text-base-content/55 italic flex items-center gap-1 mt-1">
                      <Navigation className="w-3 h-3" /> {addr.landmark}
                    </p>
                  )}
                  <p className="text-xs font-semibold text-base-content/85 mt-2">
                    {[addr.city, addr.district, addr.state].filter(Boolean).join(", ")}
                    {addr.state_code ? ` (${addr.state_code})` : ""}
                    {addr.postal_code ? ` - ${addr.postal_code}` : ""}
                  </p>
                  {(addr.contact_person || addr.phone) && (
                    <p className="text-xs text-base-content/60 mt-1.5 flex items-center gap-2">
                      {addr.contact_person && <span>Attn: {addr.contact_person}</span>}
                      {addr.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {addr.phone}
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="pt-3 mt-4 border-t border-base-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isDefBill && isActive && (
                      <button
                        type="button"
                        onClick={() => handleSetBilling(addr)}
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-base-200 hover:bg-primary/10 hover:text-primary cursor-pointer"
                      >
                        Set Billing Default
                      </button>
                    )}
                    {!isDefShip && isActive && (
                      <button
                        type="button"
                        onClick={() => handleSetShipping(addr)}
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-base-200 hover:bg-primary/10 hover:text-primary cursor-pointer"
                      >
                        Set Shipping Default
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <div className="tooltip tooltip-top" data-tip={isActive ? "Deactivate" : "Activate"}>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(addr)}
                        className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-amber-600 cursor-pointer"
                        aria-label="Toggle address status"
                      >
                        <Power className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="tooltip tooltip-top" data-tip="Edit Address">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(addr);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                        aria-label="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Address">
                      <button
                        type="button"
                        onClick={() => handleDelete(addr)}
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CustomerAddressModal
        isOpen={modalOpen}
        customerId={customerId}
        initialData={editing}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

