import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  Alert, RefreshControl, Modal
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllTables, addTable, deleteTable } from '../database';
import { Table } from '../types';
import { useAppContext } from '../context/AppContext';

export default function TableScreen({ navigation }: any) {
  const [tables, setTables] = useState<Table[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [tableNumber, setTableNumber] = useState('');
  const [tableNote, setTableNote] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const { dispatch } = useAppContext();

  const loadTables = useCallback(async () => {
    try {
      const data = await getAllTables();
      setTables(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => { loadTables(); }, [loadTables])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTables();
    setRefreshing(false);
  };

  const openAddModal = () => {
    setTableNumber('');
    setTableNote('');
    setModalVisible(true);
  };

  const handleAdd = async () => {
    const num = tableNumber.trim();
    if (!num) {
      Alert.alert('提示', '请输入桌号或名称');
      return;
    }
    try {
      await addTable(num, tableNote.trim());
      setModalVisible(false);
      setTableNumber('');
      setTableNote('');
      dispatch({ type: 'TRIGGER_REFRESH_TABLES' });
      await loadTables();
    } catch (err: any) {
      Alert.alert('错误', err.message || '添加失败，名称可能已存在');
    }
  };

  const handleAddPackaging = async () => {
    // 自动查找下一个打包编号
    const packTables = tables.filter(t => t.table_number.startsWith('打包'));
    let maxNum = 0;
    for (const t of packTables) {
      const match = t.table_number.match(/打包[-\s]*(\d+)/);
      if (match) {
        const n = parseInt(match[1]);
        if (n > maxNum) maxNum = n;
      }
    }
    const newNum = '打包-' + (maxNum + 1);
    try {
      await addTable(newNum, '');
      dispatch({ type: 'TRIGGER_REFRESH_TABLES' });
      await loadTables();
    } catch (err: any) {
      Alert.alert('错误', err.message || '添加失败');
    }
  };

  const handleDelete = (table: Table) => {
    Alert.alert(
      '删除桌位',
      '确定删除「' + table.table_number + '」吗？\n（如有未完成订单也将被删除）',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            await deleteTable(table.id);
            dispatch({ type: 'TRIGGER_REFRESH_TABLES' });
            await loadTables();
          },
        },
      ]
    );
  };

  const renderTable = ({ item }: { item: Table }) => (
    <TouchableOpacity
      style={styles.tableItem}
      onLongPress={() => handleDelete(item)}
      activeOpacity={0.7}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.tableNum}>{item.table_number}</Text>
        {item.note ? <Text style={styles.tableNote}>{item.note}</Text> : null}
      </View>
      <Text style={styles.hint}>长按删除</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>桌位管理</Text>
        <TouchableOpacity onPress={openAddModal}>
          <Text style={styles.addBtn}>+ 添加</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.packBar}>
        <TouchableOpacity style={styles.packBtn} onPress={handleAddPackaging}>
          <Text style={styles.packBtnText}>📦 + 打包</Text>
        </TouchableOpacity>
        <Text style={styles.packHint}>快速添加打包订单</Text>
      </View>

      <FlatList
        data={tables}
        renderItem={renderTable}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyView}>
            <Text style={styles.emptyText}>暂无桌位，点击右上角添加</Text>
          </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>添加桌位</Text>
            <TextInput
              style={styles.input}
              placeholder="输入桌号或名称（支持汉字）"
              value={tableNumber}
              onChangeText={setTableNumber}
              autoFocus
            />
            <TextInput
              style={[styles.input, styles.noteInput]}
              placeholder="备注（如：拼桌客人特征、打包人特征等）"
              value={tableNote}
              onChangeText={setTableNote}
              multiline
              numberOfLines={2}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setModalVisible(false); setTableNumber(''); setTableNote(''); }}>
                <Text style={styles.cancelBtnText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleAdd}>
                <Text style={styles.confirmBtnText}>确定</Text>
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
  packBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  packBtn: {
    backgroundColor: '#4a90d9',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
  },
  packBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  packHint: { fontSize: 13, color: '#999', marginLeft: 12 },
  list: { padding: 16 },
  tableItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
  },
  tableNum: { fontSize: 18, fontWeight: '600', color: '#333' },
  tableNote: { fontSize: 13, color: '#999', marginTop: 4 },
  hint: { fontSize: 12, color: '#ccc' },
  emptyView: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#999' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '80%',
  },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 14,
    fontSize: 18,
    textAlign: 'center',
  },
  noteInput: {
    marginTop: 12,
    fontSize: 14,
    textAlign: 'left',
    minHeight: 60,
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  cancelBtn: {
    flex: 1,
    padding: 12,
    marginRight: 8,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 16, color: '#666' },
  confirmBtn: {
    flex: 1,
    padding: 12,
    marginLeft: 8,
    borderRadius: 10,
    backgroundColor: '#ff6b35',
    alignItems: 'center',
  },
  confirmBtnText: { fontSize: 16, color: '#fff', fontWeight: '600' },
});
