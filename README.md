# 智能水果交易系统 项目总说明

##  1.项目简介

**智能水果交易系统**是一个基于 **Vue 3 + SpringBoot** 的前后端分离技术学习项目，旨在通过模拟智能水果交易业务场景，帮助开发者实践和掌握现代Web开发的核心技术栈。

>  **仅供技术研究与学习交流**

---

##  2.开发目的

本项目是一个**技术学习项目**，侧重于以下目标：
- 实践前后端分离架构设计
- 掌握Vue 3与Spring Boot全栈开发流程
- 理解模块化开发与系统集成
- 模拟真实业务场景，提升项目实战能力

---

##  3.系统功能模块

| 模块名称 | 功能描述 | 所属类别 |
|----------|----------|----------|
| **水果智能识别** | 基于图像识别的学习算法，演示水果分类与质量检测 | AI学习模块 |
| **价格趋势分析** | 模拟水果市场价格数据，展示数据可视化技术 | 数据分析模块 |
| **模拟交易系统** | 完整的购物车与订单流程，用于前后端交互实践 | 业务逻辑模块 |
| **用户管理系统** | 用户注册、登录、权限控制等完整用户体系 | 安全认证模块 |
| **后台数据管理** | 使用统计接口模拟管理，展示前后端分离架构 | 数据管理模块 |
| **移动端适配** | 响应式设计，支持PC、平板、手机等多端访问 | 响应式模块 |

---

##  4.技术栈

### 前端
- **Vue 3** – 渐进式JavaScript框架
- **Vue Router / Pinia** – 路由与状态管理
- **Axios** – HTTP请求库
- **Element Plus / Vant** – UI组件库
- **ECharts / AntV** – 数据可视化

### 后端
- **SpringBoot 3.x** – 后端框架
- **Spring Security** – 安全认证与权限控制
- **MyBatis / JPA** – 数据持久层
- **MySQL** – 数据库
- **Redis** – 缓存与Session管理
- **YOLO** – 图像识别集成

### 开发与部署
- **Maven** – 项目构建
- **Docker** – 容器化部署
- **Nginx** – 反向代理与静态资源服务

---

##  5.后端结构

```
fruit_trade_system_backend/
├── .idea/                    # IntelliJ IDEA 项目配置
├── .mvn/                     # Maven 包装器
├── redis/                    # Redis 相关配置或数据
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/
│   │   │       └── js/
│   │   │           └── fruit_trade_system/
│   │   │               ├── annotation/         # 自定义注解
│   │   │               ├── aspect/             # AOP切面
│   │   │               ├── common/             # 通用类/常量
│   │   │               ├── config/             # 配置类
│   │   │               ├── controller/         # 控制器层
│   │   │               ├── dto/                # 数据传输对象
│   │   │               ├── exception/          # 异常处理
│   │   │               ├── interceptor/        # 拦截器
│   │   │               ├── mapper/             # 数据访问层
│   │   │               ├── pojo/               # 实体类/POJO
│   │   │               ├── runner/             # 启动后执行
│   │   │               ├── scheduler/          # 定时任务
│   │   │               ├── service/            # 业务逻辑层
│   │   │               │   ├── impl/           # 接口实现
│   │   │               ├── util/               # 工具类
│   │   │               ├── vo/                 # 视图对象
│   │   │               └── FruitTradeSystemApplication.java  # 主启动类
│   │   └── resources/
│   │       ├── application.properties          # 主配置文件
│   │       ├── com/js/fruit_trade_system/mapper/  # MyBatis映射文件
│   │       ├── sql/                            # SQL脚本
│   │       ├── ai-test.http                    # HTTP接口测试
│   │       ├── logback-spring.xml              # 日志配置
│   │       └── process_fruit_images_*.ps1      # 图片处理脚本
│   └── test/                                   # 测试代码
│       ├── java/com/js/fruit_trade_system/
│       └── resources/
├── target/                                     # 编译输出
├── pom.xml                                     # Maven配置
├── mvnw                                        # Maven包装器脚本
├── mvnw.cmd
├── README.md                                   # 项目说明
└── .gitignore                                  # Git忽略文件
```

---
## 6.前端结构
```
fruit_trade_system_frontend/
├── .idea/                    # IDE配置文件
├── public/                   # 公共静态资源，不会被Vue处理，直接复制到构建目录
├── scripts/                  # 部署脚本
├── src/                      # 源代码目录
│   ├── apis/                 # 接口请求封装
│   ├── assets/               # 静态资源
│   ├── components/           # 公共组件
│   ├── router/               # 路由配置
│   ├── stores/               # 状态管理
│   ├── types/                # TypeScript类型定义
│   ├── utils/                # 工具函数
│   └── views/                # 页面组件
│   ├── App.vue               # 根组件
│   └── main.ts               # 入口文件
├── .env.development          # 开发环境变量
├── .env.development.admin    # 开发环境后台变量
├── .env.production           # 生产环境变量
├── .env.production.admin     # 生产环境后台变量
├── .gitattributes
├── .gitignore
├── .prettierrc.json          # Prettier代码格式化配置
├── env.d.ts                  # 环境变量类型声明
├── index.html                # HTML入口模板
├── package.json              # 项目依赖和脚本
├── package-lock.json         # 依赖版本锁文件
├── README.md                 # 项目说明
├── tsconfig.app.json         # TypeScript应用配置
├── tsconfig.json             # TypeScript根配置
├── tsconfig.node.json        # TypeScript Node配置
├── vite.admin.config.ts      # Vite后台构建配置
└──  vite.config.ts           # Vite主配置
```
---

## 7.快速开始

### 环境准备
- Node.js 16+
- JDK 21+
- MySQL 8.0+
- Maven 3.6+

### 启动步骤
1. **克隆项目**
   ```bash
   git clone https://bdgit.educoder.net/hnu202326010430/fruit_trading_system.git
   cd fruit_trading_system
   ```

2. **后端启动**
   ```bash
   cd /src/fruit_trade_system_backend
   mvn clean install
   mvn spring-boot:run
   ```
   访问：`http://localhost:8081`

3. **前端启动**
   ```bash
   cd /src/fruit_trade_system_frontend
   npm install
   npm run dev
   ```
   访问：`http://localhost:3000`

4. **在线浏览**  
   访问：`https://www.fruitrade.cn`

---

## 联系我们

欢迎提交 Issue 或 Pull Request 并与我们进行交流和改进。  
官网参见：`https://www.fruitrade.cn`  
源码参见：`https://code.educoder.net/hnu202326010430/fruit_trading_system`

---
**智能水果交易系统 · 用代码构建智慧交易体验**