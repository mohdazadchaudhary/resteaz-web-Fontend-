import {
  API_BASE_URL,
  readErrorMessage,
  type DeliveryResponse,
  type DeliveryStatusRequest,
  type Restaurant,
} from "./api";
import { getAuthToken, type AuthUser, type LoginResponse } from "./auth";
import type {
  AdminOverview,
  AttendanceRecord,
  AttendanceRequest,
  AttendanceSummary,
  AuditLogEntry,
  CustomerSummary,
  Employee,
  EmployeeRequest,
  GroceryItem,
  GroceryItemRequest,
  HrOverview,
  InventorySummary,
  InventoryTransaction,
  Offer,
  OfferRequest,
  PaymentSummary,
  PayrollRecord,
  PayrollSummary,
  Purchase,
  PurchaseRequest,
  SalaryAdvance,
  SalesAnalytics,
  StockAdjustmentRequest,
  Supplier,
  SupplierRequest,
  TableSessionRecord,
} from "./adminTypes";

function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const text = search.toString();
  return text ? `?${text}` : "";
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

async function downloadFile(endpoint: string): Promise<{ blob: Blob; filename: string | null }> {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  const plainMatch = /filename="?([^";]+)"?/i.exec(disposition);
  let filename: string | null = null;
  if (utf8Match) {
    try {
      filename = decodeURIComponent(utf8Match[1]);
    } catch {
      filename = utf8Match[1];
    }
  } else if (plainMatch) {
    filename = plainMatch[1];
  }
  return { blob: await response.blob(), filename };
}

/**
 * Client for the admin ERP endpoints. Customer-facing calls stay in
 * lib/api.ts so the two surfaces remain separate.
 */
export const adminApi = {
  // Authentication and staff users
  login: (username: string, password: string) =>
    request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  getCurrentUser: () => request<AuthUser>("/api/auth/me"),
  logout: () => request<void>("/api/auth/logout", { method: "POST" }),
  getUsers: () => request<AuthUser[]>("/api/admin/users"),
  createUser: (username: string, password: string, role: string) =>
    request<AuthUser>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify({ username, password, role }),
    }),
  updateUser: (id: number, role?: string, active?: boolean) =>
    request<AuthUser>(`/api/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ role, active }),
    }),
  deleteUser: (id: number) =>
    request<void>(`/api/admin/users/${id}`, { method: "DELETE" }),

  // Analytics
  getOverview: () => request<AdminOverview>("/api/admin/analytics/overview"),
  getSales: (from?: string, to?: string) =>
    request<SalesAnalytics>(`/api/admin/analytics/sales${query({ from, to })}`),
  getCustomers: () => request<CustomerSummary[]>("/api/admin/analytics/customers"),
  getPayments: () => request<PaymentSummary[]>("/api/admin/analytics/payments"),

  // Inventory
  getInventoryItems: () => request<GroceryItem[]>("/api/admin/inventory"),
  createInventoryItem: (body: GroceryItemRequest) =>
    request<GroceryItem>("/api/admin/inventory", { method: "POST", body: JSON.stringify(body) }),
  updateInventoryItem: (id: number, body: GroceryItemRequest) =>
    request<GroceryItem>(`/api/admin/inventory/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deactivateInventoryItem: (id: number) =>
    request<GroceryItem>(`/api/admin/inventory/${id}`, { method: "DELETE" }),
  adjustStock: (id: number, body: StockAdjustmentRequest) =>
    request<GroceryItem>(`/api/admin/inventory/${id}/transactions`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getInventoryTransactions: (itemId?: number) =>
    request<InventoryTransaction[]>(`/api/admin/inventory/transactions${query({ itemId })}`),
  getInventorySummary: () => request<InventorySummary>("/api/admin/inventory/summary"),

  // Suppliers and purchases
  getSuppliers: () => request<Supplier[]>("/api/admin/suppliers"),
  createSupplier: (body: SupplierRequest) =>
    request<Supplier>("/api/admin/suppliers", { method: "POST", body: JSON.stringify(body) }),
  updateSupplier: (id: number, body: SupplierRequest) =>
    request<Supplier>(`/api/admin/suppliers/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  getPurchases: () => request<Purchase[]>("/api/admin/purchases"),
  createPurchase: (body: PurchaseRequest) =>
    request<Purchase>("/api/admin/purchases", { method: "POST", body: JSON.stringify(body) }),
  payPurchase: (id: number, amount: number, note?: string) =>
    request<Purchase>(`/api/admin/purchases/${id}/payments`, {
      method: "POST",
      body: JSON.stringify({ amount, note }),
    }),

  // Employees
  getEmployees: () => request<Employee[]>("/api/admin/employees"),
  createEmployee: (body: EmployeeRequest) =>
    request<Employee>("/api/admin/employees", { method: "POST", body: JSON.stringify(body) }),
  updateEmployee: (id: number, body: EmployeeRequest) =>
    request<Employee>(`/api/admin/employees/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  updateEmployeeStatus: (id: number, status: string) =>
    request<Employee>(`/api/admin/employees/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // Attendance
  getAttendance: (employeeId?: number, month?: string) =>
    request<AttendanceRecord[]>(`/api/admin/attendance${query({ employeeId, month })}`),
  recordAttendance: (body: AttendanceRequest) =>
    request<AttendanceRecord>("/api/admin/attendance", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getAttendanceSummary: (employeeId: number, month?: string) =>
    request<AttendanceSummary>(
      `/api/admin/attendance/summary${query({ employeeId, month })}`,
    ),

  // Payroll
  getPayroll: (month?: string) => request<PayrollRecord[]>(`/api/admin/payroll${query({ month })}`),
  getPayrollSummary: (month?: string) =>
    request<PayrollSummary>(`/api/admin/payroll/summary${query({ month })}`),
  getHrOverview: () => request<HrOverview>("/api/admin/payroll/overview"),
  generatePayroll: (month: string, employeeId?: number) =>
    request<PayrollRecord[]>("/api/admin/payroll/generate", {
      method: "POST",
      body: JSON.stringify({ month, employeeId }),
    }),
  payPayroll: (id: number) =>
    request<PayrollRecord>(`/api/admin/payroll/${id}/pay`, { method: "POST" }),
  getAdvances: (employeeId?: number) =>
    request<SalaryAdvance[]>(`/api/admin/payroll/advances${query({ employeeId })}`),
  createAdvance: (employeeId: number, amount: number, advanceDate?: string, note?: string) =>
    request<SalaryAdvance>("/api/admin/payroll/advances", {
      method: "POST",
      body: JSON.stringify({ employeeId, amount, advanceDate, note }),
    }),

  // Audit
  getAuditLogs: (entityType?: string, limit = 100) =>
    request<AuditLogEntry[]>(`/api/admin/audit-logs${query({ entityType, limit })}`),

  // Offers
  getOffers: () => request<Offer[]>("/api/admin/offers"),
  createOffer: (body: OfferRequest) =>
    request<Offer>("/api/admin/offers", { method: "POST", body: JSON.stringify(body) }),
  updateOffer: (id: number, body: OfferRequest) =>
    request<Offer>(`/api/admin/offers/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  updateOfferStatus: (id: number, active: boolean) =>
    request<Offer>(`/api/admin/offers/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ active }),
    }),
  deleteOffer: (id: number) =>
    request<void>(`/api/admin/offers/${id}`, { method: "DELETE" }),

  // Table sessions and billing
  getTableSessions: (activeOnly = true) =>
    request<TableSessionRecord[]>(`/api/admin/table-sessions?activeOnly=${activeOnly}`),
  getTableSession: (id: number) =>
    request<TableSessionRecord>(`/api/admin/table-sessions/${id}`),
  requestTableBill: (id: number) =>
    request<TableSessionRecord>(`/api/admin/table-sessions/${id}/request-bill`, { method: "POST" }),
  settleTableSession: (id: number, paymentMethod: string, reference?: string) =>
    request<TableSessionRecord>(`/api/admin/table-sessions/${id}/settle`, {
      method: "POST",
      body: JSON.stringify({ paymentMethod, reference }),
    }),
  settleTableSessionOrders: (id: number, orderIds: number[], paymentMethod: string, reference?: string) =>
    request<TableSessionRecord>(`/api/admin/table-sessions/${id}/settle-orders`, {
      method: "POST",
      body: JSON.stringify({ orderIds, paymentMethod, reference }),
    }),
  transferTableSession: (id: number, targetTableId: number) =>
    request<TableSessionRecord>(`/api/admin/table-sessions/${id}/transfer`, {
      method: "POST",
      body: JSON.stringify({ targetTableId }),
    }),
  cancelTableSession: (id: number) =>
    request<TableSessionRecord>(`/api/admin/table-sessions/${id}/cancel`, { method: "POST" }),

  // Reports (authenticated downloads)
  downloadReport: (endpoint: string) => downloadFile(endpoint),

  // Delivery
  getRestaurantDeliveries: (restaurantId: number) =>
    request<DeliveryResponse[]>(`/api/deliveries/restaurant/${restaurantId}`),
  getActiveDeliveries: () => request<DeliveryResponse[]>("/api/deliveries/active"),
  updateDeliveryStatus: (id: number, body: DeliveryStatusRequest) =>
    request<DeliveryResponse>(`/api/deliveries/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  recalculateDeliveryRoute: (id: number) =>
    request<DeliveryResponse>(`/api/deliveries/${id}/recalculate`, { method: "POST" }),

  // Restaurants
  getRestaurants: () => request<Restaurant[]>("/api/restaurants"),
  createRestaurant: (body: Partial<Restaurant>) =>
    request<Restaurant>("/api/restaurants", { method: "POST", body: JSON.stringify(body) }),
  updateRestaurant: (id: number, body: Partial<Restaurant>) =>
    request<Restaurant>(`/api/restaurants/${id}`, { method: "PUT", body: JSON.stringify(body) }),
};
