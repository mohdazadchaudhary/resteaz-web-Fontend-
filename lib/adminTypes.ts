/**
 * Types for the admin ERP APIs (analytics, inventory, purchasing, HR, audit).
 */

export interface AdminOverview {
  todayRevenue: number;
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  averageOrderValue: number;
  activeTables: number;
  occupiedTables: number;
  availableTables: number;
  activeDeliveryOrders: number;
  totalCustomers: number;
  monthlyRevenue: number;
  monthlyExpenses: number;
  estimatedNetProfit: number;
}

export interface SalesPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface ItemSales {
  menuItemId: number;
  name: string;
  quantity: number;
  revenue: number;
}

export interface PaymentBreakdown {
  method: string;
  count: number;
  amount: number;
}

export interface FulfilmentBreakdown {
  fulfilment: string;
  orders: number;
  revenue: number;
}

export interface SalesAnalytics {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  revenue: number;
  previousRevenue: number;
  revenueChangePercent: number;
  orders: number;
  averageOrderValue: number;
  series: SalesPoint[];
  topItems: ItemSales[];
  leastItems: ItemSales[];
  payments: PaymentBreakdown[];
  fulfilment: FulfilmentBreakdown[];
}

export interface CustomerSummary {
  name: string;
  phone: string;
  orders: number;
  totalSpent: number;
  lastOrderAt: string;
}

export interface PaymentSummary {
  id: number;
  orderId: number;
  amount: number;
  currency: string;
  method: string;
  provider: string;
  status: string;
  providerPaymentId?: string;
  createdAt: string;
}

export type InventoryTransactionType =
  | "PURCHASE"
  | "CONSUMPTION"
  | "ADJUSTMENT"
  | "WASTAGE"
  | "TRANSFER_IN"
  | "TRANSFER_OUT";

export interface GroceryItem {
  id: number;
  name: string;
  category?: string;
  unit: string;
  stockQuantity: number;
  minimumStock: number;
  purchasePrice: number;
  stockValue: number;
  expiryDate?: string;
  storageLocation?: string;
  supplierId?: number;
  supplierName?: string;
  lowStock: boolean;
  expiringSoon: boolean;
  active: boolean;
}

export interface GroceryItemRequest {
  name: string;
  category?: string;
  unit: string;
  minimumStock?: number;
  purchasePrice?: number;
  expiryDate?: string;
  storageLocation?: string;
  supplierId?: number;
}

export interface StockAdjustmentRequest {
  type: InventoryTransactionType;
  quantity: number;
  unitCost?: number;
  note?: string;
}

export interface InventoryTransaction {
  id: number;
  itemId: number;
  itemName: string;
  type: InventoryTransactionType;
  quantity: number;
  unitCost?: number;
  totalCost?: number;
  note?: string;
  createdBy: string;
  createdAt: string;
}

export interface InventorySummary {
  activeItems: number;
  lowStockItems: number;
  expiringItems: number;
  totalStockValue: number;
  transactionsToday: number;
}

export interface Supplier {
  id: number;
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  outstandingBalance: number;
  active: boolean;
  createdAt: string;
}

export interface SupplierRequest {
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface PurchaseItem {
  groceryItemId: number;
  itemName: string;
  quantity: number;
  unitCost: number;
  subtotal: number;
}

export interface Purchase {
  id: number;
  supplierId: number;
  supplierName: string;
  invoiceNumber?: string;
  purchaseDate: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  notes?: string;
  createdAt: string;
  items: PurchaseItem[];
}

export interface PurchaseRequest {
  supplierId: number;
  invoiceNumber?: string;
  purchaseDate?: string;
  paidAmount?: number;
  notes?: string;
  items: { groceryItemId: number; quantity: number; unitCost: number }[];
}

export interface Employee {
  id: number;
  employeeCode: string;
  name: string;
  phone?: string;
  email?: string;
  designation?: string;
  department?: string;
  joiningDate?: string;
  status: string;
  monthlySalary: number;
  branchId?: number;
  branchName?: string;
  emergencyContact?: string;
}

export interface EmployeeRequest {
  employeeCode: string;
  name: string;
  phone?: string;
  email?: string;
  designation?: string;
  department?: string;
  joiningDate?: string;
  monthlySalary?: number;
  branchId?: number;
  emergencyContact?: string;
}

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  employeeName: string;
  date: string;
  status: string;
  checkIn?: string;
  checkOut?: string;
  workedHours: number;
  overtimeHours: number;
  notes?: string;
}

export interface AttendanceRequest {
  employeeId: number;
  date?: string;
  status?: string;
  checkIn?: string;
  checkOut?: string;
  overtimeHours?: number;
  notes?: string;
}

export interface AttendanceSummary {
  employeeId: number;
  employeeName: string;
  month: string;
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  halfDays: number;
  overtimeHours: number;
  totalWorkedHours: number;
}

export interface PayrollRecord {
  id: number;
  employeeId: number;
  employeeName: string;
  month: string;
  basicSalary: number;
  allowances: number;
  overtimeAmount: number;
  deductions: number;
  advanceDeduction: number;
  netSalary: number;
  status: string;
  generatedAt: string;
  paidAt?: string;
}

export interface PayrollSummary {
  month: string;
  payrollCount: number;
  grossTotal: number;
  netTotal: number;
  pendingTotal: number;
  paidTotal: number;
}

export interface SalaryAdvance {
  id: number;
  employeeId: number;
  employeeName: string;
  amount: number;
  advanceDate: string;
  note?: string;
  recovered: boolean;
  payrollId?: number;
}

export interface HrOverview {
  activeEmployees: number;
  totalEmployees: number;
  monthlyPayrollTotal: number;
  pendingPayrollTotal: number;
  attendanceToday: number;
  absentToday: number;
  outstandingAdvances: number;
  recentPayroll: PayrollRecord[];
}

export interface AuditLogEntry {
  id: number;
  action: string;
  entityType: string;
  entityId?: number;
  actor: string;
  details?: string;
  createdAt: string;
}

export interface TableSessionOrder {
  orderId: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
  createdAt: string;
}

export interface TableSessionRecord {
  id: number;
  tableId: number;
  tableNumber: string;
  restaurantId: number;
  restaurantName: string;
  status: 'OPEN' | 'BILL_REQUESTED' | 'SETTLED' | 'CANCELLED';
  openedAt: string;
  closedAt?: string | null;
  billTotal: number;
  paidTotal: number;
  balanceDue: number;
  orderCount: number;
  pendingPaymentCount: number;
  settlementMethod?: string | null;
  settledAmount?: number | null;
  settlementReference?: string | null;
  orders: TableSessionOrder[];
}

export interface Offer {
  id: number;
  code: string;
  name: string;
  description?: string;
  type: 'PERCENTAGE' | 'FLAT_AMOUNT' | 'FREE_DELIVERY';
  value: number;
  minimumOrderAmount: number;
  maximumDiscount?: number | null;
  validFrom?: string | null;
  validTo?: string | null;
  active: boolean;
  usageLimit?: number | null;
  usedCount: number;
  applicableFulfilment?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface OfferRequest {
  code: string;
  name: string;
  description?: string;
  type: string;
  value: number;
  minimumOrderAmount?: number;
  maximumDiscount?: number | null;
  validFrom?: string | null;
  validTo?: string | null;
  usageLimit?: number | null;
  active?: boolean;
  applicableFulfilment?: string | null;
}
