export type Role = "admin" | "user" | "seller";
export type SellerStatus = "pending" | "approved" | "rejected";
export type ListingCondition = "new" | "like-new" | "used" | "refurbished";
export type ListingStatus = "pending" | "approved" | "rejected" | "sold";
export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type ApplicationStatus = "pending" | "approved" | "rejected";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  sellerStatus: SellerStatus | null;
  profileImage: string | null;
  phone: string;
  address: string;
  businessName: string;
  businessDescription: string;
  isBanned: boolean;
  emailVerified: boolean;
  wishlistCount: number;
  createdAt: string | null;
  updatedAt: string | null;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  listingCount?: number;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type ListingSeller = {
  id: string | null;
  name: string;
  contactName: string | null;
  profileImage: string | null;
  businessName: string | null;
  verified: boolean;
  memberSince: string | null;
};

export type Listing = {
  id: string;
  title: string;
  description: string;
  images: string[];
  priceMinor: number;
  price: number;
  currency: string;
  condition: ListingCondition;
  category: { id: string; name: string; slug: string } | null;
  categoryId: string | null;
  location: string;
  sellerId: string | null;
  seller: ListingSeller;
  status: ListingStatus;
  isFeatured: boolean;
  views: number;
  rating: { average: number; count: number };
  createdAt: string | null;
  updatedAt: string | null;
  archived: boolean;
  // Admin / seller-only fields
  moderationNote?: string;
  archivedAt?: string | null;
  soldAt?: string | null;
  soldTo?: string | null;
  reservation?: { buyerId: string; expiresAt: string } | null;
};

export type PageMeta = {
  page: number;
  pageSize: number;
  limit?: number;
  total: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
};

export type ListingPage = {
  items: Listing[];
  meta: PageMeta;
  sort?: string;
};

export type ListingFacets = {
  locations: Array<{ location: string; count: number }>;
  conditions: Array<{ condition: ListingCondition; count: number }>;
  priceRange: { min: number; max: number };
};

export type Review = {
  id: string;
  orderId: string;
  reviewerId: string;
  sellerId: string;
  listingId: string;
  rating: number;
  comment: string;
  createdAt: string | null;
  orderNumber?: string | null;
  listingTitle?: string | null;
  reviewer?: { id?: string; name: string; profileImage: string | null } | null;
  seller?: { name: string; profileImage: string | null } | null;
  listing?: { id: string; title: string } | null;
};

export type ListingReviews = {
  items: Review[];
  summary: { average: number; count: number };
  meta: PageMeta;
};

export type Contact = {
  id: string | null;
  name: string;
  email: string;
  profileImage: string | null;
  businessName: string | null;
};

export type ShippingAddress = {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  area?: string;
  postalCode?: string;
  notes?: string;
};

export type OrderActions = {
  canShip?: boolean;
  canDeliver?: boolean;
  canCancel?: boolean;
  canReview?: boolean;
  canRefund?: boolean;
  canDownloadReceipt?: boolean;
};

export type Order = {
  id: string;
  orderNumber: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  listing: {
    id: string;
    title: string;
    image: string | null;
    condition: string | null;
    priceMinor: number;
    price: number;
    currency: string;
  };
  amountMinor: number;
  amount: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingAddress: ShippingAddress | null;
  timeline: Array<{ status: string; at: string; by?: string; note?: string }>;
  buyer: Contact;
  seller: Contact;
  reviewed: boolean;
  review?: { rating: number } | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  refundReason: string;
  createdAt: string | null;
  updatedAt: string | null;
  actions: OrderActions;
  payments?: Array<{
    id: string;
    status: PaymentStatus;
    method: string;
    amountMinor: number;
    amount: number;
    currency: string;
    transactionId: string | null;
    checkoutSessionId: string | null;
    createdAt: string | null;
    paidAt: string | null;
    refundedAt: string | null;
  }>;
};

export type CheckoutResult = {
  orderId: string;
  orderNumber: string;
  sessionId: string;
  checkoutUrl: string;
  amountMinor: number;
  amount: number;
  currency: string;
  reused?: boolean;
  alreadyPaid?: boolean;
};

export type PaymentSummary = {
  orderId: string;
  orderNumber: string;
  listingId: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  amountMinor: number;
  amount: number;
  currency: string;
  transactionId: string | null;
  receiptAvailable: boolean;
  pending?: boolean;
  unpaid?: boolean;
  expired?: boolean;
  refunded?: boolean;
  alreadyProcessed?: boolean;
  refundPending?: boolean;
  sessionStatus?: string | null;
  stripeUnavailable?: boolean;
  final?: boolean;
  verifiedAt?: string;
};

export type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  relatedIds: Record<string, string>;
  read: boolean;
  readAt: string | null;
  createdAt: string;
};

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  relatedIds: Record<string, string>;
  read: boolean;
  readAt: string | null;
  createdAt: string;
};

export type SellerApplication = {
  id: string;
  businessName: string;
  businessDescription: string;
  status: ApplicationStatus;
  reviewNote: string;
  reviewedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  document: { name: string; mimeType: string; size: number } | null;
  // admin only
  userId?: string;
  reviewedBy?: string | null;
  documentId?: string | null;
  applicant?: {
    id: string;
    name: string;
    email: string;
    profileImage: string | null;
    role: Role;
    sellerStatus: SellerStatus | null;
    isBanned: boolean;
  } | null;
};

export type UploadedDocument = {
  documentId: string;
  originalName: string;
  mimeType: string;
  size: number;
};

export type AssistantListing = {
  id: string;
  title: string;
  price: number;
  priceMinor: number;
  currency: string;
  condition: ListingCondition;
  location: string;
  category: string | null;
  image: string | null;
  status: ListingStatus;
  available: boolean;
  url: string;
};

export type AssistantReply = {
  intent: "search" | "info" | "greeting" | "other";
  message: string;
  criteria: Record<string, string | number>;
  listings: AssistantListing[];
  meta: PageMeta | null;
  resultTotal: number;
  source: string;
};

/* ------------------------------ Dashboards ------------------------------ */

export type ChartPoint = { month: string; label: string; value: number };
export type MoneyChartPoint = { month: string; label: string; valueMinor: number; value: number };

export type AdminOverview = {
  currency: string;
  generatedAt: string;
  users: { total: number; admin: number; user: number; seller: number; newLast6Months: number };
  sellers: { total: number; pending: number; approved: number; rejected: number; unspecified: number };
  applications: {
    pending: number;
    trends: Array<{ month: string; label: string; approved: number; rejected: number }>;
  };
  listings: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    sold: number;
    archived: number;
    totalViews: number;
  };
  orders: { total: number; pending: number; confirmed: number; shipped: number; delivered: number; cancelled: number; refunded: number };
  revenue: { totalMinor: number; total: number; paidOrders: number };
  charts: {
    monthlyRevenue: MoneyChartPoint[];
    monthlyOrders: ChartPoint[];
    monthlyListings: ChartPoint[];
    sellerApprovalTrends: Array<{ month: string; label: string; approved: number; rejected: number }>;
    popularCategories: Array<{ categoryId: string; name: string; slug: string; count: number }>;
  };
  recentOrders: Order[];
};

export type SellerOverview = {
  currency: string;
  generatedAt: string;
  listings: { total: number; active: number; pending: number; rejected: number; sold: number; totalViews: number };
  orders: OrderCounts;
  revenue: { totalMinor: number; total: number; paidOrders: number };
  pendingShipments: number;
  charts: {
    monthlyRevenue: MoneyChartPoint[];
    monthlySales: ChartPoint[];
    topListings: Array<{ listingId: string; title: string; sales: number; revenueMinor: number; revenue: number }>;
  };
  recentOrders: Order[];
};

export type OrderCounts = {
  total: number;
  pending: number;
  confirmed: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  refunded: number;
};

export type BuyerOverview = {
  currency: string;
  generatedAt: string;
  orders: OrderCounts;
  spending: { totalMinor: number; total: number; paidOrders: number };
  wishlistCount: number;
  recentOrders: Order[];
  recentReviews: Review[];
};

export type SellerListingPage = {
  items: Listing[];
  meta: PageMeta;
  counts: { pending: number; approved: number; rejected: number; sold: number };
};

export type AdminUserDetail = {
  user: User;
  stats: {
    buyerOrders: number;
    sellerOrders: number;
    listings: number;
    applications: number;
    totalSpentMinor: number;
  };
};

export type Transaction = {
  id: string;
  orderId: string;
  orderNumber: string | null;
  buyerId: string;
  sellerId: string;
  listingTitle: string | null;
  amountMinor: number;
  amount: number;
  currency: string;
  method: string;
  status: PaymentStatus;
  transactionId: string | null;
  checkoutSessionId: string | null;
  createdAt: string | null;
  paidAt: string | null;
  refundedAt: string | null;
};
