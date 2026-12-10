import CustomerSearchBar from "../../customers/components/CustomerSearchBar.jsx";

/**
 * SupplierSearchBar
 * Reuses the tactile, shortcut-enabled search input with min-width protection.
 */
export default function SupplierSearchBar(props) {
  return <CustomerSearchBar {...props} />;
}

