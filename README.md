# 餐饮点单记账 App

面向餐饮商户的移动端点单记账工具。

## 功能

- **商品管理**：添加/编辑/删除商品（名称、价格、拍照或从相册选择图片）
- **桌位管理**：添加/删除桌位，桌位状态一目了然（空闲/点单中）
- **点单记账**：选择桌号开台，添加商品并设置数量，自动计算总价
- **结算汇总**：支付后标记完成，生成订单详情和二维码
- **历史订单**：查看已完成的订单记录
- **扫码分享**：顾客扫描二维码可查看订单详情，支持分享

## 技术栈

- React Native (Expo SDK 49)
- TypeScript
- SQLite (expo-sqlite)
- React Navigation

## 快速开始

### 1. 安装依赖

\\\ash
cd ordering-app
npm install
\\\

### 2. 启动项目

\\\ash
npx expo start
\\\

### 3. 运行在设备上

- **Android**: 安装 Expo Go App 后扫码，或连接模拟器按 \\
- **iOS**: 安装 Expo Go App 后扫码，或连接模拟器按 \i\

## 项目结构

\\\
ordering-app/
├── App.tsx                  # 入口文件，导航配置
├── src/
│   ├── database/index.ts    # SQLite 数据库层（初始化 + CRUD）
│   ├── context/AppContext.tsx # 全局状态
│   ├── screens/
│   │   ├── HomeScreen.tsx    # 首页 - 桌位概览
│   │   ├── TableScreen.tsx   # 桌位管理
│   │   ├── ProductScreen.tsx # 商品管理
│   │   ├── OrderScreen.tsx   # 点单页
│   │   ├── CheckoutScreen.tsx # 结算汇总
│   │   └── HistoryScreen.tsx # 历史订单
│   ├── types/index.ts       # TypeScript 类型定义
│   └── utils/helpers.ts     # 工具函数
├── package.json
├── app.json
├── tsconfig.json
└── babel.config.js
\\\

## 使用流程

1. 先在「商品管理」中添加商品（名称、价格、图片）
2. 在「桌位管理」中添加桌位
3. 首页点击空闲桌位 → 开台
4. 点击「点菜」选择商品、设置数量
5. 点单完成后点击「去结算」
6. 顾客支付后（支付应用外完成），点击「顾客已支付，完成」
7. 生成订单汇总和二维码，顾客扫码查看或分享
