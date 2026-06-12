<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="我的订单"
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
		<view class="order-list">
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
							type="shop"
							size="20"
							color="orange"
						></uni-icons>
						<text class="seller-name"> {{ order.sellerName }}</text>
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
						@click="goDetail(item.productId)"
					/>
				</view>
				<view class="bottom-info">
					<view>
						<text>实付款：</text>
						<text class="pay-amount">￥{{ order.payAmount }}</text>
					</view>
					<view class="btns">
						<!-- 待付款状态 -->
						<view
							v-if="order.orderStatus === 1"
							class="btn-cancel btn"
							@click="cancelOrder(order)"
						>
							取消订单
						</view>
						<view
							v-if="order.orderStatus === 1"
							class="btn-pay btn"
							@click="payOrder(order)"
						>
							立即支付
						</view>
						<!-- 待收货状态 -->
						<view
							v-if="order.orderStatus === 3"
							class="btn-confirm btn"
							@click="confirmReceipt(order)"
						>
							确认收货
						</view>

						<!-- 待评价状态 -->
						<view
							v-if="order.orderStatus === 4"
							class="btn-review btn"
							@click="reviewOrder(order)"
						>
							评价
						</view>

						<!-- 可申请售后 -->
						<view
							v-if="
								canApplyAfterSale(order.orderStatus) &&
								!hasAfterSaleInOrder(order)
							"
							class="btn-after-sale btn"
							@click="openOrderAfterSaleModal(order)"
						>
							申请售后
						</view>

						<!-- 售后中状态 -->
						<view
							v-if="hasAfterSaleInOrder(order)"
							class="btn-view-after-sale btn"
							@click="openOrderAfterSaleModal(order)"
						>
							查看售后
						</view>
					</view>
				</view>
			</view>
		</view>
		<Loading :show="loading" />
	</view>
	<CommentModal
		:show="showCommentModal"
		:order="selectedOrder"
		@close="closeCommentModal"
		@refresh="loadOrders"
	/>
	<!-- 售后选择商品模态框 -->
	<OrderAfterSaleModal
		:show="showOrderAfterSaleModal"
		:order="selectedOrder"
		@close="closeOrderAfterSaleModal"
		@select-item="handleSelectAfterSaleItem"
	/>
	<!-- 售后申请表单模态框 -->
	<AfterSaleModal
		:show="showAfterSaleModal"
		:orderItem="selectedOrderItem"
		:order="selectedOrder"
		@close="closeAfterSaleModal"
		@success="handleAfterSaleSuccess"
	/>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useOrderStore } from '@/stores/orderStore'
import { useAuthStore } from '@/stores/authStore'
import { useAfterSaleStore } from '@/stores/afterSaleStore'

const afterSaleStore = useAfterSaleStore()
const orderStore = useOrderStore()
const authStore = useAuthStore()

// state
const activeTab = ref('1')
const loading = ref(false)
const showCommentModal = ref(false)
const selectedOrder = ref(null)
const showOrderAfterSaleModal = ref(false)
const showAfterSaleModal = ref(false)
const selectedOrderItem = ref<any>(null)
// 标签页数据
const tabs = ref([
	{ id: '1', name: '全部' },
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
		// 建立标签ID到状态码的映射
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
		if (activeTab.value === '8') {
			// 售后中标签：过滤出有售后状态的商品
			// filtered = filtered.filter(order =>
			//   order.items.some(item => item.afterSaleStatus && [1, 2, 3, 4, 5].includes(item.afterSaleStatus))
			// )
		} else {
			filtered = filtered.filter((order) => order.orderStatus === status)
		}
	}

	return filtered
})
// method
const switchTab = async (tabId: string) => {
	activeTab.value = tabId
	await loadOrders()
}
const cancelOrder = async (order: any) => {}
const payOrder = async (order: any) => {}
const confirmReceipt = async (order: any) => {
	try {
		const result = await orderStore.confirmReceipt(order.orderNo)
		if (result.success) {
			uni.showToast({
				title: '收货成功！',
				icon: 'success'
			})
			await loadOrders()
		} else {
			uni.showToast({
				title: '收货失败！',
				icon: 'none'
			})
		}
	} catch (error) {
		uni.showToast({
			title: '收货失败！',
			icon: 'none'
		})
	}
}
// 判断订单状态是否可以申请售后
const canApplyAfterSale = (orderStatus: number) => {
	// 待评价（4）和已完成（5）的订单可以申请售后
	return orderStatus === 4 || orderStatus === 5
}
// 检查订单是否有售后中的商品
const hasAfterSaleInOrder = (order: any) => {
	return order.items.some(
		(item: any) =>
			item.afterSaleStatus && [1, 2, 3].includes(item.afterSaleStatus)
	)
}
// 打开订单售后选择模态框
const openOrderAfterSaleModal = (order: any) => {
	selectedOrder.value = order
	showOrderAfterSaleModal.value = true
}

// 关闭订单售后选择模态框
const closeOrderAfterSaleModal = () => {
	showOrderAfterSaleModal.value = false
	selectedOrder.value = null
}

// 处理选择售后商品
const handleSelectAfterSaleItem = (orderItem: any) => {
	selectedOrderItem.value = orderItem
	showOrderAfterSaleModal.value = false
	showAfterSaleModal.value = true
}

// 关闭售后申请表单
const closeAfterSaleModal = () => {
	showAfterSaleModal.value = false
	selectedOrderItem.value = null
}
const handleAfterSaleSuccess = (afterSaleNo: string) => {
	closeAfterSaleModal()
	uni.showToast({ title: '提交成功', icon: 'success' })
	loadOrders() // 刷新订单列表
}
const reviewOrder = (order: any) => {
	// 只允许待评价状态（4）的订单进行评价
	if (order.orderStatus !== 4) return

	// 检查是否有未评价的商品
	const hasPending = order.items.some((item: any) => item.reviewStatus === 0)
	if (!hasPending) {
		uni.showToast({ title: '该订单已全部评价过', icon: 'none' })
		return
	}

	selectedOrder.value = order
	showCommentModal.value = true
}
const closeCommentModal = () => {
	showCommentModal.value = false
	selectedOrder.value = null
}
const getStatusClass = (status: number) => {
	const statusClassMap: Record<number, string> = {
		1: 'pending-payment', // 待付款
		2: 'pending-shipment', // 待发货
		3: 'pending-receipt', // 待收货
		4: 'pending-review', // 待评价
		5: 'completed', // 已完成
		6: 'cancelled' // 已取消
	}
	return statusClassMap[status] || ''
}
const loadOrders = async () => {
	loading.value = true
	try {
		let status
		if (activeTab.value !== '1' && activeTab.value !== '8') {
			const tabToStatusMap: Record<string, number> = {
				'2': 1, // 待付款
				'3': 2, // 待发货
				'4': 3, // 待收货
				'5': 4, // 待评价
				'6': 5, // 已完成
				'7': 6 // 已取消
			}
			status = tabToStatusMap[activeTab.value]
		}
		const success = await orderStore.fetchOrderList(0, status)
		if (!success) {
			uni.showToast({
				title: '加载失败！',
				icon: 'none'
			})
		}
	} catch (err) {
		uni.showToast({
			title: '加载失败！',
			icon: 'none'
		})
	} finally {
		loading.value = false
	}
}

const goDetail = (productId: number) => {
	uni.navigateTo({
		url: `/pages/detail/detail?id=${productId}`
	})
}
onLoad((options: any) => {
	if (options.id) {
		switchTab(options.id)
	} else loadOrders()
})
const back = () => {
	uni.navigateBack()
}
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
	.products {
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
			.btn-cancel {
				background: linear-gradient(135deg, #f56c6c 0%, #f78989 100%);
				color: white;
			}
			.btn-pay {
				background: linear-gradient(135deg, #e6a23c 0%, #eeb45f 100%);
				color: white;
			}
			.btn-confirm {
				background: linear-gradient(135deg, #409eff 0%, #66b1ff 100%);
				color: white;
			}
			.btn-review,
			.btn-after-sale,
			.btn-view-after-sale {
				background: rgba(39, 186, 155, 0.2);
				color: #27ba9b;
			}
		}
	}
}
</style>
