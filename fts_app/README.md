## 项目开发/调试教程
本项目以Android应用开发为主。   
若需开发/调试Apple端/web端/小程序端请参考uniapp教程。     
小程序端调试/预览（以微信小程序为例）请使用微信开发者工具。     
### 1.项目架构
```
fts_app
│  .gitignore           # git忽略文件配置
│  .prettierrc.json     # 代码格式化配置
│  App.vue              # 项目入口文件
│  index.html           # 项目入口文件
│  main.js              # 项目入口文件
│  manifest.json        # Chrome扩展和Web应用配置文件
│  pages.json           # 页面配置文件
│  README.md            # 项目说明文件
│  tsconfig.json        # typescript配置文件
│  uni.promisify.adaptor.js # 小程序配置文件
│  uni.scss             # 全局scss文件
│  
├─.hbuilderx            # hbuilder项目配置
│      
├─apis                  # 接口请求文件
│      
├─components            # 公共组件
│                       
├─pages                 # 页面文件
│          
├─static                # 静态资源             
│  │  
│  ├─fonts              # 字体文件
│  │   
│  │          
│  └─imgs               # 图片文件
│          
├─stores                # pinia状态管理
│      
├─types                 # 类型定义文件
│      
├─uni_modules           # uni-app插件
│            
├─unpackage             # 打包输出目录
│                              
└─utils                 # 工具类文件
        

```
### 2.环境准备

#### 2.1 HBuilderX

HBuilderX是基于Web技术开发的集成开发环境，集成了代码编辑器、编译器、调试器、资源管理器、插件市场、云编译等一系列开发工具，可用于快速开发小程序、H5、App等应用。

下载地址：https://www.dcloud.io/hbuilderx.html

#### 2.2 安卓模拟器/真机

运行app

#### 2.3 Node.js

Node.js是JavaScript运行环境，用于运行JavaScript代码。

下载地址：https://nodejs.org/zh-cn/download/

版本 >= 12.0.0（过旧可能导致功能失败）

### 3.启动项目

#### 3.1 web端

使用web端是为了方便调试，可以直接在浏览器中查看输出、网络请求等信息。   
启动方式：HBuilderX -> 运行 -> 运行到内置浏览器 （初始会下载）

#### 3.2 Android端


**使用真机**  

启动开发者模式：设置 -> 版本号 -> 连续点击版本号7次      
启动USB调试：设置 -> 开发者选项 -> USB调试 -> 打开       
连接手机：USB线连接手机与电脑 -> 选择传输文件      
端口映射（每次连接USB后）：    
```cmd
adb reverse tcp:8081 tcp:8081
```
 （若不映射，需保证手机与电脑在同一局域网）        
启动方式：HBuilderX -> 运行 -> 运行到手机或模拟器 -> 运行到Android App基座 

**使用模拟器**

下载模拟器，可参考相关教程      
启动方式：HBuilderX -> 运行 -> 运行到手机或模拟器 -> 运行到Android App基座 

#### 3.3 Apple端/微信小程序端

与上述步骤类似，但需要安装对应端的开发环境。
