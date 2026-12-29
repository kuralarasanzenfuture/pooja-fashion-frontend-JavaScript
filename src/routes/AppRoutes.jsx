import { Route, Routes } from "react-router-dom";
import LoginPage from "../features/auth/pages/LoginPage.jsx";
import DashboardPage from "../features/dashboard/pages/DashboardPage.jsx";
import DashboardLayout from "../common/layouts/DashboardLayout.jsx";
import SettingsPage from "../common/pages/settings/SettingsPage.jsx";
import CompanyPage from "../features/company/pages/CompanyPage.jsx";
import CompanyViewPage from "../features/company/pages/CompanyViewPage.jsx";
import BankMasterPage from "../features/bank-master/pages/BankMasterPage.jsx";
import CategoriesPage from "../features/product-masters/categories/pages/CategoriesPage.jsx";
import CategoryViewPage from "../features/product-masters/categories/pages/CategoryViewPage.jsx";
import {
  SubCategoriesPage,
  SubCategoryViewPage,
} from "../features/product-masters/sub-categories/index.js";
import {
  BrandsPage,
  BrandViewPage,
} from "../features/product-masters/brand/index.js";
import {
  SizeGroupsPage,
  SizeGroupViewPage,
} from "../features/product-masters/size_groups/index.js";
import {
  SizesPage,
  SizeViewPage,
} from "../features/product-masters/sizes/index.js";
import {
  ColorsPage,
  ColorViewPage,
} from "../features/product-masters/colors/index.js";
import {
  MaterialsPage,
  MaterialViewPage,
} from "../features/product-masters/materials/index.js";
import {
  UnitsPage,
  UnitViewPage,
} from "../features/product-masters/units/index.js";
import {
  ProductTypesPage,
  ProductTypeViewPage,
} from "../features/product-masters/product-types/index.js";
import {
  TaxesPage,
  TaxViewPage,
} from "../features/product-masters/taxes/index.js";
import {
  DiscountsPage,
  DiscountViewPage,
} from "../features/product-masters/discounts/index.js";
import {
  ProductDiscountsPage,
  ProductDiscountViewPage,
} from "../features/product-masters/product-discounts/index.js";
import { PriceHistoryPage } from "../features/product-masters/price-history/index.js";
import { ProductPricesPage } from "../features/product-masters/product-prices/index.js";
import {
  ProductBarcodesPage,
  PrintLabelsPage,
  BarcodeGeneratorPage,
  BarcodeTemplatesPage,
  LabelTemplatesPage,
  PrintHistoryPage,
  BarcodeSettingsPage,
} from "../features/product-masters/product-barcodes/index.js";
import { ProductImagesPage } from "../features/product-masters/product-images/index.js";
import {
  ProductsPage,
  ProductViewPage,
  ProductFormPage,
} from "../features/product-masters/products/index.js";
import {
  ProductVariantsPage,
  ProductVariantViewPage,
} from "../features/product-masters/product-variants/index.js";
import {
  CustomersPage,
  CustomerFormPage,
  CustomerViewPage,
  CustomerGroupsPage,
  CustomerTransactionsPage,
  CustomerReceiptsPage,
  CustomerDuePage,
  CustomerStatementsPage,
} from "../features/customers/index.js";
import {
  SuppliersPage,
  SupplierFormPage,
  SupplierViewPage,
  SupplierGroupsPage,
  SupplierTransactionsPage,
  SupplierPaymentsPage,
  SupplierDuePage,
  SupplierStatementsPage,
} from "../features/suppliers/index.js";
import {
  PurchaseDashboardPage,
  NewPurchasePage,
  PurchaseOrdersPage,
  PurchaseOrderViewPage,
  GoodsReceiptsPage,
  GoodsReceiptViewPage,
  PurchaseInvoicesPage,
  PurchaseInvoiceViewPage,
  PurchasePaymentsPage,
  PurchaseReturnsPage,
} from "../features/purchases/index.js";
import {
  StockOverviewPage,
  StockLocationsPage,
  StockMovementsPage,
  StockTransfersPage,
  StockAdjustmentsPage,
  StockCountsPage,
  StockReservationsPage,
} from "../features/stock/index.js";
import {
  POSBillingPage,
  SalesDashboardPage,
  POSSalesPage,
  POSRegistersSessionsPage,
  PaymentMethodsPage,
  InvoiceTemplatesPage,
  SalesReturnsPage,
  SalesExchangesPage,
} from "../features/pos/index.js";
import {
  DepartmentsPage,
  DesignationsPage,
  EmployeesPage,
  EmployeeFormPage,
  EmployeeViewPage,
  EmployeeDocumentsPage,
  EmployeeShiftsPage,
  ShiftAssignmentsPage,
  SalaryHistoryPage,
  EmployeeAttendancePage,
  EmployeeDashboardPage,
  AttendanceReportsPage,
} from "../features/employees/index.js";
import RolesPage from "../features/roles/pages/RolesPage.jsx";
import UsersPage from "../features/users/pages/UsersPage.jsx";
import UserViewPage from "../features/users/pages/UserViewPage.jsx";
import UserSecurityPage from "../features/users/pages/UserSecurityPage.jsx";
import { AuditLogsPage } from "../features/auditLogs/index.js";
import { PermissionsPage } from "../features/permissions/index.js";
import {
  ReportsHubPage,
  SalesReportsPage,
  PurchaseReportsPage,
  InventoryReportsPage,
  CustomerReportsPage,
  SupplierReportsPage,
  FinanceReportsPage,
  TaxReportsPage,
} from "../features/reports/index.js";
import {
  AnalyticsHubPage,
  SalesAnalyticsPage,
  ProductAnalyticsPage,
  InventoryAnalyticsPage,
  CustomerAnalyticsPage,
  SupplierAnalyticsPage,
  ProfitAnalyticsPage,
} from "../features/analytics/index.js";
import NotFoundPage from "../common/pages/404/NotFoundPage.jsx";
import Error500Page from "../common/pages/500/Error500Page.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";
import RoleProtectedRoute from "./RoleProtectedRoute.jsx";
import PublicRoute from "./PublicRoute.jsx";
import { ROUTES } from "../constants/routes.js";


export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes (Accessible only when NOT logged in) */}
      <Route element={<PublicRoute />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
      </Route>

      {/* Protected Routes (Requires authentication) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
          <Route path={ROUTES.CUSTOMERS} element={<CustomersPage />} />
          <Route path={ROUTES.CUSTOMER_NEW} element={<CustomerFormPage mode="create" />} />
          <Route path="/customers/new" element={<CustomerFormPage mode="create" />} />
          <Route path={ROUTES.CUSTOMER_EDIT} element={<CustomerFormPage mode="edit" />} />
          <Route path="/customers/edit/:id" element={<CustomerFormPage mode="edit" />} />
          <Route path={ROUTES.CUSTOMER_GROUPS} element={<CustomerGroupsPage />} />
          <Route path="/customers/groups" element={<CustomerGroupsPage />} />
          <Route path={ROUTES.CUSTOMER_TRANSACTIONS} element={<CustomerTransactionsPage />} />
          <Route path="/customers/transactions" element={<CustomerTransactionsPage />} />
          <Route path={ROUTES.CUSTOMER_PAYMENTS} element={<CustomerReceiptsPage />} />
          <Route path="/customers/payments" element={<CustomerReceiptsPage />} />
          <Route path={ROUTES.CUSTOMER_DUE} element={<CustomerDuePage />} />
          <Route path="/customers/due" element={<CustomerDuePage />} />
          <Route path="/finance/receivables" element={<CustomerDuePage />} />
          <Route path={ROUTES.CUSTOMER_HISTORY} element={<CustomerTransactionsPage historyMode={true} />} />
          <Route path="/customers/history" element={<CustomerTransactionsPage historyMode={true} />} />
          <Route path={ROUTES.CUSTOMER_STATEMENTS} element={<CustomerStatementsPage />} />
          <Route path="/customers/statements" element={<CustomerStatementsPage />} />
          <Route path={ROUTES.CUSTOMER_VIEW} element={<CustomerViewPage />} />
          <Route path={ROUTES.CUSTOMER_VIEW_ALT} element={<CustomerViewPage />} />
          <Route path="/customers/view/:id" element={<CustomerViewPage />} />
          <Route path={ROUTES.PRODUCTS} element={<ProductsPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path={ROUTES.PRODUCT_VARIANTS} element={<ProductVariantsPage />} />
          <Route path="/products/variants" element={<ProductVariantsPage />} />
          <Route path={ROUTES.PRODUCT_VARIANT_VIEW} element={<ProductVariantViewPage />} />
          <Route path={ROUTES.PRODUCT_VARIANT_VIEW_ALT} element={<ProductVariantViewPage />} />
          <Route path="/products/variants/:id" element={<ProductVariantViewPage />} />
          <Route path="/products/variants/view/:id" element={<ProductVariantViewPage />} />
          <Route path={ROUTES.PRODUCT_NEW} element={<ProductFormPage mode="create" />} />
          <Route path={ROUTES.PRODUCT_ADD} element={<ProductFormPage mode="create" />} />
          <Route path={ROUTES.PRODUCT_CREATE} element={<ProductFormPage mode="create" />} />
          <Route path="/products/new" element={<ProductFormPage mode="create" />} />
          <Route path="/products/add" element={<ProductFormPage mode="create" />} />
          <Route path="/products/create" element={<ProductFormPage mode="create" />} />
          <Route path={ROUTES.PRODUCT_EDIT} element={<ProductFormPage mode="edit" />} />
          <Route path="/products/edit/:id" element={<ProductFormPage mode="edit" />} />
          <Route path={ROUTES.PRODUCT_VIEW} element={<ProductViewPage />} />
          <Route path={ROUTES.PRODUCT_VIEW_ALT} element={<ProductViewPage />} />
          <Route path="/products/:id" element={<ProductViewPage />} />
          <Route path="/products/view/:id" element={<ProductViewPage />} />
          <Route path={ROUTES.BILLING} element={<POSBillingPage />} />
          <Route path={ROUTES.POS} element={<POSBillingPage />} />
          <Route path={ROUTES.POS_REGISTERS} element={<POSRegistersSessionsPage key="pos-reg" defaultTab="registers" />} />
          <Route path={ROUTES.POS_SESSIONS} element={<POSRegistersSessionsPage key="pos-ses" defaultTab="sessions" />} />
          <Route path={ROUTES.POS_PAYMENT_METHODS} element={<PaymentMethodsPage />} />
          <Route path={ROUTES.POS_INVOICE_TEMPLATES} element={<InvoiceTemplatesPage />} />
          <Route path={ROUTES.SALES} element={<SalesDashboardPage />} />
          <Route path={ROUTES.SALES_ALL} element={<POSSalesPage key="sales-all" presetMode="all" />} />
          <Route path={ROUTES.SALES_RETURNS} element={<SalesReturnsPage />} />
          <Route path={ROUTES.SALES_PAYMENTS} element={<POSSalesPage key="sales-pay" presetMode="payments" />} />
          <Route path={ROUTES.SALES_EXCHANGES} element={<SalesExchangesPage />} />
          <Route path={ROUTES.SALES_CANCELLED} element={<POSSalesPage key="sales-cancel" presetMode="cancelled" />} />
          <Route path={ROUTES.STOCK} element={<StockOverviewPage key="stock-overview" mode="overview" />} />
          <Route path={ROUTES.STOCK_BRANCHES} element={<StockOverviewPage key="stock-branches" mode="branches" />} />
          <Route path={ROUTES.STOCK_LOCATIONS} element={<StockLocationsPage />} />
          <Route path={ROUTES.STOCK_IN} element={<StockMovementsPage key="stock-in" initialDirection="in" />} />
          <Route path={ROUTES.STOCK_OUT} element={<StockMovementsPage key="stock-out" initialDirection="out" />} />
          <Route path={ROUTES.STOCK_TRANSFER} element={<StockTransfersPage />} />
          <Route path={ROUTES.STOCK_ADJUSTMENT} element={<StockAdjustmentsPage key="stock-adj" presetReason="" />} />
          <Route path={ROUTES.STOCK_DAMAGED} element={<StockAdjustmentsPage key="stock-damaged" presetReason="damaged" />} />
          <Route path={ROUTES.STOCK_LOST} element={<StockAdjustmentsPage key="stock-lost" presetReason="missing" />} />
          <Route path={ROUTES.STOCK_LOW} element={<StockOverviewPage key="stock-low" mode="low" />} />
          <Route path={ROUTES.STOCK_OUT_OF_STOCK} element={<StockOverviewPage key="stock-oos" mode="out_of_stock" />} />
          <Route path={ROUTES.STOCK_VALUATION} element={<StockOverviewPage key="stock-val" mode="valuation" />} />
          <Route path={ROUTES.STOCK_MOVEMENTS} element={<StockMovementsPage key="stock-all" initialDirection="all" />} />
          <Route path={ROUTES.STOCK_COUNTS} element={<StockCountsPage />} />
          <Route path={ROUTES.STOCK_RESERVATIONS} element={<StockReservationsPage />} />
          <Route path={ROUTES.PURCHASES} element={<PurchaseDashboardPage />} />
          <Route path={ROUTES.PURCHASE_NEW} element={<NewPurchasePage />} />
          <Route path={ROUTES.PURCHASE_ORDERS} element={<PurchaseOrdersPage />} />
          <Route path={ROUTES.PURCHASE_ORDER_VIEW} element={<PurchaseOrderViewPage />} />
          <Route path={ROUTES.PURCHASE_GOODS_RECEIPTS} element={<GoodsReceiptsPage />} />
          <Route path={ROUTES.PURCHASE_GRN_VIEW} element={<GoodsReceiptViewPage />} />
          <Route path={ROUTES.PURCHASE_INVOICES} element={<PurchaseInvoicesPage />} />
          <Route path={ROUTES.PURCHASE_INVOICE_VIEW} element={<PurchaseInvoiceViewPage />} />
          <Route path={ROUTES.PURCHASE_PAYMENTS} element={<PurchasePaymentsPage />} />
          <Route path={ROUTES.PURCHASE_RETURNS} element={<PurchaseReturnsPage />} />
          <Route path={ROUTES.SUPPLIERS} element={<SuppliersPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path={ROUTES.SUPPLIER_NEW} element={<SupplierFormPage mode="create" />} />
          <Route path="/suppliers/new" element={<SupplierFormPage mode="create" />} />
          <Route path={ROUTES.SUPPLIER_EDIT} element={<SupplierFormPage mode="edit" />} />
          <Route path="/suppliers/edit/:id" element={<SupplierFormPage mode="edit" />} />
          <Route path={ROUTES.SUPPLIER_GROUPS} element={<SupplierGroupsPage />} />
          <Route path="/suppliers/groups" element={<SupplierGroupsPage />} />
          <Route path={ROUTES.SUPPLIER_TRANSACTIONS} element={<SupplierTransactionsPage />} />
          <Route path="/suppliers/transactions" element={<SupplierTransactionsPage />} />
          <Route path="/purchases/transactions" element={<SupplierTransactionsPage />} />
          <Route path={ROUTES.SUPPLIER_PAYMENTS} element={<SupplierPaymentsPage />} />
          <Route path="/suppliers/payments" element={<SupplierPaymentsPage />} />
          <Route path={ROUTES.SUPPLIER_DUE} element={<SupplierDuePage />} />
          <Route path="/suppliers/due" element={<SupplierDuePage />} />
          <Route path="/finance/payables" element={<SupplierDuePage />} />
          <Route path={ROUTES.SUPPLIER_HISTORY} element={<SupplierTransactionsPage historyMode={true} />} />
          <Route path="/suppliers/history" element={<SupplierTransactionsPage historyMode={true} />} />
          <Route path={ROUTES.SUPPLIER_STATEMENTS} element={<SupplierStatementsPage />} />
          <Route path="/suppliers/statements" element={<SupplierStatementsPage />} />
          <Route path={ROUTES.SUPPLIER_VIEW} element={<SupplierViewPage />} />
          <Route path={ROUTES.SUPPLIER_VIEW_ALT} element={<SupplierViewPage />} />
          <Route path="/suppliers/view/:id" element={<SupplierViewPage />} />
          <Route path={ROUTES.EMPLOYEES} element={<EmployeesPage />} />
          <Route path={ROUTES.EMPLOYEE_NEW} element={<EmployeeFormPage mode="create" />} />
          <Route path={ROUTES.EMPLOYEE_EDIT} element={<EmployeeFormPage mode="edit" />} />
          <Route path={ROUTES.EMPLOYEE_DEPARTMENTS} element={<DepartmentsPage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
          <Route path={ROUTES.EMPLOYEE_DESIGNATIONS} element={<DesignationsPage />} />
          <Route path="/designations" element={<DesignationsPage />} />
          <Route path={ROUTES.EMPLOYEE_DOCUMENTS} element={<EmployeeDocumentsPage />} />
          <Route path={ROUTES.EMPLOYEE_SHIFTS} element={<EmployeeShiftsPage />} />
          <Route path="/shifts" element={<EmployeeShiftsPage />} />
          <Route path={ROUTES.EMPLOYEE_SHIFT_ASSIGNMENTS} element={<ShiftAssignmentsPage />} />
          <Route path="/shift-assignments" element={<ShiftAssignmentsPage />} />
          <Route path={ROUTES.EMPLOYEE_SALARY_HISTORY} element={<SalaryHistoryPage />} />
          <Route path="/salary-history" element={<SalaryHistoryPage />} />
          <Route path={ROUTES.EMPLOYEE_VIEW} element={<EmployeeViewPage />} />
          <Route path={ROUTES.EMPLOYEE_VIEW_ALT} element={<EmployeeViewPage />} />
          <Route
            path={ROUTES.ATTENDANCE}
            element={<EmployeeAttendancePage key="att-daily" defaultTab="attendance" />}
          />
          <Route
            path={ROUTES.EMPLOYEE_ATTENDANCE}
            element={<EmployeeAttendancePage key="emp-att-daily" defaultTab="attendance" />}
          />
          <Route
            path={ROUTES.EMPLOYEE_ATTENDANCE_LOGS}
            element={<EmployeeAttendancePage key="emp-att-logs" defaultTab="logs" />}
          />
          <Route
            path="/attendance-logs"
            element={<EmployeeAttendancePage key="att-logs-alias" defaultTab="logs" />}
          />
          <Route
            path={ROUTES.EMPLOYEE_DASHBOARD}
            element={<EmployeeDashboardPage />}
          />
          <Route
            path={ROUTES.EMPLOYEE_ATTENDANCE_REPORTS}
            element={<AttendanceReportsPage />}
          />
          <Route
            path={ROUTES.EMPLOYEE_REPORTS}
            element={<AttendanceReportsPage />}
          />
          <Route
            path="/attendance-reports"
            element={<AttendanceReportsPage />}
          />
          <Route path={ROUTES.REPORTS} element={<ReportsHubPage />} />
          <Route path="/reports/sales/:reportKey" element={<SalesReportsPage />} />
          <Route path="/reports/purchases/:reportKey" element={<PurchaseReportsPage />} />
          <Route path="/reports/inventory/:reportKey" element={<InventoryReportsPage />} />
          <Route path="/reports/customers/:reportKey" element={<CustomerReportsPage />} />
          <Route path="/reports/suppliers/:reportKey" element={<SupplierReportsPage />} />
          <Route path="/reports/finance/:reportKey" element={<FinanceReportsPage />} />
          <Route path="/reports/tax/:reportKey" element={<TaxReportsPage />} />
          <Route path="/reports/:category/:reportKey" element={<SalesReportsPage />} />
          <Route path={ROUTES.ANALYTICS} element={<AnalyticsHubPage />} />
          <Route path={ROUTES.ANALYTICS_SALES} element={<SalesAnalyticsPage />} />
          <Route path="/analytics/sales/:tab" element={<SalesAnalyticsPage />} />
          <Route path={ROUTES.ANALYTICS_PRODUCTS} element={<ProductAnalyticsPage />} />
          <Route path="/analytics/products/:tab" element={<ProductAnalyticsPage />} />
          <Route path={ROUTES.ANALYTICS_INVENTORY} element={<InventoryAnalyticsPage />} />
          <Route path="/analytics/inventory/:tab" element={<InventoryAnalyticsPage />} />
          <Route path={ROUTES.ANALYTICS_CUSTOMERS} element={<CustomerAnalyticsPage />} />
          <Route path="/analytics/customers/:tab" element={<CustomerAnalyticsPage />} />
          <Route path={ROUTES.ANALYTICS_SUPPLIERS} element={<SupplierAnalyticsPage />} />
          <Route path="/analytics/suppliers/:tab" element={<SupplierAnalyticsPage />} />
          <Route path={ROUTES.ANALYTICS_PROFIT} element={<ProfitAnalyticsPage />} />
          <Route path="/analytics/profit/:tab" element={<ProfitAnalyticsPage />} />
          <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
          <Route path={ROUTES.COMPANY} element={<CompanyPage />} />
          <Route path="/company/profile" element={<CompanyViewPage isProfileMode={true} initialTab="overview" />} />
          <Route path="/company/addresses" element={<CompanyViewPage isProfileMode={true} initialTab="addresses" />} />
          <Route path="/company/contacts" element={<CompanyViewPage isProfileMode={true} initialTab="contacts" />} />
          <Route path="/company/tax" element={<CompanyViewPage isProfileMode={true} initialTab="tax" />} />
          <Route path="/company/bank-accounts" element={<CompanyViewPage isProfileMode={true} initialTab="banks" />} />
          <Route path="/company/view/:id" element={<CompanyViewPage />} />
          <Route path="/company/:id" element={<CompanyViewPage />} />
          <Route path="/bank-master" element={<BankMasterPage />} />
          <Route path="/banks" element={<BankMasterPage />} />
          <Route path={ROUTES.CATEGORIES} element={<CategoriesPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path={ROUTES.CATEGORY_VIEW} element={<CategoryViewPage />} />
          <Route path="/categories/:id" element={<CategoryViewPage />} />
          <Route path={ROUTES.SUBCATEGORIES} element={<SubCategoriesPage />} />
          <Route path="/subcategories" element={<SubCategoriesPage />} />
          <Route path="/products/subcategories" element={<SubCategoriesPage />} />
          <Route path={ROUTES.SUBCATEGORY_VIEW} element={<SubCategoryViewPage />} />
          <Route path="/subcategories/:id" element={<SubCategoryViewPage />} />
          <Route path="/products/subcategories/:id" element={<SubCategoryViewPage />} />
          <Route path={ROUTES.BRANDS} element={<BrandsPage />} />
          <Route path="/brands" element={<BrandsPage />} />
          <Route path="/products/brands" element={<BrandsPage />} />
          <Route path={ROUTES.BRAND_VIEW} element={<BrandViewPage />} />
          <Route path="/brands/:id" element={<BrandViewPage />} />
          <Route path="/products/brands/:id" element={<BrandViewPage />} />
          <Route path={ROUTES.SIZE_GROUPS} element={<SizeGroupsPage />} />
          <Route path="/size-groups" element={<SizeGroupsPage />} />
          <Route path="/products/size-groups" element={<SizeGroupsPage />} />
          <Route path="/products/size_groups" element={<SizeGroupsPage />} />
          <Route path={ROUTES.SIZE_GROUP_VIEW} element={<SizeGroupViewPage />} />
          <Route path="/size-groups/:id" element={<SizeGroupViewPage />} />
          <Route path="/products/size-groups/:id" element={<SizeGroupViewPage />} />
          <Route path="/products/size_groups/:id" element={<SizeGroupViewPage />} />
          <Route path={ROUTES.SIZES} element={<SizesPage />} />
          <Route path="/sizes" element={<SizesPage />} />
          <Route path="/products/sizes" element={<SizesPage />} />
          <Route path={ROUTES.SIZE_VIEW} element={<SizeViewPage />} />
          <Route path="/sizes/:id" element={<SizeViewPage />} />
          <Route path="/products/sizes/:id" element={<SizeViewPage />} />
          <Route path={ROUTES.COLORS} element={<ColorsPage />} />
          <Route path="/colors" element={<ColorsPage />} />
          <Route path="/products/colors" element={<ColorsPage />} />
          <Route path={ROUTES.COLOR_VIEW} element={<ColorViewPage />} />
          <Route path="/colors/:id" element={<ColorViewPage />} />
          <Route path="/products/colors/:id" element={<ColorViewPage />} />
          <Route path={ROUTES.MATERIALS} element={<MaterialsPage />} />
          <Route path="/materials" element={<MaterialsPage />} />
          <Route path="/products/materials" element={<MaterialsPage />} />
          <Route path={ROUTES.MATERIAL_VIEW} element={<MaterialViewPage />} />
          <Route path="/materials/:id" element={<MaterialViewPage />} />
          <Route path="/products/materials/:id" element={<MaterialViewPage />} />
          <Route path={ROUTES.UNITS} element={<UnitsPage />} />
          <Route path="/units" element={<UnitsPage />} />
          <Route path="/products/units" element={<UnitsPage />} />
          <Route path={ROUTES.UNIT_VIEW} element={<UnitViewPage />} />
          <Route path="/units/:id" element={<UnitViewPage />} />
          <Route path="/products/units/:id" element={<UnitViewPage />} />
          <Route path={ROUTES.PRODUCT_TYPES} element={<ProductTypesPage />} />
          <Route path="/products/types" element={<ProductTypesPage />} />
          <Route path="/products/product-types" element={<ProductTypesPage />} />
          <Route path="/product-types" element={<ProductTypesPage />} />
          <Route path={ROUTES.PRODUCT_TYPE_VIEW} element={<ProductTypeViewPage />} />
          <Route path="/products/types/:id" element={<ProductTypeViewPage />} />
          <Route path="/products/product-types/:id" element={<ProductTypeViewPage />} />
          <Route path="/product-types/:id" element={<ProductTypeViewPage />} />
          <Route path={ROUTES.TAXES} element={<TaxesPage />} />
          <Route path="/products/taxes" element={<TaxesPage />} />
          <Route path="/taxes" element={<TaxesPage />} />
          <Route path={ROUTES.TAX_VIEW} element={<TaxViewPage />} />
          <Route path="/products/taxes/:id" element={<TaxViewPage />} />
          <Route path="/taxes/:id" element={<TaxViewPage />} />
          <Route path={ROUTES.DISCOUNTS} element={<DiscountsPage />} />
          <Route path="/products/discounts" element={<DiscountsPage />} />
          <Route path="/discounts" element={<DiscountsPage />} />
          <Route path={ROUTES.DISCOUNT_VIEW} element={<DiscountViewPage />} />
          <Route path="/products/discounts/:id" element={<DiscountViewPage />} />
          <Route path="/products/discounts/view/:id" element={<DiscountViewPage />} />
          <Route path="/discounts/:id" element={<DiscountViewPage />} />

          {/* Product Discounts */}
          <Route path={ROUTES.PRODUCT_DISCOUNTS} element={<ProductDiscountsPage />} />
          <Route path="/products/product-discounts" element={<ProductDiscountsPage />} />
          <Route path="/product-discounts" element={<ProductDiscountsPage />} />
          <Route path={ROUTES.PRODUCT_DISCOUNT_VIEW} element={<ProductDiscountViewPage />} />
          <Route path="/products/product-discounts/:id" element={<ProductDiscountViewPage />} />
          <Route path="/products/product-discounts/view/:id" element={<ProductDiscountViewPage />} />
          <Route path="/product-discounts/:id" element={<ProductDiscountViewPage />} />
          <Route path={ROUTES.PRICE_HISTORY} element={<PriceHistoryPage />} />
          <Route path="/products/price-history" element={<PriceHistoryPage />} />
          <Route path="/price-history" element={<PriceHistoryPage />} />
          <Route path={ROUTES.PRICES} element={<ProductPricesPage />} />
          <Route path="/products/prices" element={<ProductPricesPage />} />
          <Route path="/prices" element={<ProductPricesPage />} />
          <Route path={ROUTES.BARCODES} element={<ProductBarcodesPage />} />
          <Route path="/products/barcodes" element={<ProductBarcodesPage />} />
          <Route path="/barcodes" element={<BarcodeGeneratorPage />} />
          <Route path={ROUTES.BARCODE_GENERATOR} element={<BarcodeGeneratorPage />} />
          <Route path={ROUTES.BARCODE_TEMPLATES} element={<BarcodeTemplatesPage />} />
          <Route path={ROUTES.BARCODE_PRINT} element={<PrintLabelsPage />} />
          <Route path={ROUTES.BARCODE_PRINT_HISTORY} element={<PrintHistoryPage />} />
          <Route path={ROUTES.BARCODE_LABEL_TEMPLATES} element={<LabelTemplatesPage />} />
          <Route path={ROUTES.BARCODE_SETTINGS} element={<BarcodeSettingsPage />} />
          <Route path={ROUTES.PRINT_LABELS} element={<PrintLabelsPage />} />
          <Route path="/products/print-labels" element={<PrintLabelsPage />} />
          <Route path="/print-labels" element={<PrintLabelsPage />} />
          <Route path={ROUTES.IMAGES} element={<ProductImagesPage />} />
          <Route path="/products/images" element={<ProductImagesPage />} />
          <Route path="/images" element={<ProductImagesPage />} />

          {/* Users & Roles Management (Admin, SuperAdmin & Company Admin) */}
          <Route element={<RoleProtectedRoute allowedRoles={["ADMIN", "SUPERADMIN", "COMPANY_ADMIN"]} />}>
            <Route path={ROUTES.USERS} element={<UsersPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path={ROUTES.USER_SESSIONS} element={<UserSecurityPage defaultTab="sessions" />} />
            <Route path={ROUTES.LOGIN_HISTORY} element={<UserSecurityPage defaultTab="login-history" />} />
            <Route path={ROUTES.PASSWORD_HISTORY} element={<UserSecurityPage defaultTab="password-history" />} />
            <Route path="/audit" element={<AuditLogsPage defaultCategory="all" />} />
            <Route path={ROUTES.AUDIT_LOGS} element={<AuditLogsPage defaultCategory="all" />} />
            <Route path={ROUTES.AUDIT_ACTIVITY} element={<AuditLogsPage defaultCategory="mutations" />} />
            <Route path={ROUTES.AUDIT_SECURITY_EVENTS} element={<AuditLogsPage defaultCategory="security" />} />
            <Route path={ROUTES.AUDIT_SESSIONS} element={<UserSecurityPage defaultTab="sessions" />} />
            <Route path={ROUTES.AUDIT_LOGIN_HISTORY} element={<UserSecurityPage defaultTab="login-history" />} />
            <Route path={ROUTES.AUDIT_API_LOGS} element={<AuditLogsPage defaultCategory="all" />} />
            <Route path="/users/:id" element={<UserViewPage />} />
            <Route path="/users/view/:id" element={<UserViewPage />} />
            <Route path={ROUTES.ROLES} element={<RolesPage />} />
            <Route path="/roles" element={<RolesPage />} />
            <Route path="/users/roles" element={<RolesPage />} />
            <Route path={ROUTES.PERMISSIONS} element={<PermissionsPage defaultTab="role-matrix" />} />
            <Route path="/users/permissions" element={<PermissionsPage defaultTab="role-matrix" />} />
            <Route path={ROUTES.ACCESS_CONTROL} element={<PermissionsPage defaultTab="user-overrides" />} />
            <Route path="/users/access-control" element={<PermissionsPage defaultTab="user-overrides" />} />
          </Route>
        </Route>
      </Route>


      {/* Error routes */}
      <Route path="/500" element={<Error500Page />} />

      {/* Fallback wildcard */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
