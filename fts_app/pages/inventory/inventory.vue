<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="我的库存"
			@clickLeft="back"
		/>
		<view class="order-tab-nav">
			<scroll-view
				class="order-tab-scroll"
				scroll-x
				:show-scrollbar="false"
			>
				<view class="order-tab-po">
					<view
						v-for="tab in tabs"
						:key="tab.id"
						class="order-tab"
						:class="{ active: activeTab === tab.id }"
						@click="switchTab(tab.id)"
					>
						{{ tab.name }}
					</view>
				</view>
			</scroll-view>
		</view>
		<view v-if="activeTab === '1'" class="product-management">
			<view class="product-grid" v-if="productList.length > 0">
				<view
					class="product-card"
					v-for="product in productList"
					:key="product.id"
				>
					<SellerFruitCard
						:id="product.id"
						:name="product.name"
						:price="product.price"
						:stock="product.stock"
						:image="product.mainImage"
						:rating="product.rating || 5"
						:tag="getProductTag(product)"
						@edit="handleEditProduct"
						@delete="handleDeleteProduct"
					/>
				</view>
			</view>
			<view v-else class="empty-state">
				<text class="empty-text">暂无商品，快去添加商品吧！</text>
			</view>
		</view>
		<view v-else class="order-list">
			<view
				class="order-item"
				v-for="order in filteredOrders"
				:key="order.orderNo"
			>
				<view class="line-one">
					<text class="created-at">{{ order.createdAt }}</text>
					<text class="order-no">{{ order.orderNo }}</text>
				</view>
				<view class="line-two">
					<view>
						<uni-icons
							type="person"
							size="20"
							color="orange"
						></uni-icons>
						<text class="seller-name"
							>收货人： {{ order.receiverName }}</text
						>
					</view>
					<text :class="getStatusClass(order.orderStatus)"
						>{{ order.orderStatusText }}
					</text>
				</view>
				<view
					v-for="item in order.items"
					:key="item.id"
					class="products"
				>
					<OrderItem
						:createdAt="order.createdAt"
						:orderNo="order.orderNo"
						:sellerName="order.sellerName"
						:orderStatusText="order.orderStatusText"
						:productId="item.productId"
						:productImage="item.productImage"
						:productName="item.productName"
						:price="item.price"
						:quantity="item.quantity"
						:payAmount="order.payAmount"
						:orderStatus="order.orderStatus"
					/>
				</view>
				<view class="bottom-info">
					<view>
						<text>实付款：</text>
						<text class="pay-amount">￥{{ order.payAmount }}</text>
					</view>
					<view class="btns">
						<!-- 待收货状态 -->
						<view
							v-if="order.orderStatus === 2"
							class="btn-deliver btn"
							@click="openPopup(order)"
						>
							发货
						</view>
					</view>
				</view>
			</view>
		</view>
		<Loading :show="isLoading" />
		<uni-popup ref="popupRef" type="center">
			<view class="popup-content">
				<text>快递单号：{{ deliveryForm.trackingNumber }}</text>
				<view class="actions">
					<view @click="closePopup" class="cancel-deliver confirm-btn"
						>取消</view
					>
					<view
						@click="handleDeliverySubmit"
						class="confirm-deliver confirm-btn"
						>确定发货</view
					>
				</view>
			</view>
		</uni-popup>
		<uni-popup ref="message" type="message">
			<uni-popup-message
				:type="msgType"
				:message="messageText"
				:duration="2000"
			></uni-popup-message>
		</uni-popup>
	</view>
	<!-- 编辑商品模态框 -->
	<EditProductModal
		:visible="showEditProductModal"
		:product="editingProduct"
		@update:visible="showEditProductModal = $event"
		@save="handleUpdateProduct"
	/>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useOrderStore } from '@/stores/orderStore'
import { useAuthStore } from '@/stores/authStore'
import { fruitApi } from '../../apis/fruit'

const orderStore = useOrderStore()
const authStore = useAuthStore()
const defaultImage =
	'https://fruit-trading-system.oss-cn-beijing.aliyuncs.com/29f5fe22-a883-465d-9140-6323d791b8a4.png'

// state
const popupRef = ref<any>(null)
const message = ref<any>(null)
const activeTab = ref('1')
const isLoading = ref(false)
const selectedOrder = ref({})
const msgType = ref('success')
const messageText = ref('')
const productList = ref<any>([])
const showEditProductModal = ref(false)
const editingProduct = ref({})
const deliveryForm = ref({
	company: '',
	trackingNumber: ''
})
// 常见物流公司列表
const deliveryCompanies = [
	{ value: '顺丰速运', label: '顺丰速运' },
	{ value: '圆通速递', label: '圆通速递' },
	{ value: '申通快递', label: '申通快递' },
	{ value: '中通快递', label: '中通快递' },
	{ value: '韵达快递', label: '韵达快递' },
	{ value: '邮政EMS', label: '邮政EMS' },
	{ value: '京东物流', label: '京东物流' },
	{ value: '德邦快递', label: '德邦快递' }
]
// 标签页数据
const tabs = ref([
	{ id: '1', name: '待售出' },
	{ id: '2', name: '待付款' },
	{ id: '3', name: '待发货' },
	{ id: '4', name: '待收货' },
	{ id: '5', name: '待评价' },
	{ id: '6', name: '已完成' },
	{ id: '7', name: '已取消' },
	{ id: '8', name: '售后中' }
])
// computed
const filteredOrders = computed(() => {
	let filtered = orderStore.orderList

	// 根据标签过滤
	if (activeTab.value !== '1') {
		const tabToStatusMap: Record<string, number> = {
			'2': 1, // 待付款
			'3': 2, // 待发货
			'4': 3, // 待收货
			'5': 4, // 待评价
			'6': 5, // 已完成
			'7': 6, // 已取消
			'8': 7 // 售后中
		}

		const status = tabToStatusMap[activeTab.value]
		filtered = filtered.filter((order) => order.orderStatus === status)
	}

	return filtered
})
// method
const switchTab = async (tabId: string) => {
	activeTab.value = tabId
	if (tabId === '1') {
		await loadProducts()
	} else {
		await loadOrders()
	}
}

// 打开弹窗
const openPopup = (order: any) => {
	selectedOrder.value = order

	// 自动生成快递单号：SF + 10位随机数字
	const generateTrackingNumber = () => {
		const randomDigits = Math.floor(Math.random() * 10000000000)
			.toString()
			.padStart(10, '0')
		return `SF${randomDigits}`
	}

	deliveryForm.value = {
		company: '顺丰速运', // 默认选择顺丰速运
		trackingNumber: generateTrackingNumber() // 自动生成快递单号
	}
	popupRef.value?.open()
}

// 关闭弹窗
const closePopup = () => {
	popupRef.value?.close()
}
const handleDeliverySubmit = async () => {
	try {
		// 调用发货接口
		const result = await orderStore.deliverOrder(
			selectedOrder.value.orderNo,
			authStore.userInfo!.id,
			deliveryForm.value.company,
			deliveryForm.value.trackingNumber
		)

		// 根据返回的result对象判断成功与否
		if (result.success) {
			// 重新加载订单列表
			await loadOrders()
			messageText.value = '发货成功！'
			closePopup()
			message.value?.open()
		} else {
			uni.showToast({
				title: '发货失败！',
				icon: 'none'
			})
		}
	} catch (error) {
		closePopup()
		uni.showToast({
			title: '发货失败！',
			icon: 'none'
		})
	}
}
const getStatusClass = (status: number) => {
	const statusClassMap: Record<number, string> = {
		1: 'pending-payment',
		2: 'pending-shipment',
		3: 'pending-receipt',
		4: 'pending-review',
		5: 'completed',
		6: 'cancelled',
		7: 'after-sale'
	}
	return statusClassMap[status] || ''
}
// 获取商品标签
const getProductTag = (product: any) => {
	if (product.isHot) return '热销'
	if (product.isNew) return '新品'
	if (product.isDiscount) return '特价'
	if (product.rating && product.rating >= 4.5) return '爆款'
	return ''
}

// 编辑商品
const handleEditProduct = async (product: any) => {
	try {
		// 获取完整商品信息
		const response = await fruitApi.getFruitDetail(product.id)
		if (response.code === 1 && response.data) {
			editingProduct.value = response.data
			showEditProductModal.value = true
		} else {
			uni.showToast({ title: '获取商品信息失败', icon: 'none' })
		}
	} catch (error) {
		console.error(error)
		uni.showToast({ title: '获取商品信息失败', icon: 'none' })
	}
}

// 更新商品
const handleUpdateProduct = async (updated: any) => {
	try {
		const response = await fruitApi.updateFruit(updated)
		if (response.code === 1) {
			uni.showToast({ title: '更新成功', icon: 'success' })
			await loadProducts() // 刷新商品列表
		} else {
			uni.showToast({ title: response.msg || '更新失败', icon: 'none' })
		}
	} catch (error) {
		console.error(error)
		uni.showToast({ title: '更新失败', icon: 'none' })
	}
}

// 删除商品
const handleDeleteProduct = async (productId: number) => {
	try {
		const response = await fruitApi.deleteFruit(productId)
		if (response.code === 1) {
			uni.showToast({ title: '删除成功', icon: 'success' })
			await loadProducts()
		} else {
			uni.showToast({ title: response.msg || '删除失败', icon: 'none' })
		}
	} catch (error) {
		console.error(error)
		uni.showToast({ title: '删除失败', icon: 'none' })
	}
}
// 加载商品列表
const loadProducts = async () => {
	isLoading.value = true
	try {
		const sellerId = authStore.userInfo?.id
		if (!sellerId) {
			return
		}
		const response = await fruitApi.getFruitsBySellerId(sellerId)
		if (response.code === 1 && response.data) {
			productList.value = Array.isArray(response.data)
				? response.data
				: []

			// 为每个商品添加默认的rating（如果后端没有返回rating字段）
			productList.value.forEach((product) => {
				if (product.rating === undefined) {
					product.rating = 5 // 默认5星
				}
				// 确保有mainImage字段
				if (!product.mainImage) {
					product.mainImage = defaultImage
				}
			})
		} else {
			uni.showToast({
				title: '加载商品列表失败!',
				icon: 'none'
			})
		}
	} catch (err) {
		uni.showToast({
			title: '加载商品列表失败!',
			icon: 'none'
		})
	} finally {
		isLoading.value = false
	}
}
// 加载订单列表（根据customerId获取买家名称）
const loadOrders = async () => {
	isLoading.value = true
	try {
		let status
		if (activeTab.value !== '1') {
			const tabToStatusMap: Record<string, number> = {
				'2': 1, // 待付款
				'3': 2, // 待发货
				'4': 3, // 待收货
				'5': 4, // 待评价
				'6': 5, // 已完成
				'7': 6, // 已取消
				'8': 7 // 售后中
			}
			status = tabToStatusMap[activeTab.value]
		}

		// 注意：库存页面是卖家视角，所以使用 sellerId
		const sellerId = authStore.userInfo?.id

		if (!sellerId) {
			isLoading.value = false
			return
		}

		// 调用订单列表API（卖家视角）
		const success = await orderStore.fetchOrderList(1, status)
		if (!success) {
			uni.showToast({
				title: '加载失败！',
				icon: 'none'
			})
		}
	} catch (err) {
		uni.showToast({
			title: '加载订单列表失败',
			icon: 'none'
		})
	} finally {
		isLoading.value = false
	}
}
const back = () => {
	uni.navigateBack()
}
onLoad((options: any) => {
	if (options.id) {
		switchTab(options.id)
	} else {
		loadProducts()
	}
})
</script>

<style lang="scss">
$nav-height: 44px;
.order-tab-nav {
	position: fixed;
	top: calc(#{$nav-height} + var(--status-bar-height));
	width: 100%;
	background: #fff;
	z-index: 100;
	border-bottom: 1rpx solid #eee;
	.order-tab-scroll {
		width: 100%;
		white-space: nowrap; /* 关键：禁止换行 */
		.order-tab-po {
			display: inline-flex; /* 关键：inline-flex 配合 white-space */
			align-items: center;
			padding: 0 20rpx;
			.order-tab {
				flex-shrink: 0; /* 关键：禁止压缩，保证每个 tab 宽度 */
				padding: 24rpx 30rpx;
				font-size: 28rpx;
				color: #666;
				position: relative;
				white-space: nowrap;
				&.active {
					color: #ff6b6b;
					font-weight: bold;
					&.order-tab.active::after {
						content: '';
						position: absolute;
						bottom: 0;
						left: 50%;
						transform: translateX(-50%);
						width: 40rpx;
						height: 4rpx;
						background: #ff6b6b;
						border-radius: 2rpx;
					}
				}
			}

			/* 隐藏滚动条（H5 + App） */
			.order-tab-scroll ::-webkit-scrollbar {
				display: none;
				width: 0 !important;
				height: 0 !important;
				-webkit-appearance: none;
				background: transparent;
			}
		}
	}
}
.order-list {
	padding-top: 100rpx;
}
.order-item {
	margin-bottom: 20rpx;
	background-color: #fff;
	padding: 20rpx;
	.line-one {
		display: flex;
		justify-content: space-between;
		.created-at {
			font-size: small;
			color: #666;
		}
		.order-no {
			color: #409eff;
			font-weight: bold;
		}
	}
	.line-two {
		display: flex;
		justify-content: space-between;
		.seller-name {
			font-weight: bold;
		}
		.pending-payment {
			color: #e6a23c;
			background: #fdf6ec;
			border: 1px solid #fde2d0;
		}
		.pending-shipment {
			color: #409eff;
			background: #ecf5ff;
			border: 1px solid #d9ecff;
		}
		.pending-receipt {
			color: #e6a23c;
			background: #fdf6ec;
			border: 1px solid #fde2d0;
		}
		.pending-review {
			color: #67c23a;
			background: #f0f9eb;
			border: 1px solid #e1f3d8;
		}
		.completed {
			color: #67c23a;
			background: #f0f9eb;
			border: 1px solid #e1f3d8;
		}
		.cancelled {
			color: #909399;
			background: #f4f4f5;
			border: 1px solid #e9e9eb;
		}
	}
	.bottom-info {
		padding: 0 20rpx;
		display: flex;
		justify-content: space-between;
		height: 60rpx;
		.pay-amount {
			font-weight: bold;
		}
		.btns {
			display: flex;
			gap: 20rpx;
			justify-content: end;
			.btn {
				width: 150rpx;
				border-radius: 15rpx;
				height: 60rpx;
				line-height: 60rpx;
				text-align: center;
				font-size: 25rpx;
			}
			.btn-deliver {
				background: rgba(39, 186, 155, 0.2);
				color: #27ba9b;
			}
		}
	}
}
.popup-content {
	background: #fff;
	padding: 40rpx;
	border-radius: 16rpx;
	width: 500rpx;
	text-align: center;
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 20rpx;
		.confirm-btn {
			line-height: 60rpx;
			height: 60rpx;
			border-radius: 15rpx;
			// width: 150rpx;
			padding: 0 10rpx;
			text-align: center;
			font-size: 25rpx;
		}
		.cancel-deliver {
		}
		.confirm-deliver {
			background: rgba(39, 186, 155, 0.2);
			color: #27ba9b;
		}
	}
}
.product-management {
	padding-top: 100rpx;
}
.product-grid {
	display: flex;
	flex-wrap: wrap;
	padding: 20rpx;
}

.product-card {
	width: 50%;
	box-sizing: border-box;
	padding: 10rpx;
}
</style>
