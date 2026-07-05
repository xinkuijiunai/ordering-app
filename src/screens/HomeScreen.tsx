import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { getTablesWithStatus, getPendingOrderByTable, createOrder } from '../database';
import { useAppContext } from '../context/AppContext';

type Props = {
  navigation: StackNavigationProp<any>;
};

interface TableStatus {
  id: number;
  table_number: string;
  order_status: string | null;
  order_id: number | null;
}

export default function HomeScreen({ navigation }: Props) {
  const [tables, setTables] = useState<TableStatus[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const { state } = useAppContext();

  const loadTables = useCallback(async () => {
    try {
      const data = await getTablesWithStatus();
      setTables(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTables();
    }, [loadTables, state.refreshTables])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTables();
    setRefreshing(false);
  };

  const handleTablePress = async (table: TableStatus) => {
    if (table.order_status === 'pending' && table.order_id) {
      // 已有未完成订单，进入点单页
      navigation.navigate('Order', { tableId: table.id, tableNumber: table.table_number, orderId: table.order_id });
    } else {
      // 无订单，询问是否开台
      Alert.alert(
        '开台',
        '为 ' + table.table_number + ' 号桌开台点单？',
        [
          { text: '取消', style: 'cancel' },
          {
            text: '开台',
            onPress: async () => {
              try {
                const orderId = await createOrder(table.id);
                navigation.navigate('Order', { tableId: table.id, tableNumber: table.table_number, orderId });
              } catch (err) {
                Alert.alert('错误', '开台失败');
              }
            },
          },
        ]
      );
    }
  };

  const renderTable = ({ item }: { item: TableStatus }) => {
    const isOccupied = item.order_status === 'pending';
    return (
      <TouchableOpacity
        style={[styles.tableCard, isOccupied ? styles.occupied : styles.free]}
        onPress={() => handleTablePress(item)}
        activeOpacity={0.7}
      >
        <Text style={styles.tableNumber}>{item.table_number}</Text>
        {item.table_number.startsWith('打包') ? (
          <Text style={styles.tableLabel}>打包</Text>
        ) : (
          <Text style={styles.tableLabel}>号桌</Text>
        )}
        <View style={[styles.statusBadge, isOccupied ? styles.badgeOccupied : styles.badgeFree]}>
          <Text style={styles.statusText}>{isOccupied ? '点单中' : '空闲'}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>餐饮点单记账</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.navigate('Tables')}>
            <Text style={styles.headerBtnText}>桌位</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.navigate('Products')}>
            <Text style={styles.headerBtnText}>商品</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.navigate('History')}>
            <Text style={styles.headerBtnText}>历史</Text>
          </TouchableOpacity>
        </View>
      </View>

      {tables.length === 0 ? (
        <View style={styles.emptyView}>
          <Text style={styles.emptyText}>暂无桌位</Text>
          <Text style={styles.emptySubText}>请先在「桌位」管理中添加入桌位</Text>
          <TouchableOpacity style={styles.goBtn} onPress={() => navigation.navigate('Tables')}>
            <Text style={styles.goBtnText}>前往添加桌位</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={tables}
          renderItem={renderTable}
          keyExtractor={(item) => item.id.toString()}
          numColumns={3}
          contentContainerStyle={styles.grid}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          columnWrapperStyle={styles.row}
        />
      )}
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
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  headerButtons: { flexDirection: 'row', gap: 8 },
  headerBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  headerBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  grid: { padding: 12 },
  row: { justifyContent: 'flex-start', gap: 12, marginBottom: 12 },
  tableCard: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  free: { backgroundColor: '#fff' },
  occupied: { backgroundColor: '#fff3e0' },
  tableNumber: { fontSize: 32, fontWeight: 'bold', color: '#333' },
  tableLabel: { fontSize: 14, color: '#666', marginTop: 2 },
  statusBadge: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeFree: { backgroundColor: '#e8f5e9' },
  badgeOccupied: { backgroundColor: '#fff3e0' },
  statusText: { fontSize: 12, fontWeight: '600' },
  emptyView: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 18, color: '#999', fontWeight: '600' },
  emptySubText: { fontSize: 14, color: '#bbb', marginTop: 8 },
  goBtn: {
    marginTop: 20,
    backgroundColor: '#ff6b35',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  goBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
