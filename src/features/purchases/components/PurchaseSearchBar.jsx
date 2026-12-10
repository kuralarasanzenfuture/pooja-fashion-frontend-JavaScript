import CustomerSearchBar from "../../customers/components/CustomerSearchBar.jsx";

/**
 * PurchaseSearchBar
 * Reuses the tactile, shortcut-enabled search input with min-width protection.
 */
export default function PurchaseSearchBar(props) {
  return <CustomerSearchBar {...props} />;
}
