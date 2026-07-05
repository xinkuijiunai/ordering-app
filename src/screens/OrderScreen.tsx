import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Image,
  Alert, Modal, TextInput
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { getAllProducts, getOrderItems, addOrderItem, deleteOrderItem, updateOrderItemQuantity } from '../database';
import { Product, OrderItemWithProduct, CartItem } from '../types';
import { formatPrice } from '../utils/helpers';
import { useAppContext } from '../context/AppContext';

type Props = {
  navigation: StackNavigationProp<any>;
  route: RouteProp<any>;
};

export default function OrderScreen({ navigation, route }: Props) {
  const { tableId, tableNumber, orderId } = route.params;
  const [products, setProducts] = useState<Product[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItemWithProduct[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<Set<number>>(new Set());
  const [quantity, setQuantity] = useState('1');
  const { dispatch } = useAppContext();

  const loadData = useCallback(async () => {
    try {
      const [prods, items] = await Promise.all([
        getAllProducts(),
        getOrderItems(orderId),
      ]);
      setProducts(prods);
      setOrderItems(items);
      const total = items.reduce((sum, item) => sum + item.subtotal, 0);
      setTotalAmount(total);
    } catch (err) {
      console.error(err);
    }
  }, [orderId]);

  useFocusEffect(
    useCallback(() => { loadData(); }, [loadData])
  );

  const openProductPicker = () => {
    setSelectedProducts(new Set());
    setQuantity('1');
    setShowProductPicker(true);
  };

  const toggleProduct = (productId: number) => {
    setSelectedProducts(prev => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const handleAddItems = async () => {
    if (selectedProducts.size === 0) {
      Alert.alert('提示', '请选择至少一个商品');
      return;
    }
    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      Alert.alert('提示', '请输入有效数量');
      return;
    }
    try {
      const selectedProds = products.filter(p => selectedProducts.has(p.id));
      for (const prod of selectedProds) {
        await addOrderItem(orderId, prod.id, qty, prod.price);
      }
      setShowProductPicker(false);
      dispatch({ type: 'TRIGGER_REFRESH_PRODUCTS' });
      await loadData();
    } catch (err: any) {
      Alert.alert('错误', err.message || '添加失败');
    }
  };

  

  const handleDeleteItem = (item: OrderItemWithProduct) => {
    Alert.alert(
      '删除商品',
      '确定删除「' + item.product_name + '」吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            await deleteOrderItem(item.id, orderId);
            await loadData();
          },
        },
      ]
    );
  };

  const handleQuantityChange = (item: OrderItemWithProduct, delta: number) => {
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      handleDeleteItem(item);
      return;
    }
    updateOrderItemQuantity(item.id, newQty, orderId).then(() => loadData());
  };

  const handleCheckout = () => {
    if (orderItems.length === 0) {
      Alert.alert('提示', '请先添加商品');
      return;
    }
    navigation.navigate('Checkout', { orderId, tableNumber });
  };

  const renderOrderItem = ({ item }: { item: OrderItemWithProduct }) => (
    <View style={styles.orderItem}>
      {item.product_image ? (
        <Image source={{ uri: item.product_image }} style={styles.itemImage} />
      ) : (
        <View style={styles.itemPlaceholder}><Text>📷</Text></View>
      )}
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.product_name}</Text>
        <Text style={styles.itemPrice}>{formatPrice(item.unit_price)}/份</Text>
      </View>
      <View style={styles.quantityControl}>
        <TouchableOpacity style={styles.qtyBtn} onPress={() => handleQuantityChange(item, -1)}>
          <Text style={styles.qtyBtnText}>−</Text>
        </TouchableOpacity>
        <Text style={styles.qtyText}>{item.quantity}</Text>
        <TouchableOpacity style={styles.qtyBtn} onPress={() => handleQuantityChange(item, 1)}>
          <Text style={styles.qtyBtnText}>+</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.itemTotal}>
        <Text style={styles.itemTotalText}>{formatPrice(item.subtotal)}</Text>
        <TouchableOpacity onPress={() => handleDeleteItem(item)}>
          <Text style={styles.deleteBtn}>删除</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderProductGrid = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={[styles.productGridItem, selectedProducts.has(item.id) && styles.productGridItemSelected]}
      onPress={() => toggleProduct(item.id)}
    >
      {item.image_path ? (
        <Image source={{ uri: item.image_path }} style={styles.gridImage} />
      ) : (
        <View style={styles.gridPlaceholder}><Text>📷</Text></View>
      )}
      <Text style={styles.gridName} numberOfLines={1}>{item.name}</Text>
      <Text style={styles.gridPrice}>{formatPrice(item.price)}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{tableNumber} 号桌 · 点单</Text>
        <TouchableOpacity onPress={openProductPicker}>
          <Text style={styles.addBtn}>+ 点菜</Text>
        </TouchableOpacity>
      </View>

      {orderItems.length === 0 ? (
        <View style={styles.emptyView}>
          <Text style={styles.emptyText}>暂无点单</Text>
          <Text style={styles.emptySubText}>点击右上角「点菜」添加商品</Text>
        </View>
      ) : (
        <FlatList
          data={orderItems}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
        />
      )}

      {/* 底部结算栏 */}
      <View style={styles.bottomBar}>
        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>合计：</Text>
          <Text style={styles.totalAmount}>{formatPrice(totalAmount)}</Text>
        </View>
        <TouchableOpacity style={styles.checkoutBtn} onPress={handleCheckout}>
          <Text style={styles.checkoutBtnText}>去结算</Text>
        </TouchableOpacity>
      </View>

      {/* 商品选择 Modal */}
      <Modal visible={showProductPicker} transparent animationType="slide">
        <View style={styles.pickerOverlay}>
          <View style={styles.pickerContent}>
            <Text style={styles.pickerTitle}>选择商品</Text>
            {products.length === 0 ? (
              <Text style={styles.noProductText}>暂无商品，请先添加</Text>
            ) : (
              <FlatList
                data={products}
                renderItem={renderProductGrid}
                keyExtractor={(item) => item.id.toString()}
                numColumns={3}
                columnWrapperStyle={styles.gridRow}
                style={styles.productGrid}
              />
            )}

            <View style={styles.qtySection}>
                <Text style={styles.selectedCount}>已选 {selectedProducts.size} 种商品</Text><Text style={styles.qtyLabel}>每份数量：</Text>
                <View style={styles.qtyInputRow}>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => setQuantity(Math.max(1, parseInt(quantity) - 1).toString())}>
                    <Text style={styles.qtyBtnText}>−</Text>
                  </TouchableOpacity>
                  <TextInput
                    style={styles.qtyInput}
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="number-pad"
                  />
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => setQuantity((parseInt(quantity) + 1).toString())}>
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

            <View style={styles.pickerButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowProductPicker(false)}>
                <Text style={styles.cancelBtnText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, selectedProducts.size === 0 && styles.disabledBtn]}
                onPress={handleAddItems}
                
              >
                <Text style={styles.confirmBtnText}>添加</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#ff6b35',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: { color: '#fff', fontSize: 16 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  addBtn: { color: '#fff', fontSize: 16, fontWeight: '600' },
  list: { padding: 12 },
  orderItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
  },
  itemImage: { width: 44, height: 44, borderRadius: 8, marginRight: 10 },
  itemPlaceholder: {
    width: 44, height: 44, borderRadius: 8, marginRight: 10,
    backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center',
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#333' },
  itemPrice: { fontSize: 12, color: '#999', marginTop: 2 },
  quantityControl: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 8 },
  qtyBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#ff6b35', justifyContent: 'center', alignItems: 'center',
  },
  qtyBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold', lineHeight: 18 },
  qtyText: { fontSize: 16, fontWeight: '600', marginHorizontal: 10, minWidth: 20, textAlign: 'center' },
  itemTotal: { alignItems: 'flex-end', marginLeft: 8 },
  itemTotalText: { fontSize: 15, fontWeight: 'bold', color: '#ff6b35' },
  deleteBtn: { fontSize: 12, color: '#ff4444', marginTop: 4 },
  emptyView: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 18, color: '#999', fontWeight: '600' },
  emptySubText: { fontSize: 14, color: '#bbb', marginTop: 8 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    paddingBottom: 30,
    elevation: 8,
  },
  totalSection: { flex: 1, flexDirection: 'row', alignItems: 'baseline' },
  totalLabel: { fontSize: 16, color: '#666' },
  totalAmount: { fontSize: 28, fontWeight: 'bold', color: '#ff6b35' },
  checkoutBtn: {
    backgroundColor: '#ff6b35',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
  },
  checkoutBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  pickerContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  pickerTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  noProductText: { textAlign: 'center', color: '#999', marginVertical: 20 },
  productGrid: { maxHeight: 300 },
  gridRow: { justifyContent: 'flex-start', gap: 8, marginBottom: 8 },
  productGridItem: {
    width: '30%',
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  productGridItemSelected: { borderColor: '#ff6b35', backgroundColor: '#fff3e0' },
  gridImage: { width: 60, height: 60, borderRadius: 8 },
  gridPlaceholder: {
    width: 60, height: 60, borderRadius: 8,
    backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center',
  },
  gridName: { fontSize: 13, marginTop: 6, fontWeight: '500' },
  gridPrice: { fontSize: 13, color: '#ff6b35', fontWeight: 'bold', marginTop: 2 },
  qtySection: { flexDirection: 'row', alignItems: 'center', marginTop: 12, justifyContent: 'center' },
  selectedCount: { fontSize: 14, color: '#ff6b35', fontWeight: '600', marginRight: 12 },
  qtyLabel: { fontSize: 14, color: '#666', fontWeight: '600', marginRight: 8 },
  qtyInputRow: { flexDirection: 'row', alignItems: 'center' },
  qtyInput: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    padding: 8, fontSize: 18, width: 60, textAlign: 'center', marginHorizontal: 8,
  },
  pickerButtons: { flexDirection: 'row', marginTop: 16 },
  cancelBtn: {
    flex: 1, padding: 14, marginRight: 8, borderRadius: 10,
    backgroundColor: '#f0f0f0', alignItems: 'center',
  },
  cancelBtnText: { fontSize: 16, color: '#666' },
  confirmBtn: {
    flex: 1, padding: 14, marginLeft: 8, borderRadius: 10,
    backgroundColor: '#ff6b35', alignItems: 'center',
  },
  confirmBtnText: { fontSize: 16, color: '#fff', fontWeight: '600' },
  disabledBtn: { backgroundColor: '#ccc' },
});
