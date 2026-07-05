import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, Share
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { getOrderWithDetails, completeOrder } from '../database';
import { OrderWithDetails } from '../types';
import QRCode from 'react-native-qrcode-svg';
import { formatPrice, buildQRCodeData, buildOrderSummaryText, generateOrderNo } from '../utils/helpers';
import { useAppContext } from '../context/AppContext';

type Props = {
  navigation: StackNavigationProp<any>;
  route: RouteProp<any>;
};

export default function CheckoutScreen({ navigation, route }: Props) {
  const { orderId, tableNumber } = route.params;
  const [order, setOrder] = useState<OrderWithDetails | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const { dispatch } = useAppContext();

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  const loadOrder = async () => {
    try {
      const data = await getOrderWithDetails(orderId);
      setOrder(data);
    } catch (err) {
      console.error('loadOrder error:', err);
      Alert.alert('错误', '加载订单失败: ' + String(err));
    }
  };

  const handleComplete = async () => {
    try {
      console.log('Checkout: starting completeOrder with orderId=' + orderId);
      await completeOrder(orderId);
      console.log('Checkout: completeOrder succeeded');
      setIsCompleted(true);
      console.log('Checkout: set isCompleted');
      dispatch({ type: 'TRIGGER_REFRESH_TABLES' });
      console.log('Checkout: dispatched refresh');
      console.log('Checkout: starting loadOrder');
      await loadOrder();
      console.log('Checkout: loadOrder done');
    } catch (err) {
      console.error('Checkout: handleComplete error:', err);
      Alert.alert('结算失败', '错误: ' + String(err) + '\n类型: ' + (typeof err));
    }
  };

  const handleShare = async () => {
    if (!order) return;
    const text = buildOrderSummaryText(order);
    try {
      await Share.share({ message: text, title: '订单详情' });
    } catch (err) {
      // 用户取消分享
    }
  };

  const orderNo = order ? generateOrderNo() : '';
  const qrCodeData = order ? buildQRCodeData(order) : '';

  if (!order) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.navigate('Home')}>
            <Text style={styles.backBtn}>← 返回首页</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.loadingView}>
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Home')}>
          <Text style={styles.backBtn}>← 返回首页</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isCompleted ? '订单完成 ✓' : '订单结算'}</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* 桌位和订单信息 */}
        <View style={styles.summaryCard}>
          <Text style={styles.tableInfo}>{tableNumber} 号桌</Text>
          <Text style={styles.orderNo}>订单号: {orderNo}</Text>
          <Text style={styles.time}>下单时间: {order.created_at}</Text>
          {order.completed_at && (
            <Text style={styles.time}>结账时间: {order.completed_at}</Text>
          )}
        </View>

        {/* 商品清单 */}
        <View style={styles.itemsCard}>
          <Text style={styles.sectionTitle}>商品清单</Text>
          {order.items.map((item, index) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemLeft}>
                {item.product_image ? (
                  <Image source={{ uri: item.product_image }} style={styles.itemImage} />
                ) : (
                  <View style={styles.itemPlaceholder}><Text>📷</Text></View>
                )}
                <View>
                  <Text style={styles.itemName}>{item.product_name}</Text>
                  <Text style={styles.itemUnit}>¥{item.unit_price.toFixed(2)} × {item.quantity}</Text>
                </View>
              </View>
              <Text style={styles.itemSubtotal}>{formatPrice(item.subtotal)}</Text>
            </View>
          ))}
        </View>

        {/* 合计 */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>合计</Text>
          <Text style={styles.totalAmount}>{formatPrice(order.total_amount)}</Text>
        </View>

        {/* 二维码区域 - 仅完成后显示 */}
        {isCompleted && (
          <View style={styles.qrCard}>
            <Text style={styles.qrTitle}>顾客扫码查看订单</Text>
            <View style={styles.qrContainer}>
              <QRCode
                value={qrCodeData}
                size={200}
                backgroundColor="#ffffff"
                color="#000000"
              />
            </View>
            <Text style={styles.qrNote}>
              手机相机扫码即可查看订单（微信扫码需使用下方分享或复制功能）
            </Text>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Text style={styles.shareBtnText}>📤 分享到微信</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 订单原始数据 */}
        {isCompleted && (
          <View style={styles.dataCard}>
            <Text style={styles.dataTitle}>订单数据（扫码可见）</Text>
            <Text style={styles.dataText} selectable>{qrCodeData}</Text>
          </View>
        )}
      </ScrollView>

      {/* 底部按钮 */}
      <View style={styles.bottomBar}>
        {isCompleted ? (
          <TouchableOpacity
            style={styles.homeBtn}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.homeBtnText}>返回首页</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.editBtnText}>继续加菜</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.completeBtn} onPress={handleComplete}>
              <Text style={styles.completeBtnText}>✓ 顾客已支付，完成</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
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
  loadingView: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, color: '#999' },
  content: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 30 },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  tableInfo: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  orderNo: { fontSize: 14, color: '#666', marginTop: 6 },
  time: { fontSize: 14, color: '#666', marginTop: 4 },
  itemsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12, color: '#333' },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  itemImage: { width: 40, height: 40, borderRadius: 6, marginRight: 10 },
  itemPlaceholder: {
    width: 40, height: 40, borderRadius: 6, marginRight: 10,
    backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center',
  },
  itemName: { fontSize: 15, fontWeight: '500' },
  itemUnit: { fontSize: 12, color: '#999', marginTop: 2 },
  itemSubtotal: { fontSize: 16, fontWeight: 'bold', color: '#ff6b35' },
  totalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  totalAmount: { fontSize: 28, fontWeight: 'bold', color: '#ff6b35' },
  qrCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    alignItems: 'center',
  },
  qrTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 16 },
  qrContainer: {
    width: 200,
    height: 200,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
  qrNote: { fontSize: 13, color: '#999', marginTop: 12, textAlign: 'center' },
  shareBtn: {
    marginTop: 16,
    backgroundColor: '#4a90d9',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  shareBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  dataCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  dataTitle: { fontSize: 13, color: '#666', marginBottom: 8 },
  dataText: { fontSize: 11, color: '#999', fontFamily: 'monospace' },
  bottomBar: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 30,
    backgroundColor: '#fff',
    elevation: 8,
  },
  editBtn: {
    flex: 1,
    padding: 14,
    marginRight: 8,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  editBtnText: { fontSize: 16, color: '#666', fontWeight: '600' },
  completeBtn: {
    flex: 2,
    padding: 14,
    marginLeft: 8,
    borderRadius: 12,
    backgroundColor: '#4caf50',
    alignItems: 'center',
  },
  completeBtnText: { fontSize: 16, color: '#fff', fontWeight: 'bold' },
  homeBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#ff6b35',
    alignItems: 'center',
  },
  homeBtnText: { fontSize: 16, color: '#fff', fontWeight: 'bold' },
});
