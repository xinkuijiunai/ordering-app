import { CartItem, OrderItemWithProduct, OrderWithDetails } from '../types';

// 格式化价格 ¥XX.XX
export function formatPrice(price: number): string {
  return '¥' + price.toFixed(2);
}

// 生成订单号 (日期+随机数)
export function generateOrderNo(): string {
  const now = new Date();
  const dateStr = now.getFullYear().toString() +
    (now.getMonth() + 1).toString().padStart(2, '0') +
    now.getDate().toString().padStart(2, '0') +
    now.getHours().toString().padStart(2, '0') +
    now.getMinutes().toString().padStart(2, '0') +
    now.getSeconds().toString().padStart(2, '0');
  const rand = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return dateStr + rand;
}

// 构建订单二维码数据 (JSON 格式)
export function buildQRCodeData(order: OrderWithDetails): string {
  var orderNo = generateOrderNo();
  var text = '';
  text += '==== ' + '\u8BA2\u5355\u8BE6\u60C5' + ' ====\n';
  text += '\u8BA2\u5355\u53F7: ' + orderNo + '\n';
  text += '\u684C\u53F7: ' + order.table_number + '\n';
  text += '\u65F6\u95F4: ' + order.created_at + '\n';
  if (order.completed_at) {
    text += '\u7ED3\u8D26: ' + order.completed_at + '\n';
  }
  text += '------------------------\n';
  for (var i = 0; i < order.items.length; i++) {
    var item = order.items[i];
    text += item.product_name;
    text += '  x' + item.quantity;
    text += '  \u00a5' + Number(item.unit_price).toFixed(2);
    text += '  = \u00a5' + Number(item.subtotal).toFixed(2) + '\n';
  }
  text += '------------------------\n';
  text += '\u5408\u8BA1: \u00a5' + Number(order.total_amount).toFixed(2) + '\n';
  var url = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);
  return url;
}

export function buildOrderSummaryText(order: OrderWithDetails): string {
  let text = '========== 订单详情 ==========\n';
  text += '桌号: ' + order.table_number + '号桌\n';
  text += '订单时间: ' + order.created_at + '\n';
  if (order.completed_at) {
    text += '结账时间: ' + order.completed_at + '\n';
  }
  text += '-----------------------------\n';
  text += '商品清单:\n';
  order.items.forEach((item, index) => {
    text += (index + 1) + '. ' + item.product_name;
    text += '  ×' + item.quantity;
    text += '  ¥' + item.unit_price.toFixed(2);
    text += '  = ¥' + item.subtotal.toFixed(2) + '\n';
  });
  text += '-----------------------------\n';
  text += '总计: ¥' + order.total_amount.toFixed(2) + '\n';
  text += '=============================';
  return text;
}

// 将订单明细转换为购物车项
export function orderItemsToCartItems(items: OrderItemWithProduct[]): CartItem[] {
  return items.map(item => ({
    product_id: item.product_id,
    product_name: item.product_name,
    quantity: item.quantity,
    unit_price: item.unit_price,
    subtotal: item.subtotal,
    image_path: item.product_image,
  }));
}
