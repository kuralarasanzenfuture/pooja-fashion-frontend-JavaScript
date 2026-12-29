export const queryKeys = {
  customers: {
    all: ["customers"],
    list: (params) => ["customers", "list", params],
    allList: (params) => ["customers", "allList", params],
    stats: (params) => ["customers", "stats", params],
    outstanding: (params) => ["customers", "outstanding", params],
    byCompany: (companyId, params) => [
      "customers",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["customers", "byCode", companyId, code],
    detail: (id) => ["customers", "detail", id],
    summary: (id) => ["customers", "summary", id],
  },

  customerGroups: {
    all: ["customerGroups"],
    list: (params) => ["customerGroups", "list", params],
    allList: (params) => ["customerGroups", "allList", params],
    stats: (params) => ["customerGroups", "stats", params],
    byCompany: (companyId, params) => [
      "customerGroups",
      "byCompany",
      companyId,
      params,
    ],
    detail: (id) => ["customerGroups", "detail", id],
  },

  customerAddresses: {
    all: ["customerAddresses"],
    list: (params) => ["customerAddresses", "list", params],
    byCustomer: (customerId) => ["customerAddresses", "byCustomer", customerId],
    detail: (id) => ["customerAddresses", "detail", id],
  },

  customerContacts: {
    all: ["customerContacts"],
    list: (params) => ["customerContacts", "list", params],
    byCustomer: (customerId) => ["customerContacts", "byCustomer", customerId],
    detail: (id) => ["customerContacts", "detail", id],
  },

  customerDocuments: {
    all: ["customerDocuments"],
    list: (params) => ["customerDocuments", "list", params],
    byCustomer: (customerId) => ["customerDocuments", "byCustomer", customerId],
    detail: (id) => ["customerDocuments", "detail", id],
  },

  customerTransactions: {
    all: ["customerTransactions"],
    list: (params) => ["customerTransactions", "list", params],
    outstanding: (params) => ["customerTransactions", "outstanding", params],
    balance: (customerId, params) => [
      "customerTransactions",
      "balance",
      customerId,
      params,
    ],
    statement: (customerId, params) => [
      "customerTransactions",
      "statement",
      customerId,
      params,
    ],
    detail: (id) => ["customerTransactions", "detail", id],
  },

  customerReceipts: {
    all: ["customerReceipts"],
    list: (params) => ["customerReceipts", "list", params],
    stats: (params) => ["customerReceipts", "stats", params],
    byCustomer: (customerId, params) => [
      "customerReceipts",
      "byCustomer",
      customerId,
      params,
    ],
    allocations: (receiptId) => ["customerReceipts", "allocations", receiptId],
    detail: (id) => ["customerReceipts", "detail", id],
  },

  customerReceiptAllocations: {
    all: ["customerReceiptAllocations"],
    list: (params) => ["customerReceiptAllocations", "list", params],
    byReceipt: (receiptId) => [
      "customerReceiptAllocations",
      "byReceipt",
      receiptId,
    ],
    bySales: (salesId, params) => [
      "customerReceiptAllocations",
      "bySales",
      salesId,
      params,
    ],
    detail: (id) => ["customerReceiptAllocations", "detail", id],
  },

  branches: {
    all: ["branches"],
    list: (params) => ["branches", "list", params],
    byCompany: (companyId) => ["branches", "byCompany", companyId],
  },

  products: {
    all: ["products"],
    list: (params) => ["products", "list", params],
    detail: (id) => ["products", "detail", id],
    full: (id) => ["products", "full", id],
    byCode: (companyId, code) => ["products", "byCode", companyId, code],
    variants: (id) => ["products", "variants", id],
    barcodes: (id) => ["products", "barcodes", id],
    images: (id) => ["products", "images", id],
    prices: (id) => ["products", "prices", id],
    taxes: (id) => ["products", "taxes", id],
  },

  suppliers: {
    all: ["suppliers"],
    list: (params) => ["suppliers", "list", params],
    allList: (params) => ["suppliers", "allList", params],
    stats: (params) => ["suppliers", "stats", params],
    outstanding: (params) => ["suppliers", "outstanding", params],
    byCompany: (companyId, params) => [
      "suppliers",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["suppliers", "byCode", companyId, code],
    detail: (id) => ["suppliers", "detail", id],
    summary: (id) => ["suppliers", "summary", id],
  },

  supplierGroups: {
    all: ["supplierGroups"],
    list: (params) => ["supplierGroups", "list", params],
    allList: (params) => ["supplierGroups", "allList", params],
    stats: (params) => ["supplierGroups", "stats", params],
    byCompany: (companyId, params) => [
      "supplierGroups",
      "byCompany",
      companyId,
      params,
    ],
    detail: (id) => ["supplierGroups", "detail", id],
  },

  supplierAddresses: {
    all: ["supplierAddresses"],
    list: (params) => ["supplierAddresses", "list", params],
    bySupplier: (supplierId) => ["supplierAddresses", "bySupplier", supplierId],
    detail: (id) => ["supplierAddresses", "detail", id],
  },

  supplierContacts: {
    all: ["supplierContacts"],
    list: (params) => ["supplierContacts", "list", params],
    bySupplier: (supplierId) => ["supplierContacts", "bySupplier", supplierId],
    detail: (id) => ["supplierContacts", "detail", id],
  },

  supplierBankAccounts: {
    all: ["supplierBankAccounts"],
    list: (params) => ["supplierBankAccounts", "list", params],
    bySupplier: (supplierId) => [
      "supplierBankAccounts",
      "bySupplier",
      supplierId,
    ],
    detail: (id) => ["supplierBankAccounts", "detail", id],
  },

  supplierDocuments: {
    all: ["supplierDocuments"],
    list: (params) => ["supplierDocuments", "list", params],
    bySupplier: (supplierId) => ["supplierDocuments", "bySupplier", supplierId],
    detail: (id) => ["supplierDocuments", "detail", id],
  },

  supplierTransactions: {
    all: ["supplierTransactions"],
    list: (params) => ["supplierTransactions", "list", params],
    outstanding: (params) => ["supplierTransactions", "outstanding", params],
    balance: (supplierId, params) => [
      "supplierTransactions",
      "balance",
      supplierId,
      params,
    ],
    statement: (supplierId, params) => [
      "supplierTransactions",
      "statement",
      supplierId,
      params,
    ],
    detail: (id) => ["supplierTransactions", "detail", id],
  },

  purchases: {
    all: ["purchases"],
    list: (params) => ["purchases", "list", params],
    detail: (id) => ["purchases", "detail", id],
  },

  purchaseDashboard: {
    all: ["purchaseDashboard"],
    overview: (params) => ["purchaseDashboard", "overview", params],
    summary: (params) => ["purchaseDashboard", "summary", params],
    overdueInvoices: (params) => [
      "purchaseDashboard",
      "overdueInvoices",
      params,
    ],
    topProducts: (params) => ["purchaseDashboard", "topProducts", params],
    topSuppliers: (params) => ["purchaseDashboard", "topSuppliers", params],
    supplierOutstanding: (params) => [
      "purchaseDashboard",
      "supplierOutstanding",
      params,
    ],
    supplierAdvances: (params) => [
      "purchaseDashboard",
      "supplierAdvances",
      params,
    ],
    supplierPayments: (params) => [
      "purchaseDashboard",
      "supplierPayments",
      params,
    ],
    supplierReturns: (params) => [
      "purchaseDashboard",
      "supplierReturns",
      params,
    ],
  },

  purchaseOrders: {
    all: ["purchaseOrders"],
    list: (params) => ["purchaseOrders", "list", params],
    stats: (params) => ["purchaseOrders", "stats", params],
    bySupplier: (supplierId) => ["purchaseOrders", "bySupplier", supplierId],
    detail: (id) => ["purchaseOrders", "detail", id],
  },

  goodsReceipts: {
    all: ["goodsReceipts"],
    list: (params) => ["goodsReceipts", "list", params],
    byPO: (poId) => ["goodsReceipts", "byPO", poId],
    detail: (id) => ["goodsReceipts", "detail", id],
  },

  purchaseInvoices: {
    all: ["purchaseInvoices"],
    list: (params) => ["purchaseInvoices", "list", params],
    unpaid: (params) => ["purchaseInvoices", "unpaid", params],
    bySupplier: (supplierId, params) => [
      "purchaseInvoices",
      "bySupplier",
      supplierId,
      params,
    ],
    detail: (id) => ["purchaseInvoices", "detail", id],
  },

  purchasePayments: {
    all: ["purchasePayments"],
    list: (params) => ["purchasePayments", "list", params],
    stats: (params) => ["purchasePayments", "stats", params],
    bySupplier: (supplierId) => ["purchasePayments", "bySupplier", supplierId],
    allocations: (paymentId) => ["purchasePayments", "allocations", paymentId],
    detail: (id) => ["purchasePayments", "detail", id],
  },

  purchasePaymentAllocations: {
    all: ["purchasePaymentAllocations"],
    list: (params) => ["purchasePaymentAllocations", "list", params],
    byPayment: (paymentId) => [
      "purchasePaymentAllocations",
      "byPayment",
      paymentId,
    ],
    byInvoice: (invoiceId) => [
      "purchasePaymentAllocations",
      "byInvoice",
      invoiceId,
    ],
    detail: (id) => ["purchasePaymentAllocations", "detail", id],
  },

  purchaseReturns: {
    all: ["purchaseReturns"],
    list: (params) => ["purchaseReturns", "list", params],
    byInvoice: (invoiceId) => ["purchaseReturns", "byInvoice", invoiceId],
    detail: (id) => ["purchaseReturns", "detail", id],
  },

  stockLocations: {
    all: ["stockLocations"],
    list: (params) => ["stockLocations", "list", params],
    allList: (params) => ["stockLocations", "allList", params],
    stats: (params) => ["stockLocations", "stats", params],
    byBranch: (branchId) => ["stockLocations", "byBranch", branchId],
    detail: (id) => ["stockLocations", "detail", id],
  },

  stockBalances: {
    all: ["stockBalances"],
    list: (params) => ["stockBalances", "list", params],
    summary: (params) => ["stockBalances", "summary", params],
    lowStock: (params) => ["stockBalances", "lowStock", params],
    byLocation: (locationId) => ["stockBalances", "byLocation", locationId],
    byVariant: (variantId) => ["stockBalances", "byVariant", variantId],
    detail: (id) => ["stockBalances", "detail", id],
  },

  stockMovements: {
    all: ["stockMovements"],
    list: (params) => ["stockMovements", "list", params],
    variantCard: (variantId, params) => [
      "stockMovements",
      "variantCard",
      variantId,
      params,
    ],
    detail: (id) => ["stockMovements", "detail", id],
  },

  stockTransfers: {
    all: ["stockTransfers"],
    list: (params) => ["stockTransfers", "list", params],
    detail: (id) => ["stockTransfers", "detail", id],
  },

  stockAdjustments: {
    all: ["stockAdjustments"],
    list: (params) => ["stockAdjustments", "list", params],
    detail: (id) => ["stockAdjustments", "detail", id],
  },

  stockCounts: {
    all: ["stockCounts"],
    list: (params) => ["stockCounts", "list", params],
    detail: (id) => ["stockCounts", "detail", id],
  },

  stockReservations: {
    all: ["stockReservations"],
    list: (params) => ["stockReservations", "list", params],
    detail: (id) => ["stockReservations", "detail", id],
  },

  stock: {
    all: ["stock"],
    list: (params) => ["stock", "list", params],
  },

  employees: {
    all: ["employees"],
    list: (params) => ["employees", "list", params],
    allList: (params) => ["employees", "allList", params],
    stats: (params) => ["employees", "stats", params],
    byCode: (companyId, code) => ["employees", "byCode", companyId, code],
    detail: (id) => ["employees", "detail", id],
    summary: (id, reveal = false) => [
      "employees",
      "summary",
      id,
      Boolean(reveal),
    ],
  },

  employeeBranchAssignments: {
    all: ["employeeBranchAssignments"],
    list: (params) => ["employeeBranchAssignments", "list", params],
    byEmployee: (employeeId) => [
      "employeeBranchAssignments",
      "byEmployee",
      employeeId,
    ],
    detail: (id) => ["employeeBranchAssignments", "detail", id],
  },

  employeeEmergencyContacts: {
    all: ["employeeEmergencyContacts"],
    list: (params) => ["employeeEmergencyContacts", "list", params],
    byEmployee: (employeeId) => [
      "employeeEmergencyContacts",
      "byEmployee",
      employeeId,
    ],
    detail: (id) => ["employeeEmergencyContacts", "detail", id],
  },

  employeeBankAccounts: {
    all: ["employeeBankAccounts"],
    list: (params) => ["employeeBankAccounts", "list", params],
    byEmployee: (employeeId, reveal = false) => [
      "employeeBankAccounts",
      "byEmployee",
      employeeId,
      Boolean(reveal),
    ],
    detail: (id) => ["employeeBankAccounts", "detail", id],
  },

  employeeDocuments: {
    all: ["employeeDocuments"],
    types: ["employeeDocuments", "types"],
    list: (params) => ["employeeDocuments", "list", params],
    byEmployee: (employeeId, reveal = false) => [
      "employeeDocuments",
      "byEmployee",
      employeeId,
      Boolean(reveal),
    ],
    detail: (id) => ["employeeDocuments", "detail", id],
  },

  companies: {
    all: ["companies"],
    list: (params) => ["companies", "list", params],
    detail: (id) => ["companies", "detail", id],
    byCode: (code) => ["companies", "byCode", code],
  },

  companyAddresses: {
    all: ["companyAddresses"],
    list: (params) => ["companyAddresses", "list", params],
    byCompany: (companyId) => ["companyAddresses", "byCompany", companyId],
    primary: (companyId) => ["companyAddresses", "primary", companyId],
    detail: (id) => ["companyAddresses", "detail", id],
  },

  companyContacts: {
    all: ["companyContacts"],
    list: (params) => ["companyContacts", "list", params],
    byCompany: (companyId) => ["companyContacts", "byCompany", companyId],
    primary: (companyId) => ["companyContacts", "primary", companyId],
    detail: (id) => ["companyContacts", "detail", id],
  },

  companyTaxDetails: {
    all: ["companyTaxDetails"],
    list: (params) => ["companyTaxDetails", "list", params],
    byCompany: (companyId) => ["companyTaxDetails", "byCompany", companyId],
    primary: (companyId) => ["companyTaxDetails", "primary", companyId],
    detail: (id) => ["companyTaxDetails", "detail", id],
  },

  banks: {
    all: ["banks"],
    list: (params) => ["banks", "list", params],
    detail: (id) => ["banks", "detail", id],
    byCode: (code) => ["banks", "byCode", code],
  },

  bankIdentifiers: {
    all: ["bankIdentifiers"],
    list: (params) => ["bankIdentifiers", "list", params],
    byBank: (bankId) => ["bankIdentifiers", "byBank", bankId],
    byValue: (value) => ["bankIdentifiers", "byValue", value],
    detail: (id) => ["bankIdentifiers", "detail", id],
  },

  companyBanks: {
    all: ["companyBanks"],
    list: (params) => ["companyBanks", "list", params],
    byCompany: (companyId) => ["companyBanks", "byCompany", companyId],
    primary: (companyId) => ["companyBanks", "primary", companyId],
    detail: (id) => ["companyBanks", "detail", id],
  },

  categories: {
    all: ["categories"],
    list: (params) => ["categories", "list", params],
    byCompany: (companyId) => ["categories", "byCompany", companyId],
    byCode: (companyId, code) => ["categories", "byCode", companyId, code],
    detail: (id) => ["categories", "detail", id],
  },

  brands: {
    all: ["brands"],
    list: (params) => ["brands", "list", params],
    allList: (params) => ["brands", "allList", params],
    stats: (params) => ["brands", "stats", params],
    byCompany: (companyId, params) => [
      "brands",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["brands", "byCode", companyId, code],
    detail: (id) => ["brands", "detail", id],
  },

  sizeGroups: {
    all: ["sizeGroups"],
    list: (params) => ["sizeGroups", "list", params],
    allList: (params) => ["sizeGroups", "allList", params],
    tree: (params) => ["sizeGroups", "tree", params],
    stats: (params) => ["sizeGroups", "stats", params],
    byCompany: (companyId, params) => [
      "sizeGroups",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["sizeGroups", "byCode", companyId, code],
    detail: (id) => ["sizeGroups", "detail", id],
  },

  sizes: {
    all: ["sizes"],
    list: (params) => ["sizes", "list", params],
    allList: (params) => ["sizes", "allList", params],
    stats: (params) => ["sizes", "stats", params],
    bySizeGroup: (sizeGroupId, params) => [
      "sizes",
      "bySizeGroup",
      sizeGroupId,
      params,
    ],
    byCompany: (companyId, params) => ["sizes", "byCompany", companyId, params],
    byCode: (sizeGroupId, code) => ["sizes", "byCode", sizeGroupId, code],
    detail: (id) => ["sizes", "detail", id],
  },

  colors: {
    all: ["colors"],
    list: (params) => ["colors", "list", params],
    allList: (params) => ["colors", "allList", params],
    stats: (params) => ["colors", "stats", params],
    byCompany: (companyId, params) => [
      "colors",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["colors", "byCode", companyId, code],
    detail: (id) => ["colors", "detail", id],
  },

  materials: {
    all: ["materials"],
    list: (params) => ["materials", "list", params],
    allList: (params) => ["materials", "allList", params],
    stats: (params) => ["materials", "stats", params],
    byCompany: (companyId, params) => [
      "materials",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["materials", "byCode", companyId, code],
    detail: (id) => ["materials", "detail", id],
  },

  units: {
    all: ["units"],
    list: (params) => ["units", "list", params],
    allList: (params) => ["units", "allList", params],
    stats: (params) => ["units", "stats", params],
    byCompany: (companyId, params) => ["units", "byCompany", companyId, params],
    byCode: (companyId, code) => ["units", "byCode", companyId, code],
    detail: (id) => ["units", "detail", id],
  },

  productTypes: {
    all: ["productTypes"],
    list: (params) => ["productTypes", "list", params],
    allList: (params) => ["productTypes", "allList", params],
    stats: (params) => ["productTypes", "stats", params],
    byCompany: (companyId, params) => [
      "productTypes",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["productTypes", "byCode", companyId, code],
    detail: (id) => ["productTypes", "detail", id],
  },

  subcategories: {
    all: ["subcategories"],
    list: (params) => ["subcategories", "list", params],
    byCategory: (categoryId, params) => [
      "subcategories",
      "byCategory",
      categoryId,
      params,
    ],
    byCompany: (companyId, params) => [
      "subcategories",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["subcategories", "byCode", companyId, code],
    detail: (id) => ["subcategories", "detail", id],
  },

  roles: {
    all: ["roles"],
    list: (params) => ["roles", "list", params],
    detail: (id) => ["roles", "detail", id],
    byCompany: (companyId) => ["roles", "byCompany", companyId],
  },

  users: {
    all: ["users"],
    me: ["users", "me"],
    list: (params) => ["users", "list", params],
    detail: (id) => ["users", "detail", id],
  },

  taxes: {
    all: ["taxes"],
    list: (params) => ["taxes", "list", params],
    allList: (params) => ["taxes", "allList", params],
    stats: (params) => ["taxes", "stats", params],
    detail: (id) => ["taxes", "detail", id],
    byCompany: (companyId, params) => ["taxes", "byCompany", companyId, params],
    byCode: (companyId, code) => ["taxes", "byCode", companyId, code],
  },

  discounts: {
    all: ["discounts"],
    list: (params) => ["discounts", "list", params],
    allList: (params) => ["discounts", "allList", params],
    stats: (params) => ["discounts", "stats", params],
    detail: (id) => ["discounts", "detail", id],
    byCompany: (companyId, params) => [
      "discounts",
      "byCompany",
      companyId,
      params,
    ],
    byCode: (companyId, code) => ["discounts", "byCode", companyId, code],
  },

  productVariants: {
    all: ["productVariants"],
    list: (params) => ["productVariants", "list", params],
    byProduct: (productId, params) => [
      "productVariants",
      "byProduct",
      productId,
      params,
    ],
    detail: (id) => ["productVariants", "detail", id],
    full: (id) => ["productVariants", "full", id],
  },

  variantItems: {
    all: ["variantItems"],
    list: (params) => ["variantItems", "list", params],
    byVariant: (variantId) => ["variantItems", "byVariant", variantId],
    byProduct: (productId) => ["variantItems", "byProduct", productId],
    detail: (id) => ["variantItems", "detail", id],
  },

  productBarcodes: {
    all: ["productBarcodes"],
    list: (params) => ["productBarcodes", "list", params],
    missingVariants: (params) => ["productBarcodes", "missingVariants", params],
    byVariant: (variantId) => ["productBarcodes", "byVariant", variantId],
    scan: (companyId, barcode) => [
      "productBarcodes",
      "scan",
      companyId,
      barcode,
    ],
  },

  barcodeTemplates: {
    all: ["barcodeTemplates"],
    list: (params) => ["barcodeTemplates", "list", params],
    detail: (id) => ["barcodeTemplates", "detail", id],
  },

  labelTemplates: {
    all: ["labelTemplates"],
    list: (params) => ["labelTemplates", "list", params],
    detail: (id) => ["labelTemplates", "detail", id],
  },

  barcodePrintJobs: {
    all: ["barcodePrintJobs"],
    list: (params) => ["barcodePrintJobs", "list", params],
    stats: (params) => ["barcodePrintJobs", "stats", params],
    detail: (id) => ["barcodePrintJobs", "detail", id],
  },

  barcodeSettings: {
    all: ["barcodeSettings"],
    detail: (companyId) => ["barcodeSettings", "detail", companyId],
  },

  barcodePrinters: {
    all: ["barcodePrinters"],
    list: (params) => ["barcodePrinters", "list", params],
    detail: (id) => ["barcodePrinters", "detail", id],
  },

  productPrices: {
    all: ["productPrices"],
    list: (params) => ["productPrices", "list", params],
    current: (params) => ["productPrices", "current", params],
    history: (params) => ["productPrices", "history", params],
    historyByPrice: (id, params) => [
      "productPrices",
      "historyByPrice",
      id,
      params,
    ],
    detail: (id) => ["productPrices", "detail", id],
  },

  productImages: {
    all: ["productImages"],
    list: (params) => ["productImages", "list", params],
    byProduct: (productId, params) => [
      "productImages",
      "byProduct",
      productId,
      params,
    ],
  },

  productTaxes: {
    all: ["productTaxes"],
    list: (params) => ["productTaxes", "list", params],
    byProduct: (productId) => ["productTaxes", "byProduct", productId],
    resolve: (params) => ["productTaxes", "resolve", params],
  },

  productDiscounts: {
    all: ["productDiscounts"],
    list: (params) => ["productDiscounts", "list", params],
    allList: (params) => ["productDiscounts", "allList", params],
    stats: (params) => ["productDiscounts", "stats", params],
    detail: (id) => ["productDiscounts", "detail", id],
    resolve: (params) => ["productDiscounts", "resolve", params],
    byCompany: (companyId, params) => [
      "productDiscounts",
      "byCompany",
      companyId,
      params,
    ],
    byProduct: (productId, params) => [
      "productDiscounts",
      "byProduct",
      productId,
      params,
    ],
    byVariant: (variantId, params) => [
      "productDiscounts",
      "byVariant",
      variantId,
      params,
    ],
    byDiscount: (discountId, params) => [
      "productDiscounts",
      "byDiscount",
      discountId,
      params,
    ],
  },

  posRegisters: {
    all: ["posRegisters"],
    list: (params) => ["posRegisters", "list", params],
    allList: (params) => ["posRegisters", "allList", params],
    stats: (params) => ["posRegisters", "stats", params],
    detail: (id) => ["posRegisters", "detail", id],
  },

  posSessions: {
    all: ["posSessions"],
    list: (params) => ["posSessions", "list", params],
    open: (params) => ["posSessions", "open", params],
    stats: (params) => ["posSessions", "stats", params],
    activeByRegister: (registerId) => [
      "posSessions",
      "activeByRegister",
      registerId,
    ],
    summary: (id) => ["posSessions", "summary", id],
    detail: (id) => ["posSessions", "detail", id],
  },

  paymentMethods: {
    all: ["paymentMethods"],
    list: (params) => ["paymentMethods", "list", params],
    allList: (params) => ["paymentMethods", "allList", params],
    detail: (id) => ["paymentMethods", "detail", id],
  },

  sales: {
    all: ["sales"],
    list: (params) => ["sales", "list", params],
    held: (params) => ["sales", "held", params],
    stats: (params) => ["sales", "stats", params],
    byNumber: (number, params) => ["sales", "byNumber", number, params],
    detail: (id) => ["sales", "detail", id],
    catalogLookup: (params) => ["sales", "catalogLookup", params],
  },

  salesReturns: {
    all: ["salesReturns"],
    list: (params) => ["salesReturns", "list", params],
    stats: (params) => ["salesReturns", "stats", params],
    bySale: (saleId) => ["salesReturns", "bySale", saleId],
    detail: (id) => ["salesReturns", "detail", id],
  },

  salesExchanges: {
    all: ["salesExchanges"],
    list: (params) => ["salesExchanges", "list", params],
    stats: (params) => ["salesExchanges", "stats", params],
    detail: (id) => ["salesExchanges", "detail", id],
  },

  dashboard: {
    all: ["dashboard"],
    overview: (params) => ["dashboard", "overview", params],
    summary: (params) => ["dashboard", "summary", params],
    dailyTrend: (params) => ["dashboard", "dailyTrend", params],
    monthlyComparison: (params) => ["dashboard", "monthlyComparison", params],
    paymentMethods: (params) => ["dashboard", "paymentMethods", params],
    categories: (params) => ["dashboard", "categories", params],
  },

  salesReports: {
    all: ["salesReports"],
    product: (params) => ["salesReports", "product", params],
    category: (params) => ["salesReports", "category", params],
    brand: (params) => ["salesReports", "brand", params],
    employee: (params) => ["salesReports", "employee", params],
    monthly: (params) => ["salesReports", "monthly", params],
    payment: (params) => ["salesReports", "payment", params],
  },

  reports: {
    all: ["reports"],
    catalog: ["reports", "catalog"],
    run: (endpoint, params = {}) => ["reports", "run", endpoint, params],
  },

  analytics: {
    all: ["analytics"],
    catalog: ["analytics", "catalog"],
    overview: (params = {}) => ["analytics", "overview", params],
    sales: (sub = "overview", params = {}) => ["analytics", "sales", sub, params],
    products: (sub = "overview", params = {}) => ["analytics", "products", sub, params],
    inventory: (sub = "overview", params = {}) => ["analytics", "inventory", sub, params],
    customers: (sub = "overview", params = {}) => ["analytics", "customers", sub, params],
    suppliers: (sub = "overview", params = {}) => ["analytics", "suppliers", sub, params],
    profit: (sub = "overview", params = {}) => ["analytics", "profit", sub, params],
  },

  departments: {
    all: ["departments"],
    list: (params) => ["departments", "list", params],
    allList: (params) => ["departments", "allList", params],
    stats: (params) => ["departments", "stats", params],
    detail: (id) => ["departments", "detail", id],
  },

  employeeDesignations: {
    all: ["employeeDesignations"],
    list: (params) => ["employeeDesignations", "list", params],
    allList: (params) => ["employeeDesignations", "allList", params],
    stats: (params) => ["employeeDesignations", "stats", params],
    byDepartment: (departmentId) => [
      "employeeDesignations",
      "byDepartment",
      departmentId,
    ],
    detail: (id) => ["employeeDesignations", "detail", id],
  },

  employeeShifts: {
    all: ["employeeShifts"],
    list: (params) => ["employeeShifts", "list", params],
    allList: (params) => ["employeeShifts", "allList", params],
    stats: (params) => ["employeeShifts", "stats", params],
    detail: (id) => ["employeeShifts", "detail", id],
  },

  employeeShiftAssignments: {
    all: ["employeeShiftAssignments"],
    list: (params) => ["employeeShiftAssignments", "list", params],
    allList: (params) => ["employeeShiftAssignments", "allList", params],
    stats: (params) => ["employeeShiftAssignments", "stats", params],
    byEmployee: (employeeId) => [
      "employeeShiftAssignments",
      "byEmployee",
      employeeId,
    ],
    byShift: (shiftId) => ["employeeShiftAssignments", "byShift", shiftId],
    detail: (id) => ["employeeShiftAssignments", "detail", id],
  },

  employeeSalaryHistory: {
    all: ["employeeSalaryHistory"],
    list: (params) => ["employeeSalaryHistory", "list", params],
    allList: (params) => ["employeeSalaryHistory", "allList", params],
    stats: (params) => ["employeeSalaryHistory", "stats", params],
    byEmployee: (employeeId) => [
      "employeeSalaryHistory",
      "byEmployee",
      employeeId,
    ],
    currentByEmployee: (employeeId) => [
      "employeeSalaryHistory",
      "currentByEmployee",
      employeeId,
    ],
    detail: (id) => ["employeeSalaryHistory", "detail", id],
  },

  employeeAttendance: {
    all: ["employeeAttendance"],
    list: (params) => ["employeeAttendance", "list", params],
    allList: (params) => ["employeeAttendance", "allList", params],
    stats: (params) => ["employeeAttendance", "stats", params],
    daily: (params) => ["employeeAttendance", "daily", params],
    dailyQueues: (params) => ["employeeAttendance", "dailyQueues", params],
    byEmployee: (employeeId, params = {}) => [
      "employeeAttendance",
      "byEmployee",
      employeeId,
      params,
    ],
    detail: (id) => ["employeeAttendance", "detail", id],
  },

  employeeAttendanceLogs: {
    all: ["employeeAttendanceLogs"],
    list: (params) => ["employeeAttendanceLogs", "list", params],
    allList: (params) => ["employeeAttendanceLogs", "allList", params],
    stats: (params) => ["employeeAttendanceLogs", "stats", params],
    byEmployee: (employeeId, params = {}) => [
      "employeeAttendanceLogs",
      "byEmployee",
      employeeId,
      params,
    ],
    detail: (id) => ["employeeAttendanceLogs", "detail", id],
  },

  employeeDashboard: {
    all: ["employeeDashboard"],
    overview: (params = {}) => ["employeeDashboard", "overview", params],
    summary: (params = {}) => ["employeeDashboard", "summary", params],
    attendanceTrend: (params = {}) => [
      "employeeDashboard",
      "attendanceTrend",
      params,
    ],
    departmentsBreakdown: (params = {}) => [
      "employeeDashboard",
      "departmentsBreakdown",
      params,
    ],
    branchesBreakdown: (params = {}) => [
      "employeeDashboard",
      "branchesBreakdown",
      params,
    ],
    shiftsBreakdown: (params = {}) => [
      "employeeDashboard",
      "shiftsBreakdown",
      params,
    ],
    alerts: (params = {}) => ["employeeDashboard", "alerts", params],
  },

  attendanceReports: {
    all: ["attendanceReports"],
    summary: (params = {}) => ["attendanceReports", "summary", params],
    employeeSummary: (params = {}) => [
      "attendanceReports",
      "employeeSummary",
      params,
    ],
    dailyRegister: (params = {}) => [
      "attendanceReports",
      "dailyRegister",
      params,
    ],
    lateOvertime: (params = {}) => [
      "attendanceReports",
      "lateOvertime",
      params,
    ],
    departmentSummary: (params = {}) => [
      "attendanceReports",
      "departmentSummary",
      params,
    ],
    monthlySheet: (params = {}) => ["attendanceReports", "monthlySheet", params],
    punchExceptions: (params = {}) => [
      "attendanceReports",
      "punchExceptions",
      params,
    ],
  },

  permissions: {
    me: (params = {}) => ["permissions", "me", params],
    myTree: (params = {}) => ["permissions", "myTree", params],
  },

  modules: {
    all: ["modules"],
    list: (params) => ["modules", "list", params],
    allList: (params) => ["modules", "allList", params],
    tree: (params = {}) => ["modules", "tree", params],
    stats: ["modules", "stats"],
    detail: (id) => ["modules", "detail", id],
  },

  moduleActions: {
    all: ["moduleActions"],
    list: (params) => ["moduleActions", "list", params],
    allList: (params) => ["moduleActions", "allList", params],
    tree: (params = {}) => ["moduleActions", "tree", params],
    flat: (params = {}) => ["moduleActions", "flat", params],
    stats: ["moduleActions", "stats"],
    byModule: (moduleId) => ["moduleActions", "byModule", moduleId],
    detail: (id) => ["moduleActions", "detail", id],
  },

  rolePermissions: {
    all: ["rolePermissions"],
    stats: (params = {}) => ["rolePermissions", "stats", params],
    flat: (roleId, params = {}) => ["rolePermissions", "flat", roleId, params],
    tree: (roleId, params = {}) => ["rolePermissions", "tree", roleId, params],
  },

  userPermissions: {
    all: ["userPermissions"],
    stats: (params = {}) => ["userPermissions", "stats", params],
    flat: (userId, params = {}) => ["userPermissions", "flat", userId, params],
    tree: (userId, params = {}) => ["userPermissions", "tree", userId, params],
  },

  userSecurity: {
    all: ["userSecurity"],
    sessions: (params = {}) => ["userSecurity", "sessions", params],
    loginHistory: (params = {}) => ["userSecurity", "loginHistory", params],
    passwordHistory: (params = {}) => ["userSecurity", "passwordHistory", params],
  },

  auditLogs: {
    all: ["auditLogs"],
    list: (params = {}) => ["auditLogs", "list", params],
    detail: (id) => ["auditLogs", "detail", id],
    entity: (entityType, entityId, params = {}) => [
      "auditLogs",
      "entity",
      entityType,
      entityId,
      params,
    ],
  },
};
