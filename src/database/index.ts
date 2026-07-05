import * as SQLite from 'expo-sqlite';
import { Product, Table, Order, OrderItem, OrderItemWithProduct, OrderWithDetails, CartItem, OrderStatus } from '../types';

let db: SQLite.WebSQLDatabase | null = null;

// 打开数据库
export function getDatabase(): SQLite.WebSQLDatabase {
  if (!db) {
    db = SQLite.openDatabase('diancan.db');
  }
  return db;
}

// 初始化数据库表
export function initDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const database = getDatabase();
    // 第一个事务：创建 products 和 tables
    database.transaction(
      (tx) => {
        tx.executeSql(
          `CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price REAL NOT NULL,
            image_path TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
          )`
        );
        tx.executeSql(
          `CREATE TABLE IF NOT EXISTS tables (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            table_number TEXT NOT NULL UNIQUE,
            note TEXT DEFAULT '',
            created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
          )`
        );
      },
      (error) => { console.warn("non-fatal", error); },
      () => {}
    );
    // 第二个事务：安全 ALTER TABLE（如果列已存在则忽略错误）
    database.transaction(
      (tx2) => {
        tx2.executeSql(
          `ALTER TABLE tables ADD COLUMN note TEXT DEFAULT ''`
        );
      },
      (error) => {},
      () => {}
    );
    // 第三个事务：创建 orders 和 order_items
    database.transaction(
      (tx3) => {
        tx3.executeSql(
          `CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            table_id INTEGER NOT NULL,
            note TEXT DEFAULT '',
            total_amount REAL NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed')),
            created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
            completed_at TEXT,
            FOREIGN KEY (table_id) REFERENCES tables(id)
          )`
        );
        tx3.executeSql(
          `CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 1,
            unit_price REAL NOT NULL,
            subtotal REAL NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id),
            FOREIGN KEY (product_id) REFERENCES products(id)
          )`
        );
      },
      (error) => reject(error),
      () => resolve()
    );
  });
}

// ==================== 商品 CRUD ====================

export function getAllProducts(): Promise<Product[]> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'SELECT * FROM products ORDER BY created_at DESC',
        [],
        (_, result) => {
          const products: Product[] = [];
          for (let i = 0; i < result.rows.length; i++) {
            products.push(result.rows.item(i));
          }
          resolve(products);
        },
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function addProduct(name: string, price: number, imagePath: string | null): Promise<number> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'INSERT INTO products (name, price, image_path) VALUES (?, ?, ?)',
        [name, price, imagePath],
        (_, result) => resolve(result.insertId!),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function updateProduct(id: number, name: string, price: number, imagePath: string | null): Promise<void> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'UPDATE products SET name = ?, price = ?, image_path = ? WHERE id = ?',
        [name, price, imagePath, id],
        () => resolve(),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function deleteProduct(id: number): Promise<void> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'DELETE FROM products WHERE id = ?',
        [id],
        () => resolve(),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

// ==================== 桌位 CRUD ====================

export function getAllTables(): Promise<Table[]> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'SELECT * FROM tables ORDER BY table_number ASC',
        [],
        (_, result) => {
          const tables: Table[] = [];
          for (let i = 0; i < result.rows.length; i++) {
            tables.push(result.rows.item(i));
          }
          resolve(tables);
        },
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function addTable(tableNumber: string, note: string = ''): Promise<number> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'INSERT INTO tables (table_number, note) VALUES (?, ?)',
        [tableNumber, note],
        (_, result) => resolve(result.insertId!),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function deleteTable(id: number): Promise<void> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql('DELETE FROM orders WHERE table_id = ? AND status = ?', [id, 'pending']);
      tx.executeSql(
        'DELETE FROM tables WHERE id = ?',
        [id],
        () => resolve(),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

// ==================== 订单 CRUD ====================

export function getTablesWithStatus(): Promise<(Table & { order_status: OrderStatus | null; order_id: number | null })[]> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        `SELECT t.*, o.status as order_status, o.id as order_id
         FROM tables t
         LEFT JOIN orders o ON o.table_id = t.id AND o.status = 'pending'
         ORDER BY t.table_number ASC`,
        [],
        (_, result) => {
          const data: any[] = [];
          for (let i = 0; i < result.rows.length; i++) {
            data.push(result.rows.item(i));
          }
          resolve(data);
        },
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function createOrder(tableId: number, note: string = ''): Promise<number> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'INSERT INTO orders (table_id, total_amount, status, note) VALUES (?, 0, ?, ?)',
        [tableId, 'pending', note],
        (_, result) => resolve(result.insertId!),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function getPendingOrderByTable(tableId: number): Promise<Order | null> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'SELECT * FROM orders WHERE table_id = ? AND status = ? LIMIT 1',
        [tableId, 'pending'],
        (_, result) => {
          if (result.rows.length > 0) {
            resolve(result.rows.item(0));
          } else {
            resolve(null);
          }
        },
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function getOrderWithDetails(orderId: number): Promise<OrderWithDetails | null> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        `SELECT o.*, t.table_number
         FROM orders o
         JOIN tables t ON t.id = o.table_id
         WHERE o.id = ?`,
        [orderId],
        (_, result) => {
          if (result.rows.length === 0) { resolve(null); return; }
          const order = result.rows.item(0);
          tx.executeSql(
            `SELECT oi.*, p.name as product_name, p.image_path as product_image
             FROM order_items oi
             JOIN products p ON p.id = oi.product_id
             WHERE oi.order_id = ?`,
            [orderId],
            (_, itemsResult) => {
              const items: OrderItemWithProduct[] = [];
              for (let i = 0; i < itemsResult.rows.length; i++) {
                items.push(itemsResult.rows.item(i));
              }
              resolve({ ...order, items });
            },
            (_, error) => { reject(error); return false; }
          );
        },
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function completeOrder(orderId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        `UPDATE orders SET status = ?, completed_at = datetime('now','localtime') WHERE id = ?`,
        ['completed', orderId],
        () => resolve(),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function getCompletedOrders(): Promise<OrderWithDetails[]> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        `SELECT o.*, t.table_number
         FROM orders o
         JOIN tables t ON t.id = o.table_id
         WHERE o.status = ?
         ORDER BY o.completed_at DESC`,
        ['completed'],
        (_, result) => {
          const orderRows: any[] = [];
          for (let i = 0; i < result.rows.length; i++) {
            orderRows.push(result.rows.item(i));
          }
          const orders: OrderWithDetails[] = [];
          let completed = 0;
          if (orderRows.length === 0) {
            resolve(orders);
            return;
          }
          for (const order of orderRows) {
            tx.executeSql(
              `SELECT oi.*, p.name as product_name, p.image_path as product_image
               FROM order_items oi
               JOIN products p ON p.id = oi.product_id
               WHERE oi.order_id = ?`,
              [order.id],
              (_, itemsResult) => {
                const items: OrderItemWithProduct[] = [];
                for (let j = 0; j < itemsResult.rows.length; j++) {
                  items.push(itemsResult.rows.item(j));
                }
                orders.push({ ...order, items });
                completed++;
                if (completed === orderRows.length) {
                  resolve(orders);
                }
              },
              (_, error) => { reject(error); return false; }
            );
          }
        },
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

// ==================== 订单明细 CRUD ====================

export function addOrderItem(orderId: number, productId: number, quantity: number, unitPrice: number): Promise<void> {
  const subtotal = quantity * unitPrice;
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'SELECT id, quantity FROM order_items WHERE order_id = ? AND product_id = ?',
        [orderId, productId],
        (_, result) => {
          if (result.rows.length > 0) {
            const existing = result.rows.item(0);
            const newQty = existing.quantity + quantity;
            const newSubtotal = newQty * unitPrice;
            tx.executeSql(
              'UPDATE order_items SET quantity = ?, subtotal = ? WHERE id = ?',
              [newQty, newSubtotal, existing.id],
              () => {
                tx.executeSql(
                  'UPDATE orders SET total_amount = (SELECT COALESCE(SUM(subtotal), 0) FROM order_items WHERE order_id = ?) WHERE id = ?',
                  [orderId, orderId],
                  () => resolve(),
                  (_, error) => { reject(error); return false; }
                );
              },
              (_, error) => { reject(error); return false; }
            );
          } else {
            tx.executeSql(
              'INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)',
              [orderId, productId, quantity, unitPrice, subtotal],
              () => {
                tx.executeSql(
                  'UPDATE orders SET total_amount = (SELECT COALESCE(SUM(subtotal), 0) FROM order_items WHERE order_id = ?) WHERE id = ?',
                  [orderId, orderId],
                  () => resolve(),
                  (_, error) => { reject(error); return false; }
                );
              },
              (_, error) => { reject(error); return false; }
            );
          }
        },
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function getOrderItems(orderId: number): Promise<OrderItemWithProduct[]> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        `SELECT oi.*, p.name as product_name, p.image_path as product_image
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = ?`,
        [orderId],
        (_, result) => {
          const items: OrderItemWithProduct[] = [];
          for (let i = 0; i < result.rows.length; i++) {
            items.push(result.rows.item(i));
          }
          resolve(items);
        },
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function deleteOrderItem(itemId: number, orderId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql('DELETE FROM order_items WHERE id = ?', [itemId]);
      tx.executeSql(
        'UPDATE orders SET total_amount = (SELECT COALESCE(SUM(subtotal), 0) FROM order_items WHERE order_id = ?) WHERE id = ?',
        [orderId, orderId],
        () => resolve(),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}

export function updateOrderItemQuantity(itemId: number, quantity: number, orderId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    getDatabase().transaction((tx) => {
      tx.executeSql(
        'UPDATE order_items SET quantity = ?, subtotal = ? * unit_price WHERE id = ?',
        [quantity, quantity, itemId]
      );
      tx.executeSql(
        'UPDATE orders SET total_amount = (SELECT COALESCE(SUM(subtotal), 0) FROM order_items WHERE order_id = ?) WHERE id = ?',
        [orderId, orderId],
        () => resolve(),
        (_, error) => { reject(error); return false; }
      );
    });
  });
}
