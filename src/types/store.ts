export type MaterialType = 'Honeycomb Triply' | 'Triply Stainless Steel' | 'Cast & Steel' | 'Combo Set';

export type CategorySlug = string;

export interface ProductVariant {
  id: string;
  label: string;
  capacityOrSize: string;
  price: number;
  mrp: number;
  sku: string;
  weight: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  verified: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  subtitle: string;
  category: CategorySlug;
  categoryLabel: string;
  collection: 'honeycomb' | 'triply' | 'super-cuker' | 'super-combos';
  material: MaterialType;
  badge?: string;
  isBestseller?: boolean;
  isNew?: boolean;
  rating: number;
  reviewCount: number;
  warrantyYears: number;
  cooktops: string[];
  images: string[];
  description: string;
  highlights: string[];
  variants: ProductVariant[];
  specs: ProductSpec[];
  careTips: string[];
  reviews: ProductReview[];
}

export interface CategoryInfo {
  slug: CategorySlug;
  name: string;
  tagline: string;
  image: string;
  itemCountLabel: string;
}

export interface CollectionInfo {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  image: string;
  filterCollection?: Product['collection'];
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  userId?: string;
  createdAt: string;
  status: 'Confirmed' | 'Packed' | 'Shipped' | 'Out for Delivery' | 'Delivered';
  estimatedDelivery: string;
  items: Array<{
    productId: string;
    name: string;
    variantLabel: string;
    price: number;
    quantity: number;
    image: string;
  }>;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  couponCode?: string;
  paymentMethod: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  shiprocketOrderId?: number;
  shiprocketShipmentId?: number;
  labelUrl?: string;
  pickupStatus?: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export interface CustomerUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  provider: string;
  isAdmin: boolean;
}

export interface CustomerProfile {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export interface CouponRule {
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  label: string;
  active: boolean;
}

export interface InquiryRecord {
  id: string;
  type: 'Contact' | 'Warranty' | 'Corporate Gifting';
  name: string;
  email: string;
  phone: string;
  orderId?: string;
  message: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
}

