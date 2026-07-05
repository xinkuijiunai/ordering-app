// 商品
export interface Product {
  id: number;
  name: string;
  price: number;
  image_path: string | null;
  created_at: string;
}

// 桌位
export interface Table {
  id: number;
  table_number: string;
  note: string;
  created_at: string;
}

// 订单状态
export type OrderStatus = 'pending' | 'completed';

// 订单
export interface Order {
  id: number;
  table_id: number;
  note: string;
  total_amount: number;
  status: OrderStatus;
  created_at: string;
  completed_at: string | null;
}

// 订单明细
export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

// 带商品信息的订单明细
export interface OrderItemWithProduct extends OrderItem {
  product_name: string;
  product_image: string | null;
}

// 带桌号和明细的订单
export interface OrderWithDetails extends Order {
  table_number: string;
  items: OrderItemWithProduct[];
}

// 购物车中临时商品项
export interface CartItem {
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  image_path: string | null;
}
