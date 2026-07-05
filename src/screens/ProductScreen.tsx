import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  Image, Alert, Modal, ScrollView
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';
import { getAllProducts, addProduct, updateProduct, deleteProduct } from '../database';
import { Product } from '../types';
import { useAppContext } from '../context/AppContext';
import { formatPrice } from '../utils/helpers';

export default function ProductScreen({ navigation }: any) {
  const [products, setProducts] = useState<Product[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [imagePath, setImagePath] = useState<string | null>(null);
  const { dispatch } = useAppContext();

  const loadProducts = useCallback(async () => {
    try {
      const data = await getAllProducts();
      setProducts(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => { loadProducts(); }, [loadProducts])
  );

  const resetForm = () => {
    setName('');
    setPrice('');
    setImagePath(null);
    setEditProduct(null);
  };

  const openAdd = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEdit = (product: Product) => {
    setEditProduct(product);
    setName(product.name);
    setPrice(product.price.toString());
    setImagePath(product.image_path);
    setModalVisible(true);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets.length > 0) {
      setImagePath(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('提示', '需要相机权限才能拍照');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets.length > 0) {
      setImagePath(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('提示', '请输入商品名称');
      return;
    }
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      Alert.alert('提示', '请输入有效价格');
      return;
    }
    try {
      if (editProduct) {
        await updateProduct(editProduct.id, name.trim(), priceNum, imagePath);
      } else {
        await addProduct(name.trim(), priceNum, imagePath);
      }
      setModalVisible(false);
      resetForm();
      dispatch({ type: 'TRIGGER_REFRESH_PRODUCTS' });
      await loadProducts();
    } catch (err: any) {
      Alert.alert('错误', err.message || '保存失败');
    }
  };

  const handleDelete = (product: Product) => {
    Alert.alert(
      '删除商品',
      '确定删除「' + product.name + '」吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            await deleteProduct(product.id);
            dispatch({ type: 'TRIGGER_REFRESH_PRODUCTS' });
            await loadProducts();
          },
        },
      ]
    );
  };

  const renderProduct = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.productItem}
      onPress={() => openEdit(item)}
      onLongPress={() => handleDelete(item)}
      activeOpacity={0.7}
    >
      {item.image_path ? (
        <Image source={{ uri: item.image_path }} style={styles.productImage} />
      ) : (
        <View style={styles.placeholderImage}>
          <Text style={styles.placeholderText}>📷</Text>
        </View>
      )}
      <View style={styles.productInfo}>
        <Text style={styles.productName}>{item.name}</Text>
        <Text style={styles.productPrice}>{formatPrice(item.price)}</Text>
      </View>
      <Text style={styles.editHint}>点击编辑</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>商品管理</Text>
        <TouchableOpacity onPress={openAdd}>
          <Text style={styles.addBtn}>+ 添加</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={products}
        renderItem={renderProduct}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyView}>
            <Text style={styles.emptyText}>暂无商品，点击右上角添加</Text>
          </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <ScrollView style={styles.modalOverlay} contentContainerStyle={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editProduct ? '编辑商品' : '添加商品'}</Text>

            <Text style={styles.label}>商品名称</Text>
            <TextInput
              style={styles.input}
              placeholder="输入商品名称"
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>价格 (元)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />

            <Text style={styles.label}>商品图片</Text>
            <View style={styles.imageButtons}>
              <TouchableOpacity style={styles.imageBtn} onPress={takePhoto}>
                <Text style={styles.imageBtnText}>📷 拍照</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.imageBtn} onPress={pickImage}>
                <Text style={styles.imageBtnText}>🖼 相册</Text>
              </TouchableOpacity>
            </View>

            {imagePath && (
              <Image source={{ uri: imagePath }} style={styles.previewImage} />
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setModalVisible(false); resetForm(); }}>
                <Text style={styles.cancelBtnText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleSave}>
                <Text style={styles.confirmBtnText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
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
  list: { padding: 16 },
  productItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
  },
  productImage: { width: 60, height: 60, borderRadius: 8, marginRight: 12 },
  placeholderImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: { fontSize: 24 },
  productInfo: { flex: 1 },
  productName: { fontSize: 16, fontWeight: '600', color: '#333' },
  productPrice: { fontSize: 18, color: '#ff6b35', fontWeight: 'bold', marginTop: 4 },
  editHint: { fontSize: 12, color: '#ccc' },
  emptyView: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#999' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContainer: { justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  label: { fontSize: 14, color: '#666', marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
  },
  imageButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  imageBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  imageBtnText: { fontSize: 15, color: '#333' },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: 10,
    marginTop: 12,
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 },
  cancelBtn: {
    flex: 1,
    padding: 14,
    marginRight: 8,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 16, color: '#666' },
  confirmBtn: {
    flex: 1,
    padding: 14,
    marginLeft: 8,
    borderRadius: 10,
    backgroundColor: '#ff6b35',
    alignItems: 'center',
  },
  confirmBtnText: { fontSize: 16, color: '#fff', fontWeight: '600' },
});
