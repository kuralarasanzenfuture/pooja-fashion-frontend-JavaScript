import { useState } from "react";
import { MapPin, Plus, Edit2, Trash2, CheckCircle2, Phone, User } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import {
  useSupplierAddressesBySupplier,
  useCreateSupplierAddress,
  useUpdateSupplierAddress,
  useSetDefaultSupplierBillingAddress,
  useSetDefaultSupplierShippingAddress,
  useUpdateSupplierAddressStatus,
  useDeleteSupplierAddress,
} from "../hooks/useSupplierAddresses.js";
import SupplierAddressModal from "./SupplierAddressModal.jsx";
import {
  SUPPLIER_ADDRESS_LABELS,
  extractList,
  extractSupplierError,
} from "../utils/supplierHelper.js";

const ADDRESS_TYPE_BADGE = {
  office: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300",
  billing: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300",
  warehouse: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  both: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300",
};

export default function SupplierAddressesTab({ supplierId }) {
  const [modal, setModal] = useState({ open: false, data: null });
  const { data: resp, isLoading } = useSupplierAddressesBySupplier(supplierId);
  const createMut = useCreateSupplierAddress();
  const updateMut = useUpdateSupplierAddress();
  const defBillMut = useSetDefaultSupplierBillingAddress();
  const defShipMut = useSetDefaultSupplierShippingAddress();
  const statusMut = useUpdateSupplierAddressStatus();
  const deleteMut = useDeleteSupplierAddress();

  const addresses = extractList(resp, ["addresses"]);

  const handleSave = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: modal.data.id, data: payload });
        toast.success("Supplier address updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Supplier address added.");
      }
      return true;
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to save address."));
      return false;
    }
  };

  const handleSetDefaultBilling = async (addr) => {
    try {
      await defBillMut.mutateAsync(addr.id);
      toast.success("Default billing address updated.");
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  const handleSetDefaultShipping = async (addr) => {
    try {
      await defShipMut.mutateAsync(addr.id);
      toast.success("Default warehouse / dispatch address updated.");
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  const handleToggleStatus = async (addr) => {
    try {
      await statusMut.mutateAsync({ id: addr.id, is_active: !addr.is_active });
      toast.success(`Address ${!addr.is_active ? "activated" : "deactivated"}.`);
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  const handleDelete = async (addr) => {
    try {
      await deleteMut.mutateAsync(addr.id);
      toast.success("Address deleted.");
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  if (isLoading) {
    return (
      <div className="p-10 flex justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-base-content">Offices & Warehouses</h3>
          <p className="text-xs text-base-content/55">
            Supplier billing offices, mill locations, and dispatch godowns
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => setModal({ open: true, data: null })}
        >
          Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 text-center space-y-2">
          <MapPin className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No addresses added yet</p>
          <p className="text-xs text-base-content/50">
            Add the supplier&apos;s mill office or warehouse dispatch address for POs & GRNs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                addr.is_active
                  ? "bg-base-100 border-base-300 shadow-2xs"
                  : "bg-base-200/40 border-base-300 opacity-75"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase border ${
                        ADDRESS_TYPE_BADGE[addr.address_type] || ADDRESS_TYPE_BADGE.office
                      }`}
                    >
                      {SUPPLIER_ADDRESS_LABELS[addr.address_type] || addr.address_type}
                    </span>
                    {addr.address_name && (
                      <span className="text-xs font-bold text-base-content">{addr.address_name}</span>
                    )}
                    {addr.is_default_billing && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" /> Default Billing
                      </span>
                    )}
                    {addr.is_default_shipping && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300">
                        <CheckCircle2 className="w-3 h-3" /> Default Warehouse
                      </span>
                    )}
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(addr.is_active)}
                    onChange={() => handleToggleStatus(addr)}
                    className="toggle toggle-success toggle-xs shrink-0"
                  />
                </div>

                <div className="text-xs text-base-content/85 leading-relaxed">
                  <p className="font-semibold">{addr.address_line1}</p>
                  {addr.address_line2 && <p>{addr.address_line2}</p>}
                  <p>
                    {[addr.city, addr.district, addr.state, addr.postal_code]
                      .filter(Boolean)
                      .join(", ")}
                    {addr.state_code ? ` (State Code: ${addr.state_code})` : ""}
                  </p>
                </div>

                {(addr.contact_person || addr.phone) && (
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-base-content/60">
                    {addr.contact_person && (
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3" /> {addr.contact_person}
                      </span>
                    )}
                    {addr.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {addr.phone}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-base-200 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  {!addr.is_default_billing && addr.is_active && (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultBilling(addr)}
                      className="px-2 py-1 rounded-lg bg-base-200 hover:bg-primary/10 hover:text-primary text-[11px] font-semibold cursor-pointer"
                    >
                      Set Default Billing
                    </button>
                  )}
                  {!addr.is_default_shipping && addr.is_active && (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultShipping(addr)}
                      className="px-2 py-1 rounded-lg bg-base-200 hover:bg-primary/10 hover:text-primary text-[11px] font-semibold cursor-pointer"
                    >
                      Set Default Dispatch
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setModal({ open: true, data: addr })}
                    className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                    aria-label="Edit address"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(addr)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete address"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SupplierAddressModal
        isOpen={modal.open}
        supplierId={supplierId}
        initialData={modal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSave}
      />
    </div>
  );
}

