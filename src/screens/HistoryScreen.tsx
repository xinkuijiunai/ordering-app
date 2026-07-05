import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { getCompletedOrders } from '../database';
import { OrderWithDetails } from '../types';
import { formatPrice } from '../utils/helpers';

type Props = {
  navigation: StackNavigationProp<any>;
};

export default function HistoryScreen({ navigation }: Props) {
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const data = await getCompletedOrders();
      setOrders(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => { loadOrders(); }, [loadOrders])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const renderOrder = ({ item }: { item: OrderWithDetails }) => (
    <TouchableOpacity
      style={styles.orderCard}
      onPress={() => navigation.navigate('Checkout', { orderId: item.id, tableNumber: item.table_number })}
      activeOpacity={0.7}
    >
      <View style={styles.orderHeader}>
        <View style={styles.tableBadge}>
          <Text style={styles.tableBadgeText}>{item.table_number}号桌</Text>
        </View>
        <Text style={styles.orderStatus}>已完成</Text>
      </View>
      <Text style={styles.orderTime}>{item.completed_at || item.created_at}</Text>
      <View style={styles.orderFooter}>
        <Text style={styles.itemCount}>共 {item.items?.length || 0} 件商品</Text>
        <Text style={styles.orderTotal}>{formatPrice(item.total_amount)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>历史订单</Text>
        <View style={{ width: 60 }} />
      </View>

      <FlatList
        data={orders}
        renderItem={renderOrder}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyView}>
            <Text style={styles.emptyText}>暂无历史订单</Text>
            <Text style={styles.emptySubText}>完成结算的订单会显示在这里</Text>
          </View>
        }
      />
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
  list: { padding: 16 },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tableBadge: {
    backgroundColor: '#fff3e0',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tableBadgeText: { fontSize: 14, fontWeight: '600', color: '#ff6b35' },
  orderStatus: { fontSize: 13, color: '#4caf50', fontWeight: '600' },
  orderTime: { fontSize: 13, color: '#999', marginTop: 8 },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  itemCount: { fontSize: 13, color: '#666' },
  orderTotal: { fontSize: 20, fontWeight: 'bold', color: '#ff6b35' },
  emptyView: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#999' },
  emptySubText: { fontSize: 14, color: '#bbb', marginTop: 6 },
});
