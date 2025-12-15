# 电商小程序后端云函数部署指南

## 一、云函数模块说明

本目录包含电商小程序后端的所有云函数模块，每个模块为独立的云函数入口，功能如下：

| 模块名 | 功能描述 | 主要接口 |
|-------|---------|---------|
| goodsManager | 商品管理接口 | addGoods（添加商品）、getGoodsList（查询商品列表） |
| orderManager | 订单管理接口 | createOrder（创建订单）、getUserOrders（查询用户订单） |
| userManager | 用户管理接口 | saveAddress（保存地址）、getAddressList（获取地址列表） |
| pay | 支付接口 | prepay（预支付）、payCallback（支付回调） |
| common | 通用工具接口 | getOpenId（获取OpenID）、generateId（生成唯一ID）、validateParams（参数验证） |

## 二、部署步骤

### 1. 初始化云开发环境

1. 打开微信开发者工具，选择项目根目录
2. 点击工具栏中的「云开发」按钮，开通云开发环境
3. 在云开发控制台中，记录环境ID，用于后续配置

### 2. 上传云函数

#### 方法一：使用微信开发者工具上传

1. 右键点击每个云函数目录（如 `cloudfunctions/goodsManager`）
2. 选择「上传并部署：云端安装依赖」
3. 等待上传完成，重复以上步骤上传所有云函数

#### 方法二：使用命令行工具上传

1. 安装 `@cloudbase/cli` 工具
   ```bash
   npm install -g @cloudbase/cli
   ```

2. 登录云开发控制台
   ```bash
   tcb login
   ```

3. 上传所有云函数
   ```bash
   tcb functions:deploy --env <your-env-id> goodsManager orderManager userManager pay common
   ```

### 3. 创建数据库集合

在云开发控制台中，创建以下数据库集合：

| 集合名 | 描述 |
|-------|-----|
| goods | 商品数据集合 |
| orders | 订单数据集合 |
| userInfo | 用户信息集合 |

### 4. 创建数据库索引

#### 4.1 goods 集合索引

| 字段 | 排序 | 作用 |
|-----|-----|-----|
| sales | 降序 | 按销量排序查询商品 |
| isOnSale | 升序 | 过滤上架商品 |
| goodsId | 升序 | 快速查询指定商品 |

#### 4.2 orders 集合索引

| 字段 | 排序 | 作用 |
|-----|-----|-----|
| _openid | 升序 | 过滤用户订单 |
| status | 升序 | 按状态筛选订单 |
| createTime | 降序 | 按创建时间排序订单 |
| orderId | 升序 | 快速查询指定订单 |

#### 4.3 userInfo 集合索引

| 字段 | 排序 | 作用 |
|-----|-----|-----|
| _openid | 升序 | 快速查询指定用户 |

### 5. 配置云开发环境变量

在云开发控制台中，配置以下环境变量：

| 变量名 | 说明 |
|-------|-----|
| WX_APPID | 微信小程序AppID |
| WX_MCHID | 微信支付商户号 |
| WX_KEY | 微信支付API密钥 |
| WX_NOTIFY_URL | 微信支付回调URL |

### 6. 配置云函数权限

在云开发控制台中，配置云函数权限：

1. 进入「云函数」->「函数管理」
2. 选择每个云函数，点击「配置」
3. 在「权限配置」中，选择「仅创建者可调用」
4. 对于 `payCallback` 函数，需要设置为「允许所有用户访问」

## 三、使用说明

### 1. 调用云函数

在小程序前端代码中，使用 `wx.cloud.callFunction` 调用云函数：

```javascript
// 调用商品列表接口
wx.cloud.callFunction({
  name: 'goodsManager',
  data: {
    action: 'getGoodsList',
    page: 1,
    size: 10
  },
  success: res => {
    console.log('商品列表:', res.result.list);
  },
  fail: err => {
    console.error('调用失败:', err);
  }
});
```

### 2. 接口参数说明

#### 2.1 goodsManager 接口

- **addGoods**
  - 输入：`{ goodsName, price, specs: [{size, stock}], mainImg, detailImgs }`
  - 输出：`{ success: true, goodsId }`

- **getGoodsList**
  - 输入：`{ page: 1, size: 10, sort: 'sales' }`
  - 输出：`{ list: [...], total }`

#### 2.2 orderManager 接口

- **createOrder**
  - 输入：`{ goodsList: [{goodsId, size, count}], address }`
  - 输出：`{ success: true, orderId }`

- **getUserOrders**
  - 输入：`{ status: 'all' }`
  - 输出：`{ list: [...] }`

#### 2.3 userManager 接口

- **saveAddress**
  - 输入：`{ name, phone, region: [...], detail, isDefault }`
  - 输出：`{ success: true, addrId }`

- **getAddressList**
  - 输入：`{}`
  - 输出：`{ list: [...] }`

#### 2.4 pay 接口

- **prepay**
  - 输入：`{ orderId }`
  - 输出：`{ success: true, payment: {...} }`

- **payCallback**
  - 输入：`{ outTradeNo, transactionId }`
  - 输出：`{ errcode: 0 }`

#### 2.5 common 接口

- **getOpenId**
  - 输入：`{}`
  - 输出：`{ success: true, openid }`

- **generateId**
  - 输入：`{ prefix: 'id' }`
  - 输出：`{ success: true, id }`

- **validateParams**
  - 输入：`{ params: {...}, rules: {...} }`
  - 输出：`{ success: true, message: '验证通过' }`

## 四、安全注意事项

1. 所有云函数都使用了 `_openid` 进行权限控制，确保用户只能访问自己的数据
2. 敏感数据（如支付信息）使用了微信支付API进行安全处理
3. 接口参数都进行了严格验证，防止非法请求
4. 支付回调接口使用了微信支付提供的签名验证机制

## 五、测试建议

1. 使用微信开发者工具的「云函数本地调试」功能测试云函数
2. 在云开发控制台中，使用「数据库」->「数据管理」添加测试数据
3. 使用「云函数」->「函数日志」查看云函数执行日志
4. 使用「监控中心」查看云函数调用次数、耗时等指标

## 六、常见问题

1. **云函数调用失败**
   - 检查云函数是否已正确上传
   - 检查云开发环境ID是否配置正确
   - 检查云函数权限是否正确设置

2. **数据库查询失败**
   - 检查集合是否已创建
   - 检查索引是否已创建
   - 检查查询条件是否正确

3. **支付接口调用失败**
   - 检查微信支付商户号、API密钥是否正确配置
   - 检查支付回调URL是否正确设置
   - 检查订单状态是否正确

## 七、版本更新

### v1.0.0
- 初始版本
- 包含商品管理、订单管理、用户管理、支付接口和通用工具接口
- 支持微信支付功能
- 实现了完整的权限控制和参数验证

## 八、联系方式

如有问题，请联系：
- 微信：your-wechat
- 邮箱：your-email@example.com

## 九、许可证

MIT License
