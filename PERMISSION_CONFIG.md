# 云函数权限配置文档

## 环境变量
```json
{
  "ENVIRONMENT": "production",
  "DEBUG": "false",
  "WX_PAY_ENABLED": "false",
  "WX_PAY_MCH_ID": "",
  "WX_PAY_API_KEY": "",
  "ALIPAY_ENABLED": "false",
  "ALIPAY_APP_ID": "",
  "ALIPAY_PRIVATE_KEY": "",
  "DATABASE_TIMEOUT": "5000",
  "FUNCTION_TIMEOUT": "20",
  "MAX_REQUEST_SIZE": "1024",
  "CORS_ORIGIN": "*",
  "LOG_LEVEL": "info"
}
```

## 云函数权限


### testGoodsQuery
```json
{
  "database": [
    "read"
  ],
  "storage": [
    "read"
  ],
  "functions": []
}
```


### goodsManager
```json
{
  "database": [
    "read",
    "write",
    "create",
    "update",
    "delete"
  ],
  "storage": [
    "read",
    "write"
  ],
  "functions": [
    "createOrder",
    "updateOrderStatus"
  ]
}
```


### createOrder
```json
{
  "database": [
    "read",
    "write",
    "create"
  ],
  "storage": [
    "write"
  ],
  "functions": [
    "pay",
    "paymentCallback"
  ]
}
```


### pay
```json
{
  "database": [
    "read",
    "write",
    "update"
  ],
  "storage": [
    "read"
  ],
  "functions": [
    "paymentCallback",
    "createOrder"
  ]
}
```


### paymentCallback
```json
{
  "database": [
    "read",
    "write",
    "update"
  ],
  "storage": [
    "read"
  ],
  "functions": [
    "updateOrderStatus"
  ]
}
```


## 数据库集合权限


### products
```json
{
  "read": [
    "testGoodsQuery",
    "goodsManager",
    "createOrder",
    "pay"
  ],
  "write": [
    "goodsManager"
  ],
  "create": [
    "goodsManager"
  ],
  "update": [
    "goodsManager"
  ],
  "delete": [
    "goodsManager"
  ]
}
```


### orders
```json
{
  "read": [
    "createOrder",
    "pay",
    "paymentCallback",
    "goodsManager"
  ],
  "write": [
    "createOrder",
    "paymentCallback"
  ],
  "create": [
    "createOrder"
  ],
  "update": [
    "paymentCallback",
    "goodsManager"
  ],
  "delete": [
    "goodsManager"
  ]
}
```


### users
```json
{
  "read": [
    "createOrder",
    "pay",
    "paymentCallback"
  ],
  "write": [
    "createOrder",
    "pay",
    "paymentCallback"
  ],
  "update": [
    "createOrder",
    "pay",
    "paymentCallback"
  ]
}
```


### payments
```json
{
  "read": [
    "pay",
    "paymentCallback",
    "createOrder"
  ],
  "write": [
    "pay",
    "paymentCallback"
  ],
  "create": [
    "pay"
  ],
  "update": [
    "paymentCallback"
  ]
}
```

