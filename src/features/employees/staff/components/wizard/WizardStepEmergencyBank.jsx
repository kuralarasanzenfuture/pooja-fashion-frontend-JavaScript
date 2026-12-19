import { Plus, Trash2, PhoneCall, Landmark, Star, UserCheck } from "lucide-react";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import {
  EMERGENCY_RELATIONSHIPS,
  EMERGENCY_RELATIONSHIP_LABELS,
  EMPLOYEE_BANK_ACCOUNT_TYPES,
  EMPLOYEE_BANK_TYPE_LABELS,
  sanitizeDigits,
} from "../../../shared/utils/employeeHelper.js";
import { WizardField } from "./WizardShared.jsx";
import { wizardInputClass } from "./wizardConstants.js";

export default function WizardStepEmergencyBank({
  data,
  errors,
  employeeFullName = "",
  onAddContactRow,
  onUpdateContactRow,
  onRemoveContactRow,
  onAddBankRow,
  onUpdateBankRow,
  onRemoveBankRow,
}) {
  const relationshipOptions = EMERGENCY_RELATIONSHIPS.map((rel) => ({
    value: rel,
    label: EMERGENCY_RELATIONSHIP_LABELS[rel] || rel,
  }));

  const accountTypeOptions = EMPLOYEE_BANK_ACCOUNT_TYPES.map((t) => ({
    value: t,
    label: EMPLOYEE_BANK_TYPE_LABELS[t] || t,
  }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
      {/* Emergency Contacts Column */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-base-200">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5" /> Emergency Contacts
            </p>
            <p className="text-[11px] text-base-content/55 mt-0.5">
              Family or next-of-kin contacts for urgent workplace emergencies.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddContactRow}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Contact
          </button>
        </div>

        {data.emergency_contacts.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-base-300 bg-base-200/35 text-center text-xs text-base-content/55">
            No emergency contacts added yet. Click <strong>+ Add Contact</strong> to add one.
          </div>
        ) : (
          <div className="space-y-3">
            {data.emergency_contacts.map((contact, idx) => {
              const rowErr = errors[`contact_${contact.key}`];
              return (
                <div
                  key={contact.key}
                  className="p-4 rounded-2xl border border-base-300 bg-base-200/35 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-base-content">
                        Emergency Contact #{idx + 1}
                      </span>
                      {contact.is_primary && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300/70">
                          <Star className="w-2.5 h-2.5 fill-current" /> Primary
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveContactRow(contact.key)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/50 hover:text-rose-600 transition-colors cursor-pointer"
                      aria-label="Remove contact"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <WizardField label="Contact Name" required>
                      <input
                        type="text"
                        className={wizardInputClass(false)}
                        placeholder="e.g. Subramanian R"
                        maxLength={150}
                        value={contact.contact_name}
                        onChange={(e) => onUpdateContactRow(contact.key, "contact_name", e.target.value)}
                      />
                    </WizardField>

                    <WizardField label="Relationship" required>
                      <FormSelect
                        value={contact.relationship}
                        options={relationshipOptions}
                        onChange={(val) => onUpdateContactRow(contact.key, "relationship", val || "father")}
                        searchable={false}
                        size="md"
                      />
                    </WizardField>

                    <WizardField label="Mobile Number" required>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className={wizardInputClass(false, "font-mono tabular-nums")}
                        placeholder="10-digit mobile"
                        maxLength={15}
                        value={contact.mobile}
                        onChange={(e) =>
                          onUpdateContactRow(contact.key, "mobile", sanitizeDigits(e.target.value, 15))
                        }
                      />
                    </WizardField>

                    <WizardField label="Alternate Mobile">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className={wizardInputClass(false, "font-mono tabular-nums")}
                        placeholder="Optional alternate phone"
                        maxLength={15}
                        value={contact.alternate_mobile}
                        onChange={(e) =>
                          onUpdateContactRow(
                            contact.key,
                            "alternate_mobile",
                            sanitizeDigits(e.target.value, 15)
                          )
                        }
                      />
                    </WizardField>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-base-content/75 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(contact.is_primary)}
                      onChange={(e) => onUpdateContactRow(contact.key, "is_primary", e.target.checked)}
                      className="checkbox checkbox-primary checkbox-xs"
                    />
                    <span>Primary Emergency Contact</span>
                  </label>

                  {rowErr && <p className="text-[11px] font-medium text-rose-500">{rowErr}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Salary & Bank Accounts Column */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-base-200">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5" /> Salary & Bank Accounts
            </p>
            <p className="text-[11px] text-base-content/55 mt-0.5">
              Encrypted bank details for salary payout (NEFT / IMPS / RTGS).
            </p>
          </div>
          <button
            type="button"
            onClick={onAddBankRow}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Bank Account
          </button>
        </div>

        {data.bank_accounts.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-base-300 bg-base-200/35 text-center text-xs text-base-content/55">
            No bank account linked yet. Click <strong>+ Add Bank Account</strong> to configure salary payout details.
          </div>
        ) : (
          <div className="space-y-3">
            {data.bank_accounts.map((bank, idx) => {
              const rowErr = errors[`bank_${bank.key}`];
              const isExistingMasked = Boolean(
                bank.id && !bank.account_number_editable && bank.account_number_masked
              );
              return (
                <div
                  key={bank.key}
                  className="p-4 rounded-2xl border border-base-300 bg-base-200/35 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-base-content">
                        Bank Account #{idx + 1}
                      </span>
                      {bank.is_primary && bank.is_active && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300/70">
                          <Star className="w-2.5 h-2.5 fill-current" /> Primary Salary
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveBankRow(bank.key)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/50 hover:text-rose-600 transition-colors cursor-pointer"
                      aria-label="Remove bank account"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <WizardField label="Bank Name" required>
                      <input
                        type="text"
                        className={wizardInputClass(false)}
                        placeholder="e.g. State Bank of India"
                        maxLength={150}
                        value={bank.bank_name}
                        onChange={(e) => onUpdateBankRow(bank.key, "bank_name", e.target.value)}
                      />
                    </WizardField>

                    <WizardField label="Branch Name">
                      <input
                        type="text"
                        className={wizardInputClass(false)}
                        placeholder="e.g. T. Nagar Branch"
                        maxLength={150}
                        value={bank.branch_name}
                        onChange={(e) => onUpdateBankRow(bank.key, "branch_name", e.target.value)}
                      />
                    </WizardField>

                    <WizardField
                      label="Account Holder Name"
                      required
                      hint={
                        employeeFullName && !bank.account_holder_name ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBankRow(bank.key, "account_holder_name", employeeFullName)
                            }
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            <UserCheck className="w-3 h-3" /> Use Staff Name
                          </button>
                        ) : (
                          ""
                        )
                      }
                    >
                      <input
                        type="text"
                        className={wizardInputClass(false)}
                        placeholder="Beneficiary name"
                        maxLength={150}
                        value={bank.account_holder_name}
                        onChange={(e) =>
                          onUpdateBankRow(bank.key, "account_holder_name", e.target.value)
                        }
                      />
                    </WizardField>

                    <WizardField label="Account Type">
                      <FormSelect
                        value={bank.account_type}
                        options={accountTypeOptions}
                        onChange={(val) => onUpdateBankRow(bank.key, "account_type", val || "salary")}
                        searchable={false}
                        size="md"
                      />
                    </WizardField>

                    <WizardField
                      label="Account Number"
                      required={!isExistingMasked}
                      hint={isExistingMasked ? `Saved: ${bank.account_number_masked}` : ""}
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className={wizardInputClass(false, "font-mono tabular-nums")}
                        placeholder={
                          isExistingMasked
                            ? `${bank.account_number_masked} (leave blank to keep)`
                            : "Digits only (9-18 digits)"
                        }
                        maxLength={30}
                        value={bank.account_number}
                        onChange={(e) =>
                          onUpdateBankRow(
                            bank.key,
                            "account_number",
                            sanitizeDigits(e.target.value, 30)
                          )
                        }
                      />
                    </WizardField>

                    <WizardField label="IFSC Code" hint="11 chars e.g. SBIN0001234">
                      <input
                        type="text"
                        maxLength={11}
                        className={wizardInputClass(false, "font-mono uppercase placeholder:normal-case")}
                        placeholder="SBIN0001234"
                        value={bank.ifsc_code}
                        onChange={(e) =>
                          onUpdateBankRow(bank.key, "ifsc_code", e.target.value.toUpperCase())
                        }
                      />
                    </WizardField>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-base-content/75 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(bank.is_primary)}
                        disabled={!bank.is_active}
                        onChange={(e) => onUpdateBankRow(bank.key, "is_primary", e.target.checked)}
                        className="checkbox checkbox-primary checkbox-xs"
                      />
                      <span>Primary Salary Account</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-base-content/75 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(bank.is_active)}
                        onChange={(e) => onUpdateBankRow(bank.key, "is_active", e.target.checked)}
                        className="toggle toggle-success toggle-xs"
                      />
                      <span>Active</span>
                    </label>
                  </div>

                  {rowErr && <p className="text-[11px] font-medium text-rose-500">{rowErr}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
