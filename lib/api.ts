import { getAuthToken } from "./auth";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

/** Normalizes Spring error bodies into a readable message. */
export async function readErrorMessage(response: Response): Promise<string> {
  const text = await response.text();
  if (!text) return `HTTP error! status: ${response.status}`;
  try {
    const parsed = JSON.parse(text) as { message?: string; error?: string };
    return parsed.message ?? parsed.error ?? text;
  } catch {
    return text;
  }
}

export function resolveImageUrl(imageUrl?: string | null): string | undefined {
  if (!imageUrl) return undefined;
  try {
    return new URL(imageUrl, API_BASE_URL).toString();
  } catch {
    return undefined;
  }
}

export interface Restaurant {
  id: number;
  name: string;
  address?: string;
  phone?: string;
  latitude?: number | null;
  longitude?: number | null;
  active: boolean;
}

export interface Category {
  id: number;
  name: string;
  active?: boolean;
}

export interface MenuItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  dietaryType?: 'veg' | 'non-veg' | 'vegan' | null;
  preparationTimeMinutes?: number | null;
  available: boolean;
  category?: Category;
  restaurant?: Restaurant;
  addOns?: AddOn[];
}

export interface AddOn {
  id: number;
  name: string;
  description?: string;
  price: number;
  dietaryType?: 'veg' | 'non-veg' | null;
  available: boolean;
}

export interface AddOnRequest {
  id?: number;
  name?: string;
  description?: string;
  price?: number;
  dietaryType?: 'veg' | 'non-veg' | '';
  available?: boolean;
}

export interface Table {
  id: number;
  tableNumber: string;
  qrToken: string;
  active: boolean;
  restaurant: Restaurant;
}

export interface TableRequest {
  restaurantId: number;
  tableNumber: string;
}

export interface TableStatusRequest {
  active: boolean;
}

export interface CategoryRequest {
  name: string;
}

export interface CategoryStatusRequest {
  active: boolean;
}

export interface MenuItemRequest {
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  dietaryType?: 'veg' | 'non-veg' | 'vegan' | '';
  preparationTimeMinutes?: number;
  categoryId: number;
  available: boolean;
  addOns?: AddOnRequest[];
}

export interface MenuItemAvailabilityRequest {
  available: boolean;
}

export interface OrderItemRequest {
  menuItemId: number;
  quantity: number;
  addOns?: { addOnId: number; quantity: number }[];
}

export interface OrderRequest {
  qrToken?: string;
  idempotencyKey: string;
  restaurantId: number;
  tableId?: number;
  customerName?: string;
  customerPhone?: string;
  paymentMethod: 'COUNTER' | 'UPI';
  fulfilment?: 'DINE_IN' | 'DELIVERY' | 'PICKUP';
  deliveryAddress?: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
  offerCode?: string;
  items: OrderItemRequest[];
}

export interface PaymentAttemptRequest {
  demoPaymentOutcome?: 'SUCCESS' | 'FAILED';
}

export interface OrderItemResponse {
  id: number;
  menuItemId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  status: string;
  addOns: OrderItemAddOnResponse[];
}

export interface OrderItemAddOnResponse {
  addOnId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface OrderResponse {
  id: number;
  restaurantId: number;
  tableId?: number | null;
  tableNumber?: string | null;
  fulfilment: 'DINE_IN' | 'DELIVERY' | 'PICKUP';
  priority: 'NORMAL' | 'HIGH' | 'URGENT';
  status: string;
  paymentStatus: string;
  paymentMethod: 'COUNTER' | 'UPI';
  payment?: PaymentResponse;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string | null;
  deliveryLatitude?: number | null;
  deliveryLongitude?: number | null;
  deliveryFee?: number | null;
  offerCode?: string | null;
  offerName?: string | null;
  discountAmount?: number | null;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItemResponse[];
}

export interface PaymentResponse {
  id: number;
  amount: number;
  currency: string;
  method: 'COUNTER' | 'UPI';
  provider: string;
  providerOrderId?: string;
  providerPaymentId?: string;
  providerSignature?: string;
  status: string;
  demo: boolean;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export type RoutePreference = 'SHORTEST_DISTANCE' | 'FASTEST_TIME';

export interface RouteRequest {
  originLatitude: number;
  originLongitude: number;
  destinationLatitude: number;
  destinationLongitude: number;
  preference?: RoutePreference;
}

export interface RouteLeg {
  step: number;
  instruction: string;
  roadName: string;
  from: RoutePoint;
  to: RoutePoint;
  distanceMeters: number;
  durationSeconds: number;
}

export interface RouteResult {
  origin: RoutePoint;
  destination: RoutePoint;
  snappedOrigin: RoutePoint;
  snappedDestination: RoutePoint;
  preference: RoutePreference;
  provider: string;
  legs: RouteLeg[];
  geometry: RoutePoint[];
  distanceMeters: number;
  durationSeconds: number;
}

export interface RoadNetworkNode {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
}

export interface RoadNetworkEdge {
  id: number;
  fromNodeId: number;
  toNodeId: number;
  roadName?: string | null;
  distanceMeters: number;
  speedKph: number;
  bidirectional: boolean;
}

export interface RoadNetwork {
  nodes: RoadNetworkNode[];
  edges: RoadNetworkEdge[];
}

export interface BoundingBox {
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
}

export interface PublicTableSession {
  sessionId: number;
  tableId: number;
  tableNumber: string;
  status: 'OPEN' | 'BILL_REQUESTED' | 'SETTLED' | 'CANCELLED';
  billTotal: number;
  orderCount: number;
}

export type DeliveryStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'EN_ROUTE'
  | 'PICKED_UP'
  | 'DELIVERED'
  | 'CANCELLED';

export interface DeliveryRequest {
  orderId?: number;
  restaurantId?: number;
  destinationAddress: string;
  destinationLatitude: number;
  destinationLongitude: number;
  routePreference?: RoutePreference;
  courierName?: string;
  courierPhone?: string;
}

export interface DeliveryStatusRequest {
  status: DeliveryStatus;
  courierName?: string;
  courierPhone?: string;
}

export interface DeliveryResponse {
  id: number;
  orderId?: number | null;
  restaurantId: number;
  destinationAddress: string;
  destinationLatitude: number;
  destinationLongitude: number;
  status: DeliveryStatus;
  routePreference: RoutePreference;
  routingProvider: string;
  plannedDistanceMeters: number;
  estimatedDurationSeconds: number;
  estimatedMinutes: number;
  courierName?: string | null;
  courierPhone?: string | null;
  geometry: RoutePoint[];
  createdAt: string;
  updatedAt: string;
  dispatchedAt?: string | null;
  deliveredAt?: string | null;
}

export interface DeliveryPricingRequest {
  restaurantId: number;
  destinationLatitude: number;
  destinationLongitude: number;
  orderSubtotal?: number;
}

export interface DeliveryPricingQuote {
  restaurantId: number;
  distanceMeters: number;
  distanceKilometers: number;
  durationSeconds: number;
  estimatedMinutes: number;
  baseFee: number;
  includedKilometers: number;
  billableKilometers: number;
  additionalDistanceFee: number;
  discount: number;
  finalFee: number;
  currency: string;
  routingProvider: string;
}

export interface OfferValidationRequest {
  code: string;
  orderSubtotal: number;
  deliveryFee?: number;
  fulfilment?: string;
}

export interface OfferValidationResponse {
  valid: boolean;
  code: string;
  name?: string | null;
  type?: string | null;
  discountAmount: number;
  message: string;
}

export interface GeocodingResult {
  displayName: string;
  latitude: number;
  longitude: number;
  type?: string | null;
}

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = getAuthToken();
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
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
    const responseText = await response.text();
    if (!responseText) {
      return undefined as T;
    }
    return JSON.parse(responseText) as T;
  }

  // Table APIs
  async getAllTables(): Promise<Table[]> {
    return this.request<Table[]>('/api/tables');
  }

  async createTable(request: TableRequest): Promise<Table> {
    return this.request<Table>('/api/tables', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async getTableByQrToken(qrToken: string): Promise<Table> {
    return this.request<Table>(`/api/tables/${qrToken}`);
  }

  async updateTableStatus(id: number, request: TableStatusRequest): Promise<Table> {
    return this.request<Table>(`/api/tables/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(request),
    });
  }

  async getTableSession(qrToken: string): Promise<PublicTableSession> {
    return this.request<PublicTableSession>(`/api/tables/${qrToken}/session`);
  }

  async requestTableBill(qrToken: string): Promise<PublicTableSession> {
    return this.request<PublicTableSession>(`/api/tables/${qrToken}/request-bill`, {
      method: 'POST',
    });
  }

  // Restaurant APIs
  async getRestaurants(): Promise<Restaurant[]> {
    return this.request<Restaurant[]>('/api/restaurants');
  }

  async getRestaurant(id: number): Promise<Restaurant> {
    return this.request<Restaurant>(`/api/restaurants/${id}`);
  }

  async getRestaurantPickupPoint(id: number): Promise<RoutePoint> {
    return this.request<RoutePoint>(`/api/restaurants/${id}/pickup-point`);
  }

  // Menu APIs
  async getMenu(): Promise<MenuItem[]> {
    return this.request<MenuItem[]>('/api/menu');
  }

  // Category APIs
  async getCategories(): Promise<Category[]> {
    return this.request<Category[]>('/api/categories');
  }

  async createCategory(request: CategoryRequest): Promise<Category> {
    return this.request<Category>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateCategory(id: number, request: CategoryRequest): Promise<Category> {
    return this.request<Category>(`/api/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async updateCategoryStatus(id: number, request: CategoryStatusRequest): Promise<Category> {
    return this.request<Category>(`/api/categories/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(request),
    });
  }

  async deleteCategory(id: number): Promise<void> {
    return this.request<void>(`/api/categories/${id}`, {
      method: 'DELETE',
    });
  }

  // Menu Item APIs
  async getMenuItemById(id: number): Promise<MenuItem> {
    return this.request<MenuItem>(`/api/menu/${id}`);
  }

  async getAddOns(): Promise<AddOn[]> {
    return this.request<AddOn[]>('/api/add-ons');
  }

  async createAddOn(request: AddOnRequest): Promise<AddOn> {
    return this.request<AddOn>('/api/add-ons', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateAddOn(id: number, request: AddOnRequest): Promise<AddOn> {
    return this.request<AddOn>(`/api/add-ons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async uploadMenuImage(file: File): Promise<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE_URL}/api/menu/images`, {
      method: 'POST',
      body: formData,
      headers: getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  async createMenuItem(request: MenuItemRequest): Promise<MenuItem> {
    return this.request<MenuItem>('/api/menu', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateMenuItem(id: number, request: MenuItemRequest): Promise<MenuItem> {
    return this.request<MenuItem>(`/api/menu/${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteMenuItem(id: number): Promise<void> {
    return this.request<void>(`/api/menu/${id}`, {
      method: 'DELETE',
    });
  }

  async updateMenuItemAvailability(id: number, request: MenuItemAvailabilityRequest): Promise<MenuItem> {
    return this.request<MenuItem>(`/api/menu/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify(request),
    });
  }

  // Order APIs
  async createOrder(request: OrderRequest): Promise<OrderResponse> {
    return this.request<OrderResponse>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async retryOrderPayment(
    orderId: number,
    demoPaymentOutcome?: 'SUCCESS' | 'FAILED'
  ): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/api/orders/${orderId}/payment/retry`, {
      method: 'POST',
      body: JSON.stringify({ demoPaymentOutcome }),
    });
  }

  async initiatePayment(
    orderId: number,
    demoPaymentOutcome?: 'SUCCESS' | 'FAILED'
  ): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/api/payments/orders/${orderId}`, {
      method: 'POST',
      body: JSON.stringify({ demoPaymentOutcome } satisfies PaymentAttemptRequest),
    });
  }

  async getOrderById(id: number): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/api/orders/${id}`);
  }

  async getRestaurantOrders(restaurantId: number): Promise<OrderResponse[]> {
    return this.request<OrderResponse[]>(`/api/orders/restaurant/${restaurantId}`);
  }

  async getTableOrders(tableId: number): Promise<OrderResponse[]> {
    return this.request<OrderResponse[]>(`/api/orders/table/${tableId}`);
  }

  async updateOrderStatus(id: number, status: string): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async updateOrderItemStatus(orderId: number, itemId: number, status: string): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/api/orders/${orderId}/items/${itemId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async updateOrderPriority(id: number, priority: string): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/api/orders/${id}/priority`, {
      method: 'PATCH',
      body: JSON.stringify({ priority }),
    });
  }

  async cancelOrder(id: number): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/api/orders/${id}/cancel`, {
      method: 'POST',
    });
  }

  // Routing APIs
  async planRoute(request: RouteRequest): Promise<RouteResult> {
    return this.request<RouteResult>('/api/routing/route', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async getRoadNetwork(box?: BoundingBox): Promise<RoadNetwork> {
    const query = box
      ? `?minLatitude=${box.minLatitude}&minLongitude=${box.minLongitude}` +
        `&maxLatitude=${box.maxLatitude}&maxLongitude=${box.maxLongitude}`
      : '';
    return this.request<RoadNetwork>(`/api/routing/network${query}`);
  }

  // Delivery APIs
  async createDelivery(request: DeliveryRequest): Promise<DeliveryResponse> {
    return this.request<DeliveryResponse>('/api/deliveries', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async getDelivery(id: number): Promise<DeliveryResponse> {
    return this.request<DeliveryResponse>(`/api/deliveries/${id}`);
  }

  async getDeliveryByOrder(orderId: number): Promise<DeliveryResponse> {
    return this.request<DeliveryResponse>(`/api/deliveries/order/${orderId}`);
  }

  async getRestaurantDeliveries(restaurantId: number): Promise<DeliveryResponse[]> {
    return this.request<DeliveryResponse[]>(`/api/deliveries/restaurant/${restaurantId}`);
  }

  async getActiveDeliveries(): Promise<DeliveryResponse[]> {
    return this.request<DeliveryResponse[]>('/api/deliveries/active');
  }

  async updateDeliveryStatus(
    id: number,
    request: DeliveryStatusRequest
  ): Promise<DeliveryResponse> {
    return this.request<DeliveryResponse>(`/api/deliveries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(request),
    });
  }

  async recalculateDeliveryRoute(id: number): Promise<DeliveryResponse> {
    return this.request<DeliveryResponse>(`/api/deliveries/${id}/recalculate`, {
      method: 'POST',
    });
  }

  async getDeliveryQuote(request: DeliveryPricingRequest): Promise<DeliveryPricingQuote> {
    return this.request<DeliveryPricingQuote>('/api/delivery-pricing/quote', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async validateOffer(request: OfferValidationRequest): Promise<OfferValidationResponse> {
    return this.request<OfferValidationResponse>('/api/offers/validate', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async searchAddress(query: string, limit = 5): Promise<GeocodingResult[]> {
    return this.request<GeocodingResult[]>(
      `/api/geocoding/search?query=${encodeURIComponent(query)}&limit=${limit}`,
    );
  }

  async reverseGeocode(latitude: number, longitude: number): Promise<GeocodingResult> {
    return this.request<GeocodingResult>(
      `/api/geocoding/reverse?latitude=${latitude}&longitude=${longitude}`,
    );
  }
}

export const apiService = new ApiService();
