import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  Package,
  Layers,
  Sparkles,
  Tag,
  Building,
  DollarSign,
  Receipt,
  ScanBarcode,
  Image as ImageIcon,
  Check,
  X,
  AlertCircle,
  HelpCircle,
  Palette,
  Ruler,
  Scissors,
  UploadCloud,
  Star,
  Trash2,
} from "lucide-react";
import FormSelect from "./FormSelect.jsx";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";

/* -------------------------------------------------------------------------- */
/* Constants + sample lookups fallback                                        */
/* -------------------------------------------------------------------------- */

const BARCODE_TYPES = ["INTERNAL", "EAN", "UPC", "CODE128", "CODE39"];
const PRICE_TYPES = ["RETAIL", "WHOLESALE", "SPECIAL", "ONLINE"];

const DEFAULT_LOOKUPS = {
  categories: [],
  subcategories: [],
  brands: [],
  productTypes: [],
  units: [],
  sizeGroups: [],
  sizes: [],
  colors: [],
  materials: [],
  taxes: [],
};

/* -------------------------------------------------------------------------- */
/* Factories + helpers                                                        */
/* -------------------------------------------------------------------------- */

const uid = () => Math.random().toString(36).slice(2, 10);
const str = (v) => (v === null || v === undefined ? "" : String(v));
const toId = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
const toNum = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
const toIso = (v) => (v ? new Date(v).toISOString() : null);
const toText = (v) => (v === null || v === undefined || String(v).trim() === "" ? null : String(v).trim());

const newProduct = () => ({
  company_id: "",
  product_code: "",
  product_name: "",
  category_id: "",
  subcategory_id: "",
  brand_id: "",
  product_type_id: "",
  default_unit_id: "",
  size_group_id: "",
  manufacturer_name: "",
  manufacturer_part_no: "",
  short_description: "",
  description: "",
  is_variant_product: true,
  track_stock: true,
  allow_negative_stock: false,
  is_active: true,
});

const newVariant = (isDefault = false) => ({
  key: uid(),
  sku: "",
  variant_code: "",
  variant_name: "",
  size_group_id: "",
  size_id: "",
  color_id: "",
  material_id: "",
  unit_id: "",
  model_no: "",
  style_code: "",
  weight: "",
  track_stock: true,
  allow_negative_stock: false,
  is_default: isDefault,
  is_active: true,
  barcodes: [],
  prices: [],
  taxes: [],
  images: [],
});

const newBarcode = (isPrimary) => ({
  key: uid(),
  barcode: "",
  barcode_type: "INTERNAL",
  is_primary: isPrimary,
  is_active: true,
});

const newPrice = () => ({
  key: uid(),
  price_type: "RETAIL",
  purchase_price: "",
  cost_price: "",
  mrp: "",
  selling_price: "",
  min_selling_price: "",
  currency_code: "INR",
  effective_from: "",
  effective_to: "",
  is_active: true,
});

const newTax = (isPrimary) => ({
  key: uid(),
  tax_id: "",
  is_primary: isPrimary,
  effective_from: "",
  effective_to: "",
  is_active: true,
});

const isBlankVariant = (v) =>
  !v.sku.trim() &&
  !v.size_id &&
  !v.color_id &&
  !v.material_id &&
  !v.barcodes.length &&
  !v.prices.length &&
  !v.images.length;

/** Exactly one primary when the list is non-empty. */
const fixPrimary = (items) => {
  if (!items.length) return items;
  const idx = items.findIndex((i) => i.is_primary);
  return items.map((i, n) => ({ ...i, is_primary: n === (idx === -1 ? 0 : idx) }));
};

const setPrimary = (items, key) => items.map((i) => ({ ...i, is_primary: i.key === key }));
const patchItem = (items, key, patch) => items.map((i) => (i.key === key ? { ...i, ...patch } : i));
const removeItem = (items, key) => fixPrimary(items.filter((i) => i.key !== key));

/* -------------------------------------------------------------------------- */
/* Validation (mirrors the API rules)                                         */
/* -------------------------------------------------------------------------- */

function validate(form) {
  const e = {};
  const p = form.product;

  if (!p.product_code.trim()) e["product.product_code"] = "Product code is required";
  if (!p.product_name.trim()) e["product.product_name"] = "Product name is required";
  if (!p.category_id) e["product.category_id"] = "Select a category";
  if (!p.default_unit_id) e["product.default_unit_id"] = "Select a default unit";

  const variants = p.is_variant_product ? form.variants : form.variants.slice(0, 1);
  const skus = new Set();
  const barcodes = new Set();

  const checkDates = (row, k) => {
    if (row.effective_from && row.effective_to && new Date(row.effective_to) <= new Date(row.effective_from)) {
      e[`${k}.effective_to`] = "Must be after start";
    }
  };

  variants.forEach((v, i) => {
    const k = `variants.${i}`;
    const sku = v.sku.trim().toLowerCase();
    if (!sku) e[`${k}.sku`] = "SKU is required";
    else if (skus.has(sku)) e[`${k}.sku`] = "Duplicate SKU";
    else skus.add(sku);

    if (v.weight !== "" && Number(v.weight) < 0) e[`${k}.weight`] = "Must be >= 0";

    v.barcodes.forEach((b, j) => {
      const bk = `${k}.barcodes.${j}.barcode`;
      const code = b.barcode.trim();
      if (!code) e[bk] = "Required";
      else if (barcodes.has(code)) e[bk] = "Duplicate barcode";
      else barcodes.add(code);
    });

    v.prices.forEach((pr, j) => {
      const pk = `${k}.prices.${j}`;
      ["purchase_price", "cost_price", "mrp", "selling_price", "min_selling_price"].forEach((f) => {
        if (pr[f] !== "" && Number(pr[f]) < 0) e[`${pk}.${f}`] = "Must be >= 0";
      });
      const sell = toNum(pr.selling_price);
      const min = toNum(pr.min_selling_price);
      const mrp = toNum(pr.mrp);
      if (min !== null && sell !== null && min > sell) e[`${pk}.min_selling_price`] = "Cannot exceed selling price";
      if (mrp !== null && sell !== null && sell > mrp) e[`${pk}.selling_price`] = "Cannot exceed MRP";
      if (pr.currency_code.trim().length !== 3) e[`${pk}.currency_code`] = "3 letters";
      checkDates(pr, pk);
    });

    v.taxes.forEach((t, j) => {
      if (!t.tax_id) e[`${k}.taxes.${j}.tax_id`] = "Select a tax";
      checkDates(t, `${k}.taxes.${j}`);
    });
  });

  form.taxes.forEach((t, j) => {
    if (!t.tax_id) e[`taxes.${j}.tax_id`] = "Select a tax";
    checkDates(t, `taxes.${j}`);
  });

  return e;
}

/* -------------------------------------------------------------------------- */
/* Payload builder                                                            */
/* -------------------------------------------------------------------------- */

function buildImages(items) {
  return fixPrimary(items).map((im, n) => ({
    image_url: im.image_url,
    original_file_name: im.original_file_name,
    mime_type: im.mime_type,
    file_size: im.file_size,
    alt_text: toText(im.alt_text),
    display_order: n,
    is_primary: im.is_primary,
    file: im.file,
  }));
}

function buildTaxes(items) {
  return fixPrimary(items).map((t) => ({
    tax_id: toId(t.tax_id),
    is_primary: t.is_primary,
    effective_from: toIso(t.effective_from),
    effective_to: toIso(t.effective_to),
    is_active: t.is_active,
  }));
}

function buildPayload(form, defaultCompanyId) {
  const p = form.product;
  const source = p.is_variant_product ? form.variants : form.variants.slice(0, 1);
  const defIdx = Math.max(0, source.findIndex((v) => v.is_default));
  const compId = toId(p.company_id) || toId(defaultCompanyId);

  return {
    company_id: compId,
    product: {
      company_id: compId,
      product_code: p.product_code.trim(),
      product_name: p.product_name.trim(),
      category_id: toId(p.category_id),
      subcategory_id: toId(p.subcategory_id),
      brand_id: toId(p.brand_id),
      product_type_id: toId(p.product_type_id),
      default_unit_id: toId(p.default_unit_id),
      size_group_id: toId(p.size_group_id),
      manufacturer_name: toText(p.manufacturer_name),
      manufacturer_part_no: toText(p.manufacturer_part_no),
      short_description: toText(p.short_description),
      description: toText(p.description),
      is_variant_product: p.is_variant_product,
      track_stock: p.track_stock,
      allow_negative_stock: p.allow_negative_stock,
      is_active: p.is_active,
    },
    // Also flatten product keys at top level for backward-compatibility with flat API endpoints
    product_code: p.product_code.trim(),
    product_name: p.product_name.trim(),
    category_id: toId(p.category_id),
    subcategory_id: toId(p.subcategory_id),
    brand_id: toId(p.brand_id),
    product_type_id: toId(p.product_type_id),
    default_unit_id: toId(p.default_unit_id),
    size_group_id: toId(p.size_group_id),
    manufacturer_name: toText(p.manufacturer_name),
    manufacturer_part_no: toText(p.manufacturer_part_no),
    short_description: toText(p.short_description),
    description: toText(p.description),
    is_variant_product: p.is_variant_product,
    track_stock: p.track_stock,
    allow_negative_stock: p.allow_negative_stock,
    is_active: p.is_active,

    variants: source.map((v, i) => ({
      sku: v.sku.trim(),
      variant_code: toText(v.variant_code),
      variant_name: toText(v.variant_name),
      size_group_id: toId(v.size_group_id),
      size_id: toId(v.size_id),
      color_id: toId(v.color_id),
      material_id: toId(v.material_id),
      unit_id: toId(v.unit_id) ?? toId(p.default_unit_id),
      model_no: toText(v.model_no),
      style_code: toText(v.style_code),
      weight: toNum(v.weight),
      track_stock: v.track_stock,
      allow_negative_stock: v.allow_negative_stock,
      is_default: i === defIdx,
      is_active: v.is_active,
      items: [
        {
          sku: v.sku.trim(),
          size_group_id: toId(v.size_group_id) ?? toId(p.size_group_id),
          size_id: toId(v.size_id),
          unit_id: toId(v.unit_id) ?? toId(p.default_unit_id),
          track_stock: v.track_stock,
          allow_negative_stock: v.allow_negative_stock,
          is_default: i === defIdx,
          is_active: v.is_active,
          company_id: compId,
        },
      ],
      barcodes: fixPrimary(v.barcodes).map((b) => ({
        barcode: b.barcode.trim(),
        barcode_type: b.barcode_type,
        is_primary: b.is_primary,
        is_active: b.is_active,
      })),
      prices: v.prices.map((pr) => ({
        price_type: pr.price_type,
        purchase_price: toNum(pr.purchase_price),
        cost_price: toNum(pr.cost_price),
        mrp: toNum(pr.mrp),
        selling_price: toNum(pr.selling_price),
        min_selling_price: toNum(pr.min_selling_price),
        currency_code: pr.currency_code.trim().toUpperCase(),
        effective_from: toIso(pr.effective_from),
        effective_to: toIso(pr.effective_to),
        is_active: pr.is_active,
      })),
      taxes: buildTaxes(v.taxes),
      images: buildImages(v.images),
    })),
    images: buildImages(form.images),
    taxes: buildTaxes(form.taxes),
  };
}

/* -------------------------------------------------------------------------- */
/* Small presentational pieces                                                */
/* -------------------------------------------------------------------------- */

const Field = ({ label, required, error, className = "", children }) => (
  <div className={`flex flex-col gap-1 ${className}`}>
    <span className="text-xs font-bold text-base-content/70">
      {label}
      {required && <span className="text-error font-black"> *</span>}
    </span>
    {children}
    {error && <span className="text-xs text-error font-medium">{error}</span>}
  </div>
);

const Options = ({ list = [], placeholder = "Select" }) => (
  <>
    <option value="">{placeholder}</option>
    {list.map((o) => (
      <option key={o.id} value={String(o.id)}>
        {o.name || o.category_name || o.brand_name || o.tax_name || o.code}
      </option>
    ))}
  </>
);

const Toggle = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center gap-2 select-none">
    <input
      type="checkbox"
      className="toggle toggle-primary toggle-sm"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span className="text-sm font-medium text-base-content/90">{label}</span>
  </label>
);

const StarButton = ({ active, onClick, title = "Set as primary" }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    className={`btn btn-ghost btn-xs btn-square text-lg leading-none ${active ? "text-warning" : "text-base-content/30"}`}
  >
    {active ? "★" : "☆"}
  </button>
);

const RemoveButton = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="btn btn-ghost btn-xs btn-square text-error hover:bg-error/10"
    title="Remove"
  >
    ✕
  </button>
);

const EmptyHint = ({ children }) => (
  <div className="rounded-2xl border border-dashed border-base-300 p-4 text-center text-xs text-base-content/60 bg-base-200/20">
    {children}
  </div>
);

const inputCls = (err) =>
  `input input-bordered input-sm w-full rounded-xl transition-all ${
    err ? "input-error border-error focus:ring-error/20" : "focus:border-primary focus:ring-primary/20"
  }`;
const selectCls = (err) =>
  `select select-bordered select-sm w-full rounded-xl transition-all ${
    err ? "select-error border-error" : "focus:border-primary"
  }`;

/* -------------------------------------------------------------------------- */
/* List editors                                                               */
/* -------------------------------------------------------------------------- */

function BarcodeList({ items, onChange, errors = {}, prefix }) {
  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <EmptyHint>No barcodes yet. Add one to enable hardware scanning at billing counters.</EmptyHint>
      )}
      {items.map((b, j) => (
        <div key={b.key} className="grid grid-cols-12 items-start gap-2 bg-base-200/40 p-2.5 rounded-2xl border border-base-300">
          <div className="col-span-12 sm:col-span-5">
            <input
              className={inputCls(errors[`${prefix}.${j}.barcode`])}
              placeholder="Barcode number (e.g. 890123456789)"
              value={b.barcode}
              onChange={(e) => onChange(patchItem(items, b.key, { barcode: e.target.value }))}
            />
            {errors[`${prefix}.${j}.barcode`] && (
              <span className="text-xs text-error font-medium">{errors[`${prefix}.${j}.barcode`]}</span>
            )}
          </div>
          <div className="col-span-6 sm:col-span-3">
            <FormSelect
              size="sm"
              searchable={false}
              value={b.barcode_type}
              options={BARCODE_TYPES.map((t) => ({ value: t, label: t }))}
              onChange={(val) => onChange(patchItem(items, b.key, { barcode_type: val }))}
              placeholder="Barcode Type"
            />
          </div>
          <div className="col-span-6 flex items-center justify-end gap-1.5 sm:col-span-4">
            <StarButton active={b.is_primary} onClick={() => onChange(setPrimary(items, b.key))} title="Set Primary Barcode" />
            <input
              type="checkbox"
              className="toggle toggle-success toggle-xs"
              title="Active"
              checked={b.is_active}
              onChange={(e) => onChange(patchItem(items, b.key, { is_active: e.target.checked }))}
            />
            <RemoveButton onClick={() => onChange(removeItem(items, b.key))} />
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-outline btn-sm rounded-xl font-bold gap-1 text-xs"
        onClick={() => onChange(fixPrimary([...items, newBarcode(items.length === 0)]))}
      >
        + Add Barcode
      </button>
    </div>
  );
}

function PriceList({ items, onChange, errors = {}, prefix }) {
  const set = (key, patch) => onChange(patchItem(items, key, patch));
  const money = (pr, j, field, label) => (
    <Field label={label} error={errors[`${prefix}.${j}.${field}`]}>
      <input
        type="number"
        min="0"
        step="0.01"
        className={inputCls(errors[`${prefix}.${j}.${field}`])}
        value={pr[field]}
        placeholder="0.00"
        onChange={(e) => set(pr.key, { [field]: e.target.value })}
      />
    </Field>
  );

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <EmptyHint>No pricing tiers defined. Add Retail, Wholesale, or Special pricing.</EmptyHint>
      )}
      {items.map((pr, j) => (
        <div key={pr.key} className="rounded-2xl border border-base-300 bg-base-200/40 p-3.5 space-y-3">
          <div className="flex items-center justify-between border-b border-base-200 pb-2">
            <div className="w-44">
              <FormSelect
                size="sm"
                searchable={false}
                value={pr.price_type}
                options={PRICE_TYPES.map((t) => ({ value: t, label: t }))}
                onChange={(val) => set(pr.key, { price_type: val })}
                placeholder="Price Tier"
              />
            </div>
            <div className="flex items-center gap-2">
              <Toggle label="Active" checked={pr.is_active} onChange={(v) => set(pr.key, { is_active: v })} />
              <RemoveButton onClick={() => onChange(items.filter((i) => i.key !== pr.key))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-6">
            {money(pr, j, "purchase_price", "Purchase (₹)")}
            {money(pr, j, "cost_price", "Cost (₹)")}
            {money(pr, j, "mrp", "MRP (₹)")}
            {money(pr, j, "selling_price", "Selling (₹)")}
            {money(pr, j, "min_selling_price", "Floor Min (₹)")}
            <Field label="Currency" error={errors[`${prefix}.${j}.currency_code`]}>
              <input
                maxLength={3}
                className={`${inputCls(errors[`${prefix}.${j}.currency_code`])} uppercase font-mono font-bold`}
                value={pr.currency_code}
                onChange={(e) => set(pr.key, { currency_code: e.target.value.toUpperCase() })}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Field label="Effective from">
              <input
                type="datetime-local"
                className={inputCls()}
                value={pr.effective_from}
                onChange={(e) => set(pr.key, { effective_from: e.target.value })}
              />
            </Field>
            <Field label="Effective to" error={errors[`${prefix}.${j}.effective_to`]}>
              <input
                type="datetime-local"
                className={inputCls(errors[`${prefix}.${j}.effective_to`])}
                value={pr.effective_to}
                onChange={(e) => set(pr.key, { effective_to: e.target.value })}
              />
            </Field>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-outline btn-sm rounded-xl font-bold gap-1 text-xs"
        onClick={() => onChange([...items, newPrice()])}
      >
        + Add Price Tier
      </button>
    </div>
  );
}

function TaxList({ items, onChange, errors = {}, prefix, taxes = [] }) {
  const set = (key, patch) => onChange(patchItem(items, key, patch));
  return (
    <div className="space-y-2">
      {items.length === 0 && <EmptyHint>No tax slab linked to this item.</EmptyHint>}
      {items.map((t, j) => (
        <div key={t.key} className="grid grid-cols-12 items-start gap-2 bg-base-200/40 p-2.5 rounded-2xl border border-base-300">
          <div className="col-span-12 sm:col-span-4">
            <FormSelect
              size="sm"
              value={str(t.tax_id)}
              options={[
                { value: "", label: "Select GST Tax Slab" },
                ...(taxes || []).map((tx) => ({
                  value: String(tx.id),
                  label: tx.taxName || tx.tax_name || tx.name || `Tax #${tx.id}`,
                  sub: tx.rate !== undefined ? `${tx.rate}%` : "",
                })),
              ]}
              onChange={(val) => set(t.key, { tax_id: val })}
              placeholder="Select GST Tax Slab"
              error={errors[`${prefix}.${j}.tax_id`]}
            />
          </div>
          <div className="col-span-6 sm:col-span-3">
            <input
              type="datetime-local"
              className={inputCls()}
              title="Effective from"
              value={t.effective_from}
              onChange={(e) => set(t.key, { effective_from: e.target.value })}
            />
          </div>
          <div className="col-span-6 sm:col-span-3">
            <input
              type="datetime-local"
              className={inputCls(errors[`${prefix}.${j}.effective_to`])}
              title="Effective to"
              value={t.effective_to}
              onChange={(e) => set(t.key, { effective_to: e.target.value })}
            />
            {errors[`${prefix}.${j}.effective_to`] && (
              <span className="text-xs text-error font-medium">{errors[`${prefix}.${j}.effective_to`]}</span>
            )}
          </div>
          <div className="col-span-12 flex items-center justify-end gap-1.5 sm:col-span-2">
            <StarButton active={t.is_primary} onClick={() => onChange(setPrimary(items, t.key))} title="Set Primary Tax Slab" />
            <input
              type="checkbox"
              className="toggle toggle-success toggle-xs"
              title="Active"
              checked={t.is_active}
              onChange={(e) => set(t.key, { is_active: e.target.checked })}
            />
            <RemoveButton onClick={() => onChange(removeItem(items, t.key))} />
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-outline btn-sm rounded-xl font-bold gap-1 text-xs"
        onClick={() => onChange(fixPrimary([...items, newTax(items.length === 0)]))}
      >
        + Add Tax Slab
      </button>
    </div>
  );
}

function ImageList({ items, onChange, registerUrl, revokeUrl }) {
  const inputRef = useRef(null);

  const handleFiles = (fileList) => {
    const added = Array.from(fileList || [])
      .filter((f) => f.type.startsWith("image/"))
      .map((file) => {
        const url = URL.createObjectURL(file);
        registerUrl(url);
        return {
          key: uid(),
          file,
          image_url: url,
          original_file_name: file.name,
          mime_type: file.type,
          file_size: file.size,
          alt_text: "",
          is_primary: false,
        };
      });
    if (added.length) onChange(fixPrimary([...items, ...added]));
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
      <button
        type="button"
        className="btn btn-outline btn-sm rounded-xl gap-2 text-xs font-bold"
        onClick={() => inputRef.current?.click()}
      >
        <UploadCloud className="w-4 h-4" /> Upload Images
      </button>

      {items.length === 0 ? (
        <EmptyHint>No photos added. The first image uploaded automatically becomes the primary showcase photo.</EmptyHint>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {items.map((im) => (
            <div
              key={im.key}
              className={`rounded-2xl border p-2 bg-base-100 shadow-xs transition-all ${
                im.is_primary ? "border-primary ring-2 ring-primary/20" : "border-base-300"
              }`}
            >
              <div className="relative aspect-square overflow-hidden rounded-xl bg-base-200">
                <img
                  src={im.image_url}
                  alt={im.alt_text || im.original_file_name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute right-1 top-1 flex rounded-full bg-base-100/90 shadow-xs">
                  <StarButton
                    active={im.is_primary}
                    onClick={() => onChange(setPrimary(items, im.key))}
                    title="Set as primary image"
                  />
                  <RemoveButton
                    onClick={() => {
                      revokeUrl(im.image_url);
                      onChange(removeItem(items, im.key));
                    }}
                  />
                </div>
                {im.is_primary && (
                  <span className="badge badge-primary badge-xs font-bold absolute bottom-1 left-1">
                    Primary
                  </span>
                )}
              </div>
              <input
                className="input input-bordered input-xs mt-2 w-full rounded-lg text-xs"
                placeholder="Alt caption"
                value={im.alt_text}
                onChange={(e) => onChange(patchItem(items, im.key, { alt_text: e.target.value }))}
              />
              <p className="mt-1 truncate text-[10px] text-base-content/50">
                {im.original_file_name} · {(im.file_size / 1024).toFixed(0)} KB
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main AddProductModal Component                                             */
/* -------------------------------------------------------------------------- */

export default function AddProductModal({
  open = false,
  onClose,
  onSubmit,
  loading = false,
  lookups,
  initialCompanyId = "",
}) {
  const authUser = useSelector((state) => state.auth?.user);
  const defaultCompanyId = initialCompanyId || authUser?.companyId || authUser?.company_id || "";

  const L = useMemo(() => ({ ...DEFAULT_LOOKUPS, ...(lookups || {}) }), [lookups]);

  const [form, setForm] = useState(() => ({
    product: { ...newProduct(), company_id: defaultCompanyId },
    variants: [newVariant(true)],
    images: [],
    taxes: [],
  }));

  const [errors, setErrors] = useState({});
  const [tab, setTab] = useState("basic");
  const [vIdx, setVIdx] = useState(0);
  const [vTab, setVTab] = useState("details");
  const [showGen, setShowGen] = useState(false);
  const [gen, setGen] = useState({ sizeGroup: "", sizes: [], colors: [], material: "" });
  const blobUrls = useRef(new Set());

  const registerUrl = (u) => blobUrls.current.add(u);
  const revokeUrl = (u) => {
    URL.revokeObjectURL(u);
    blobUrls.current.delete(u);
  };
  const revokeAll = () => {
    blobUrls.current.forEach((u) => URL.revokeObjectURL(u));
    blobUrls.current.clear();
  };

  // Reset every time the modal opens.
  useEffect(() => {
    if (open) {
      setForm({
        product: { ...newProduct(), company_id: defaultCompanyId },
        variants: [newVariant(true)],
        images: [],
        taxes: [],
      });
      setErrors({});
      setTab("basic");
      setVIdx(0);
      setVTab("details");
      setShowGen(false);
      setGen({ sizeGroup: "", sizes: [], colors: [], material: "" });
    } else {
      revokeAll();
    }
  }, [open, defaultCompanyId]);

  useEffect(() => revokeAll, []); // cleanup on unmount

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    open,
    !loading ? onClose : undefined
  );

  if (!isRendered) return null;

  const p = form.product;
  const isVariant = p.is_variant_product;
  const visibleVariants = isVariant ? form.variants : form.variants.slice(0, 1);
  const safeIdx = Math.min(vIdx, visibleVariants.length - 1);
  const v = visibleVariants[safeIdx];

  const err = (k) => errors[k];
  const hasErr = (prefix) => Object.keys(errors).some((k) => k.startsWith(prefix));

  /* ----- state updaters ----- */
  const setProd = (patch) => setForm((f) => ({ ...f, product: { ...f.product, ...patch } }));
  const setVariant = (index, patch) =>
    setForm((f) => ({
      ...f,
      variants: f.variants.map((x, i) => (i === index ? { ...x, ...patch } : x)),
    }));

  const addVariant = () => {
    setForm((f) => ({ ...f, variants: [...f.variants, newVariant(false)] }));
    setVIdx(form.variants.length);
    setVTab("details");
  };

  const removeVariant = (index) => {
    setForm((f) => {
      const list = f.variants.filter((_, i) => i !== index);
      if (!list.length) return { ...f, variants: [newVariant(true)] };
      if (!list.some((x) => x.is_default)) list[0] = { ...list[0], is_default: true };
      return { ...f, variants: list };
    });
    setVIdx(0);
  };

  const makeDefault = (index) =>
    setForm((f) => ({
      ...f,
      variants: f.variants.map((x, i) => ({ ...x, is_default: i === index })),
    }));

  const sizesForGroup = (groupId) =>
    groupId ? L.sizes.filter((s) => String(s.size_group_id) === String(groupId)) : L.sizes;
  const subcategories = p.category_id
    ? L.subcategories.filter((s) => String(s.category_id) === String(p.category_id))
    : L.subcategories;

  const toggleIn = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const generateVariants = () => {
    const sizes = L.sizes.filter((s) => gen.sizes.includes(String(s.id)));
    const colors = L.colors.filter((c) => gen.colors.includes(String(c.id)));
    if (!sizes.length && !colors.length) return;

    setForm((f) => {
      const keep = f.variants.filter((x) => !isBlankVariant(x));
      const exists = new Set(keep.map((x) => `${x.size_id}|${x.color_id}`));
      const created = [];
      (sizes.length ? sizes : [null]).forEach((s) =>
        (colors.length ? colors : [null]).forEach((c) => {
          const combo = `${s ? s.id : ""}|${c ? c.id : ""}`;
          if (exists.has(combo)) return;
          const code = [f.product.product_code || "SKU", s?.name, c?.name]
            .filter(Boolean)
            .join("-")
            .replace(/\s+/g, "")
            .toUpperCase();
          created.push({
            ...newVariant(false),
            sku: code,
            size_group_id: gen.sizeGroup,
            size_id: s ? String(s.id) : "",
            color_id: c ? String(c.id) : "",
            material_id: gen.material,
          });
        })
      );
      const list = [...keep, ...created];
      if (!list.length) return f;
      if (!list.some((x) => x.is_default)) list[0] = { ...list[0], is_default: true };
      return { ...f, variants: list };
    });
    setVIdx(0);
    setShowGen(false);
  };

  /* ----- submit ----- */
  const handleSubmit = () => {
    const e = validate(form);
    setErrors(e);
    const keys = Object.keys(e);
    if (keys.length) {
      if (keys.some((k) => k.startsWith("product."))) setTab("basic");
      else if (keys.some((k) => k.startsWith("variants."))) {
        setTab("variants");
        const first = keys.find((k) => k.startsWith("variants."));
        const [, idx, section] = first.split(".");
        setVIdx(Number(idx));
        setVTab(["barcodes", "prices", "taxes"].includes(section) ? section : "details");
      } else setTab("extras");
      return;
    }
    const payload = buildPayload(form, defaultCompanyId);
    onSubmit?.(payload);
  };

  const tabBtn = (id, label, dot) => (
    <button
      type="button"
      key={id}
      className={`tab font-bold text-xs ${tab === id ? "tab-active bg-primary text-primary-content shadow-xs" : ""}`}
      onClick={() => setTab(id)}
    >
      {label}
      {dot && <span className="badge badge-error badge-xs ml-1.5" />}
    </button>
  );

  const vTabBtn = (id, label, count, dot) => (
    <button
      type="button"
      key={id}
      className={`tab tab-sm font-semibold text-xs ${vTab === id ? "tab-active bg-base-100 shadow-2xs font-bold" : ""}`}
      onClick={() => setVTab(id)}
    >
      {label}
      {count > 0 && <span className="badge badge-ghost badge-xs ml-1 font-mono">{count}</span>}
      {dot && <span className="badge badge-error badge-xs ml-1" />}
    </button>
  );

  return (
    <div
      className={backdropClasses}
      onClick={!loading ? handleClose : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-product-title"
    >
      <div
        className={`relative flex max-h-[92vh] w-full max-w-6xl flex-col p-0 rounded-3xl border border-base-300 shadow-2xl bg-base-100 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-base-200 px-6 py-4 bg-base-100 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold shadow-xs">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 id="add-product-title" className="text-lg font-black text-base-content tracking-tight">
                Add Product
              </h3>
              <p className="text-xs text-base-content/60">
                Register product master, variants, barcodes, pricing tiers, and tax slabs in one step.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle text-base-content/60 hover:text-base-content"
            onClick={handleClose}
            disabled={loading}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 border-b border-base-200 bg-base-200/30">
          <div role="tablist" className="tabs tabs-boxed tabs-box w-fit rounded-2xl bg-base-200 p-1">
            {tabBtn("basic", "Basic Info", hasErr("product."))}
            {tabBtn("variants", `Variants (${visibleVariants.length})`, hasErr("variants."))}
            {tabBtn("extras", "Images & Tax", hasErr("taxes."))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* ---------------- BASIC INFO ---------------- */}
          {tab === "basic" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label="Product Code" required error={err("product.product_code")}>
                  <input
                    className={inputCls(err("product.product_code"))}
                    value={p.product_code}
                    onChange={(e) => setProd({ product_code: e.target.value.toUpperCase() })}
                    placeholder="e.g. PF-SAR-001"
                  />
                </Field>
                <Field label="Product Name" required error={err("product.product_name")} className="md:col-span-2">
                  <input
                    className={inputCls(err("product.product_name"))}
                    value={p.product_name}
                    onChange={(e) => setProd({ product_name: e.target.value })}
                    placeholder="e.g. Pure Kanchipuram Zari Silk Saree"
                  />
                </Field>

                <Field label="Category" required error={err("product.category_id")}>
                  <select
                    className={selectCls(err("product.category_id"))}
                    value={str(p.category_id)}
                    onChange={(e) => setProd({ category_id: e.target.value, subcategory_id: "" })}
                  >
                    <Options list={L.categories} placeholder="Select Category" />
                  </select>
                </Field>
                <Field label="Subcategory">
                  <select
                    className={selectCls()}
                    value={str(p.subcategory_id)}
                    onChange={(e) => setProd({ subcategory_id: e.target.value })}
                    disabled={!p.category_id}
                  >
                    <Options list={subcategories} placeholder="Select Subcategory" />
                  </select>
                </Field>
                <Field label="Brand / Designer">
                  <select
                    className={selectCls()}
                    value={str(p.brand_id)}
                    onChange={(e) => setProd({ brand_id: e.target.value })}
                  >
                    <Options list={L.brands} placeholder="Select Brand" />
                  </select>
                </Field>

                <Field label="Product Type">
                  <select
                    className={selectCls()}
                    value={str(p.product_type_id)}
                    onChange={(e) => setProd({ product_type_id: e.target.value })}
                  >
                    <Options list={L.productTypes} placeholder="Select Product Type" />
                  </select>
                </Field>
                <Field label="Default Unit" required error={err("product.default_unit_id")}>
                  <select
                    className={selectCls(err("product.default_unit_id"))}
                    value={str(p.default_unit_id)}
                    onChange={(e) => setProd({ default_unit_id: e.target.value })}
                  >
                    <Options list={L.units} placeholder="Select Unit" />
                  </select>
                </Field>
                <div />

                <Field label="Manufacturer / Weaver Mill">
                  <input
                    className={inputCls()}
                    value={p.manufacturer_name}
                    onChange={(e) => setProd({ manufacturer_name: e.target.value })}
                    placeholder="e.g. Kanchi Handloom Guild"
                  />
                </Field>
                <Field label="Manufacturer Part / Lot No.">
                  <input
                    className={inputCls()}
                    value={p.manufacturer_part_no}
                    onChange={(e) => setProd({ manufacturer_part_no: e.target.value })}
                    placeholder="e.g. LOT-2026-OCT-881"
                  />
                </Field>
                <div />
              </div>

              <Field label="Short Receipt Tagline">
                <input
                  className="input input-bordered input-sm w-full rounded-xl"
                  value={p.short_description}
                  onChange={(e) => setProd({ short_description: e.target.value })}
                  placeholder="e.g. Traditional wedding silk collection with contrast pallu"
                />
              </Field>
              <Field label="Craftsmanship & Weaving Notes">
                <textarea
                  rows={3}
                  className="textarea textarea-bordered w-full text-sm rounded-xl"
                  value={p.description}
                  onChange={(e) => setProd({ description: e.target.value })}
                  placeholder="Fabric composition, zari type, GSM, artisan origin..."
                />
              </Field>

              <div className="rounded-2xl border border-base-300 bg-base-200/40 p-4">
                <div className="flex flex-wrap gap-x-8 gap-y-3">
                  <Toggle
                    label="Has variants (size / colour / material)"
                    checked={p.is_variant_product}
                    onChange={(val) => setProd({ is_variant_product: val })}
                  />
                  <Toggle
                    label="Track stock at POS"
                    checked={p.track_stock}
                    onChange={(val) => setProd({ track_stock: val })}
                  />
                  <Toggle
                    label="Allow negative stock"
                    checked={p.allow_negative_stock}
                    onChange={(val) => setProd({ allow_negative_stock: val })}
                  />
                  <Toggle
                    label="Active catalog entry"
                    checked={p.is_active}
                    onChange={(val) => setProd({ is_active: val })}
                  />
                </div>
                {!isVariant && (
                  <p className="mt-2 text-xs text-base-content/60">
                    Without variants, single item stock is managed using the first SKU record.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ---------------- VARIANTS ---------------- */}
          {tab === "variants" && (
            <div className="space-y-4">
              {isVariant && (
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className="btn btn-primary btn-sm rounded-xl font-bold" onClick={addVariant}>
                    + Add Variant
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm rounded-xl font-bold gap-1 text-xs"
                    onClick={() => setShowGen((s) => !s)}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Generate from sizes × colours
                  </button>
                </div>
              )}

              {/* Sizes × Colours Generator */}
              {isVariant && showGen && (
                <div className="space-y-3.5 rounded-2xl border border-base-300 bg-base-200/50 p-4 animate-in fade-in-50">
                  <div className="flex items-center justify-between border-b border-base-300 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Matrix Variant Generator
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowGen(false)}
                      className="text-xs text-base-content/50 hover:text-base-content"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Filter by Size Group">
                      <select
                        className={selectCls()}
                        value={gen.sizeGroup}
                        onChange={(e) => setGen({ ...gen, sizeGroup: e.target.value, sizes: [] })}
                      >
                        <Options list={L.sizeGroups} placeholder="All Size Groups" />
                      </select>
                    </Field>
                    <Field label="Material / Fabric (optional)">
                      <select
                        className={selectCls()}
                        value={gen.material}
                        onChange={(e) => setGen({ ...gen, material: e.target.value })}
                      >
                        <Options list={L.materials} placeholder="None" />
                      </select>
                    </Field>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs font-bold text-base-content/70">Select Sizes</p>
                    <div className="flex flex-wrap gap-2">
                      {sizesForGroup(gen.sizeGroup).map((s) => (
                        <label
                          key={s.id}
                          className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-base-300 bg-base-100 px-2.5 py-1 text-xs font-medium"
                        >
                          <input
                            type="checkbox"
                            className="checkbox checkbox-primary checkbox-xs"
                            checked={gen.sizes.includes(String(s.id))}
                            onChange={() => setGen({ ...gen, sizes: toggleIn(gen.sizes, String(s.id)) })}
                          />
                          {s.name}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs font-bold text-base-content/70">Select Colours</p>
                    <div className="flex flex-wrap gap-2">
                      {L.colors.map((c) => (
                        <label
                          key={c.id}
                          className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-base-300 bg-base-100 px-2.5 py-1 text-xs font-medium"
                        >
                          <input
                            type="checkbox"
                            className="checkbox checkbox-primary checkbox-xs"
                            checked={gen.colors.includes(String(c.id))}
                            onChange={() => setGen({ ...gen, colors: toggleIn(gen.colors, String(c.id)) })}
                          />
                          {c.name}
                        </label>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary btn-sm rounded-xl font-bold"
                    onClick={generateVariants}
                    disabled={!gen.sizes.length && !gen.colors.length}
                  >
                    Generate {gen.sizes.length * (gen.colors.length || 1) || gen.colors.length} Variants
                  </button>
                </div>
              )}

              {/* Variant table */}
              <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100">
                <table className="table table-sm">
                  <thead>
                    <tr className="bg-base-200/50 text-[11px] font-bold uppercase text-base-content/60">
                      <th>SKU</th>
                      <th>Size</th>
                      <th>Colour</th>
                      <th>Material</th>
                      <th className="text-center">Default</th>
                      <th className="text-center">Active</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {visibleVariants.map((x, i) => (
                      <tr
                        key={x.key}
                        className={`cursor-pointer hover ${i === safeIdx ? "bg-primary/5 font-semibold" : ""}`}
                        onClick={() => setVIdx(i)}
                      >
                        <td className="font-mono text-xs">
                          {x.sku || <span className="text-base-content/40 font-sans italic">(new variant)</span>}
                          {hasErr(`variants.${i}.`) && <span className="badge badge-error badge-xs ml-2" />}
                        </td>
                        <td>{L.sizes.find((s) => String(s.id) === x.size_id)?.name || "—"}</td>
                        <td>{L.colors.find((c) => String(c.id) === x.color_id)?.name || "—"}</td>
                        <td>{L.materials.find((m) => String(m.id) === x.material_id)?.name || "—"}</td>
                        <td className="text-center">
                          <input
                            type="radio"
                            name="default-variant"
                            className="radio radio-primary radio-xs"
                            checked={x.is_default}
                            onChange={() => makeDefault(i)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </td>
                        <td className="text-center">
                          <input
                            type="checkbox"
                            className="toggle toggle-success toggle-xs"
                            checked={x.is_active}
                            onChange={(e) => setVariant(i, { is_active: e.target.checked })}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </td>
                        <td className="text-right">
                          {isVariant && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs text-error hover:bg-error/10"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                removeVariant(i);
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Variant Sub-Editor */}
              {v && (
                <div className="rounded-2xl border border-base-300 p-4 bg-base-100 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-200 pb-3">
                    <h4 className="text-sm font-black text-base-content">
                      Editing Variant: <span className="font-mono text-primary">{v.sku || "(new variant)"}</span>
                    </h4>
                    <div role="tablist" className="tabs tabs-boxed tabs-box rounded-xl bg-base-200 p-1">
                      {vTabBtn("details", "Details", 0, hasErr(`variants.${safeIdx}.sku`) || hasErr(`variants.${safeIdx}.weight`))}
                      {vTabBtn("barcodes", "Barcodes", v.barcodes.length, hasErr(`variants.${safeIdx}.barcodes`))}
                      {vTabBtn("prices", "Prices", v.prices.length, hasErr(`variants.${safeIdx}.prices`))}
                      {vTabBtn("taxes", "Taxes", v.taxes.length, hasErr(`variants.${safeIdx}.taxes`))}
                      {vTabBtn("images", "Images", v.images.length, false)}
                    </div>
                  </div>

                  {vTab === "details" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <Field label="Variant SKU" required error={err(`variants.${safeIdx}.sku`)}>
                          <input
                            className={inputCls(err(`variants.${safeIdx}.sku`))}
                            value={v.sku}
                            onChange={(e) => setVariant(safeIdx, { sku: e.target.value.toUpperCase() })}
                            placeholder="e.g. PF-SAR-001-RED"
                          />
                        </Field>
                        <Field label="Variant Code">
                          <input
                            className={inputCls()}
                            value={v.variant_code}
                            onChange={(e) => setVariant(safeIdx, { variant_code: e.target.value.toUpperCase() })}
                          />
                        </Field>
                        <Field label="Variant Name">
                          <input
                            className={inputCls()}
                            value={v.variant_name}
                            onChange={(e) => setVariant(safeIdx, { variant_name: e.target.value })}
                            placeholder="e.g. Free Size / Crimson Red / Silk"
                          />
                        </Field>

                        <Field label="Size Group">
                          <select
                            className={selectCls()}
                            value={str(v.size_group_id)}
                            onChange={(e) => setVariant(safeIdx, { size_group_id: e.target.value, size_id: "" })}
                          >
                            <Options list={L.sizeGroups} placeholder="Select Size Group" />
                          </select>
                        </Field>
                        <Field label="Size">
                          <select
                            className={selectCls()}
                            value={str(v.size_id)}
                            onChange={(e) => setVariant(safeIdx, { size_id: e.target.value })}
                          >
                            <Options list={sizesForGroup(v.size_group_id)} placeholder="Select Size" />
                          </select>
                        </Field>
                        <Field label="Colour">
                          <select
                            className={selectCls()}
                            value={str(v.color_id)}
                            onChange={(e) => setVariant(safeIdx, { color_id: e.target.value })}
                          >
                            <Options list={L.colors} placeholder="Select Colour" />
                          </select>
                        </Field>

                        <Field label="Material">
                          <select
                            className={selectCls()}
                            value={str(v.material_id)}
                            onChange={(e) => setVariant(safeIdx, { material_id: e.target.value })}
                          >
                            <Options list={L.materials} placeholder="Select Material" />
                          </select>
                        </Field>
                        <Field label="Unit">
                          <select
                            className={selectCls()}
                            value={str(v.unit_id)}
                            onChange={(e) => setVariant(safeIdx, { unit_id: e.target.value })}
                          >
                            <Options list={L.units} placeholder="Same as product default" />
                          </select>
                        </Field>
                        <Field label="Weight (kg / gsm)" error={err(`variants.${safeIdx}.weight`)}>
                          <input
                            type="number"
                            min="0"
                            step="0.001"
                            className={inputCls(err(`variants.${safeIdx}.weight`))}
                            value={v.weight}
                            onChange={(e) => setVariant(safeIdx, { weight: e.target.value })}
                          />
                        </Field>

                        <Field label="Model No.">
                          <input
                            className={inputCls()}
                            value={v.model_no}
                            onChange={(e) => setVariant(safeIdx, { model_no: e.target.value })}
                          />
                        </Field>
                        <Field label="Style Code">
                          <input
                            className={inputCls()}
                            value={v.style_code}
                            onChange={(e) => setVariant(safeIdx, { style_code: e.target.value })}
                          />
                        </Field>
                      </div>

                      <div className="flex flex-wrap gap-x-8 gap-y-2 pt-2 border-t border-base-200">
                        <Toggle
                          label="Track stock for this variant"
                          checked={v.track_stock}
                          onChange={(val) => setVariant(safeIdx, { track_stock: val })}
                        />
                        <Toggle
                          label="Allow negative stock"
                          checked={v.allow_negative_stock}
                          onChange={(val) => setVariant(safeIdx, { allow_negative_stock: val })}
                        />
                      </div>
                    </div>
                  )}

                  {vTab === "barcodes" && (
                    <BarcodeList
                      items={v.barcodes}
                      errors={errors}
                      prefix={`variants.${safeIdx}.barcodes`}
                      onChange={(items) => setVariant(safeIdx, { barcodes: items })}
                    />
                  )}
                  {vTab === "prices" && (
                    <PriceList
                      items={v.prices}
                      errors={errors}
                      prefix={`variants.${safeIdx}.prices`}
                      onChange={(items) => setVariant(safeIdx, { prices: items })}
                    />
                  )}
                  {vTab === "taxes" && (
                    <TaxList
                      items={v.taxes}
                      taxes={L.taxes}
                      errors={errors}
                      prefix={`variants.${safeIdx}.taxes`}
                      onChange={(items) => setVariant(safeIdx, { taxes: items })}
                    />
                  )}
                  {vTab === "images" && (
                    <ImageList
                      items={v.images}
                      registerUrl={registerUrl}
                      revokeUrl={revokeUrl}
                      onChange={(items) => setVariant(safeIdx, { images: items })}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* ---------------- PRODUCT-LEVEL IMAGES & TAX ---------------- */}
          {tab === "extras" && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-base-300 p-4 bg-base-100">
                <h4 className="mb-1 text-sm font-bold text-base-content">Product Showcase Images</h4>
                <p className="mb-3 text-xs text-base-content/60">
                  Shared catalog photos applied to all variants unless a variant overrides them with its own image gallery.
                </p>
                <ImageList
                  items={form.images}
                  registerUrl={registerUrl}
                  revokeUrl={revokeUrl}
                  onChange={(items) => setForm((f) => ({ ...f, images: items }))}
                />
              </section>

              <section className="rounded-2xl border border-base-300 p-4 bg-base-100">
                <h4 className="mb-1 text-sm font-bold text-base-content">Product Default Tax Slab</h4>
                <p className="mb-3 text-xs text-base-content/60">
                  Applies GST to every variant in POS billing unless a specific variant is mapped to an alternate slab.
                </p>
                <TaxList
                  items={form.taxes}
                  taxes={L.taxes}
                  errors={errors}
                  prefix="taxes"
                  onChange={(items) => setForm((f) => ({ ...f, taxes: items }))}
                />
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-base-200 px-6 py-4 bg-base-100 rounded-b-3xl">
          <p className="text-xs text-base-content/60">
            <span className="font-bold text-base-content">{visibleVariants.length}</span> variant{visibleVariants.length === 1 ? "" : "s"} configured
            {Object.keys(errors).length > 0 && (
              <span className="ml-2 font-bold text-error">
                • Please resolve {Object.keys(errors).length} highlighted field(s)
              </span>
            )}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="px-5 py-2.5 rounded-2xl border border-slate-200 dark:border-base-300 bg-white dark:bg-base-100 hover:bg-slate-50 dark:hover:bg-base-200 text-slate-700 dark:text-base-content font-bold text-xs shadow-xs flex items-center gap-2 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
              onClick={handleClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs shadow-md shadow-indigo-600/30 border border-indigo-400/30 flex items-center gap-2 cursor-pointer transition-all active:scale-95 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <Check className="w-4 h-4 stroke-[2.5]" />
              )}
              <span>Save Product Master</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
