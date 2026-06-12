<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="我的售后"
			@clickLeft="back"
		/>

		<!-- 选项卡 -->
		<view class="tab-bar">
			<scroll-view scroll-x class="tab-scroll" :show-scrollbar="false">
				<view class="tab-list">
					<view
						class="tab-item"
						:class="{ active: activeTab === 'order' }"
						@click="switchTab('order')"
					>
						订单售后
					</view>
					<view
						class="tab-item"
						:class="{ active: activeTab === 'stock' }"
						@click="switchTab('stock')"
					>
						库存售后
					</view>
				</view>
			</scroll-view>
		</view>

		<!-- 加载状态 -->
		<view v-if="loading" class="loading-state">
			<text>加载中...</text>
		</view>

		<!-- 错误提示 -->
		<view v-if="error" class="error-state">
			<text class="error-text">{{ error }}</text>
			<text class="close-btn" @click="clearError">×</text>
		</view>

		<!-- 售后列表 -->
		<view class="list-scroll" v-else>
			<!-- 订单售后（买家视角） -->
			<block v-if="activeTab === 'order'">
				<view v-if="orderAfterSales.length > 0" class="after-sale-list">
					<view
						v-for="item in orderAfterSales"
						:key="item.id"
						class="after-sale-card"
					>
						<view class="card-header">
							<view class="header-left">
								<text class="order-no"
									>订单号: {{ item.orderNo }}</text
								>
								<text class="after-sale-no"
									>售后单号: {{ item.afterSaleNo }}</text
								>
							</view>
							<view class="header-right">
								<text
									class="type-tag"
									:class="getTypeClass(item.afterSaleType)"
									>{{ item.afterSaleTypeText }}</text
								>
								<text
									class="status-tag"
									:class="getStatusClass(item.status)"
									>{{ item.statusText }}</text
								>
							</view>
						</view>
						<view class="product-info">
							<image
								:src="item.productImage || defaultImage"
								class="product-img"
								mode="aspectFill"
								@error="onImageError"
							/>
							<view class="product-detail">
								<text class="product-name">{{
									item.productName
								}}</text>
								<text class="product-spec"
									>数量：{{ item.quantity }}</text
								>
								<text class="product-price"
									>¥{{ item.refundAmount }}</text
								>
							</view>
						</view>
						<view class="card-footer">
							<text class="apply-time"
								>申请时间：{{
									formatTime(item.createdAt)
								}}</text
							>
							<button
								v-if="item.status === 1 || item.status === 2"
								class="action-btn cancel-btn"
								@click="cancelAfterSale(item.afterSaleNo)"
							>
								撤销申请
							</button>
							<!-- <button v-else class="action-btn detail-btn">
								查看详情
							</button> -->
						</view>
					</view>
				</view>
				<view v-else class="empty-state">
					<text class="empty-title">暂无订单售后记录</text>
					<text class="empty-desc">您还没有提交过任何售后申请</text>
				</view>
			</block>

			<!-- 库存售后（卖家视角） -->
			<block v-if="activeTab === 'stock'">
				<view v-if="stockAfterSales.length > 0" class="after-sale-list">
					<view
						v-for="item in stockAfterSales"
						:key="item.id"
						class="after-sale-card"
					>
						<view class="card-header">
							<view class="header-left">
								<text class="after-sale-no"
									>售后单号: {{ item.afterSaleNo }}</text
								>
							</view>
							<view class="header-right">
								<text
									class="type-tag"
									:class="getTypeClass(item.afterSaleType)"
									>{{ item.afterSaleTypeText }}</text
								>
								<text
									class="status-tag"
									:class="getStatusClass(item.status)"
									>{{ item.statusText }}</text
								>
							</view>
						</view>
						<view class="product-info">
							<image
								:src="item.productImage || defaultImage"
								class="product-img"
								mode="aspectFill"
								@error="onImageError"
							/>
							<view class="product-detail">
								<text class="product-name">{{
									item.productName
								}}</text>
								<text class="product-spec"
									>数量：{{ item.quantity }}</text
								>
								<text class="product-price"
									>¥{{ item.refundAmount }}</text
								>
							</view>
						</view>
						<view class="card-footer">
							<text class="apply-time"
								>申请时间：{{
									formatTime(item.createdAt)
								}}</text
							>
							<view
								class="seller-actions"
								v-if="item.status === 1"
							>
								<button
									class="action-btn agree-btn"
									@click="handleAfterSale(item.id, true)"
								>
									同意处理
								</button>
								<button
									class="action-btn reject-btn"
									@click="handleAfterSale(item.id, false)"
								>
									拒绝处理
								</button>
							</view>
							<!-- <button
								v-else
								class="action-btn detail-btn"
								@click="viewDetails(item.afterSaleNo)"
							>
								查看详情
							</button> -->
						</view>
					</view>
				</view>
				<view v-else class="empty-state">
					<text class="empty-title">暂无库存售后记录</text>
					<text class="empty-desc">您还没有需要处理的售后申请</text>
				</view>
			</block>
		</view>

		<!-- 售后详情模态框 -->
		<uni-popup
			ref="detailPopup"
			type="bottom"
			:safe-area="false"
			background-color="#fff"
			border-radius="24rpx 24rpx 0 0"
		>
			<view class="detail-modal" v-if="currentDetail">
				<view class="modal-header">
					<text class="modal-title">售后详情</text>
					<text class="close-icon" @click="closeDetailPopup">×</text>
				</view>
				<scroll-view scroll-y class="modal-body">
					<!-- 基础信息 -->
					<view class="detail-section">
						<text class="section-title">基础信息</text>
						<view class="info-grid">
							<view class="info-row">
								<text class="label">售后单号：</text>
								<text class="value">{{
									currentDetail.afterSaleNo
								}}</text>
							</view>
							<view class="info-row">
								<text class="label">订单号：</text>
								<text class="value">{{
									currentDetail.orderNo
								}}</text>
							</view>
							<view class="info-row">
								<text class="label">售后类型：</text>
								<text class="value">{{
									currentDetail.afterSaleTypeText
								}}</text>
							</view>
							<view class="info-row">
								<text class="label">状态：</text>
								<text
									class="value status-badge"
									:class="
										getStatusClass(currentDetail.status)
									"
									>{{ currentDetail.statusText }}</text
								>
							</view>
							<view class="info-row">
								<text class="label">申请时间：</text>
								<text class="value">{{
									formatTime(currentDetail.createdAt)
								}}</text>
							</view>
							<view class="info-row">
								<text class="label">退款金额：</text>
								<text class="value price"
									>¥{{ currentDetail.refundAmount }}</text
								>
							</view>
						</view>
					</view>

					<!-- 商品信息 -->
					<view class="detail-section">
						<text class="section-title">商品信息</text>
						<view class="product-block">
							<image
								:src="
									currentDetail.productImage || defaultImage
								"
								class="detail-product-img"
								mode="aspectFill"
								@error="onDetailImageError"
							/>
							<view class="product-block-info">
								<text class="product-name">{{
									currentDetail.productName
								}}</text>
								<text class="product-spec"
									>数量：{{ currentDetail.quantity }}</text
								>
								<text class="product-price"
									>¥{{ currentDetail.refundAmount }}</text
								>
							</view>
						</view>
					</view>

					<!-- 申请详情 -->
					<view class="detail-section">
						<text class="section-title">申请详情</text>
						<view class="info-row">
							<text class="label">申请原因：</text>
							<text class="value">{{
								currentDetail.reason
							}}</text>
						</view>
						<view class="info-row">
							<text class="label">问题描述：</text>
							<text class="value">{{
								currentDetail.description
							}}</text>
						</view>
						<!-- 凭证图片 -->
						<view
							v-if="proofImages.length > 0"
							class="proof-images"
						>
							<text class="label">凭证图片：</text>
							<scroll-view scroll-x class="image-scroll">
								<image
									v-for="(img, idx) in proofImages"
									:key="idx"
									:src="img"
									class="proof-img"
									mode="aspectFill"
									@click="previewImage(idx)"
								/>
							</scroll-view>
						</view>
					</view>

					<!-- 商家备注 -->
					<view
						v-if="currentDetail.sellerRemark"
						class="detail-section"
					>
						<text class="section-title">商家备注</text>
						<text class="remark-text">{{
							currentDetail.sellerRemark
						}}</text>
					</view>

					<!-- 管理员备注 -->
					<view
						v-if="currentDetail.adminRemark"
						class="detail-section"
					>
						<text class="section-title">管理员备注</text>
						<text class="remark-text">{{
							currentDetail.adminRemark
						}}</text>
					</view>

					<!-- 审核信息 -->
					<view
						v-if="currentDetail.adminAuditTime"
						class="detail-section"
					>
						<text class="section-title">审核信息</text>
						<view class="info-row">
							<text class="label">审核时间：</text>
							<text class="value">{{
								formatTime(currentDetail.adminAuditTime)
							}}</text>
						</view>
						<view
							v-if="currentDetail.adminAuditResult"
							class="info-row"
						>
							<text class="label">审核结果：</text>
							<text class="value">{{
								currentDetail.adminAuditResult
							}}</text>
						</view>
					</view>
				</scroll-view>
				<view class="modal-footer">
					<button
						class="footer-btn close-btn"
						@click="closeDetailPopup"
					>
						关闭
					</button>
					<button
						v-if="
							currentDetail &&
							(currentDetail.status === 1 ||
								currentDetail.status === 2) &&
							activeTab === 'order'
						"
						class="footer-btn cancel-btn"
						@click="cancelAfterSaleFromDetail"
					>
						撤销申请
					</button>
				</view>
			</view>
		</uni-popup>
		<Loading :show="loading" />
	</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAfterSaleStore } from '@/stores/afterSaleStore'
import { useAuthStore } from '@/stores/authStore'
import { onShow } from '@dcloudio/uni-app'
const afterSaleStore = useAfterSaleStore()
const authStore = useAuthStore()

// 状态
const activeTab = ref<'order' | 'stock'>('order')
const loading = ref(false)
const error = ref('')
const currentDetail = ref<any>(null)
const detailPopup = ref<any>(null)
const defaultImage = '/static/default-product.png'

// 计算属性
const orderAfterSales = computed(() =>
	afterSaleStore.afterSaleList.filter((item) => item.status !== 7)
)
const stockAfterSales = computed(() =>
	afterSaleStore.afterSaleList.filter((item) => item.status !== 7)
)

// 获取当前用户ID
const userId = computed(() => authStore.userInfo?.id || 0)

// 切换选项卡
const switchTab = async (tab: 'order' | 'stock') => {
	if (activeTab.value === tab) return // 相同 tab 不重复加载（可选）
	activeTab.value = tab
	await loadCurrentAfterSales()
}

// 格式化时间
const formatTime = (timeStr: string) => {
	if (!timeStr) return ''
	const date = new Date(timeStr)
	return `${date.getFullYear()}-${(date.getMonth() + 1)
		.toString()
		.padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date
		.getHours()
		.toString()
		.padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

// 类型样式
const getTypeClass = (type: number) => {
	const map: Record<number, string> = {
		1: 'type-refund',
		2: 'type-refund-return',
		3: 'type-exchange'
	}
	return map[type] || 'type-refund'
}

// 状态样式
const getStatusClass = (status: number) => {
	const map: Record<number, string> = {
		1: 'status-pending',
		2: 'status-processing',
		3: 'status-agreed',
		4: 'status-rejected',
		5: 'status-rejected',
		6: 'status-completed',
		7: 'status-cancelled'
	}
	return map[status] || 'status-pending'
}

// 图片加载失败处理
const onImageError = (e: any) => {
	e.target.src = defaultImage
}
const onDetailImageError = (e: any) => {
	e.target.src = defaultImage
}

// 凭证图片数组
const proofImages = computed(() => {
	if (!currentDetail.value?.proofImages) return []
	return currentDetail.value.proofImages
		.split(',')
		.filter((url: string) => url.trim())
})
// 预览图片
const previewImage = (index: number) => {
	uni.previewImage({
		urls: proofImages.value,
		current: index
	})
}

// 撤销申请
const cancelAfterSale = async (afterSaleNo: string) => {
	uni.showModal({
		title: '提示',
		content: '确定撤销该售后申请吗？',
		success: async (res) => {
			if (res.confirm) {
				loading.value = true
				try {
					const success = await afterSaleStore.cancelAfterSale(
						Number(afterSaleNo),
						userId.value
					)
					if (success) {
						uni.showToast({ title: '撤销成功', icon: 'success' })
						await loadCurrentAfterSales()
					} else {
						uni.showToast({ title: '撤销失败', icon: 'none' })
					}
				} catch (err: any) {
					uni.showToast({
						title: err.message || '撤销失败',
						icon: 'none'
					})
				} finally {
					loading.value = false
				}
			}
		}
	})
}
const loadCurrentAfterSales = async () => {
	if (!userId.value) return
	loading.value = true
	error.value = ''
	try {
		if (activeTab.value === 'order') {
			await afterSaleStore.fetchCustomerList(userId.value)
		} else {
			await afterSaleStore.fetchSellerList(userId.value)
		}
	} catch (err: any) {
		error.value = err.message || '加载失败'
	} finally {
		loading.value = false
	}
}
// 商家处理售后
const handleAfterSale = async (afterSaleId: number, approved: boolean) => {
	const title = approved ? '同意处理' : '拒绝处理'
	uni.showModal({
		title: '提示',
		content: `确定${title}该售后申请吗？`,
		success: async (res) => {
			if (res.confirm) {
				loading.value = true
				try {
					const data = {
						afterSaleId,
						sellerId: userId.value,
						approved,
						remark: approved
							? '同意处理售后申请'
							: '拒绝处理售后申请'
					}
					const success = await afterSaleStore.sellerHandleAfterSale(
						data
					)
					if (success) {
						uni.showToast({ title: '处理成功', icon: 'success' })
						await loadCurrentAfterSales()
					} else {
						uni.showToast({ title: '处理失败', icon: 'none' })
					}
				} catch (err: any) {
					uni.showToast({
						title: err.message || '处理失败',
						icon: 'none'
					})
				} finally {
					loading.value = false
				}
			}
		}
	})
}

// 查看详情
const viewDetails = async (afterSaleNo: string) => {
	loading.value = true
	try {
		const success = await afterSaleStore.fetchAfterSaleDetail(
			Number(afterSaleNo)
		)
		if (success) {
			currentDetail.value = afterSaleStore.currentAfterSale
			detailPopup.value.open()
		} else {
			uni.showToast({ title: '获取详情失败', icon: 'none' })
		}
	} catch (err: any) {
		uni.showToast({ title: err.message || '获取详情失败', icon: 'none' })
	} finally {
		loading.value = false
	}
}

const closeDetailPopup = () => {
	detailPopup.value.close()
	currentDetail.value = null
}

const cancelAfterSaleFromDetail = () => {
	if (!currentDetail.value) return
	cancelAfterSale(currentDetail.value.afterSaleNo)
	closeDetailPopup()
}

const clearError = () => {
	error.value = ''
}

const back = () => {
	uni.navigateBack()
}

onShow(() => {
	if (userId.value) {
		loadCurrentAfterSales()
	}
})
// 初始化加载
onMounted(() => {
	if (userId.value) {
		switchTab('order')
	}
})
</script>

<style lang="scss" scoped>
.tab-bar {
	position: sticky;
	top: 0;
	background: #fff;
	z-index: 10;
	border-bottom: 1rpx solid #eee;
}
.tab-scroll {
	width: 100%;
}
.tab-list {
	display: inline-flex;
	padding: 0 30rpx;
}
.tab-item {
	padding: 24rpx 32rpx;
	font-size: 30rpx;
	color: #666;
	position: relative;
	&.active {
		color: #27ba9b;
		font-weight: bold;
		&::after {
			content: '';
			position: absolute;
			bottom: 0;
			left: 50%;
			transform: translateX(-50%);
			width: 60rpx;
			height: 4rpx;
			background: #27ba9b;
			border-radius: 2rpx;
		}
	}
}
.loading-state,
.error-state {
	text-align: center;
	padding: 100rpx 30rpx;
	color: #999;
}
.error-state {
	background: #fff0f0;
	color: #e74c3c;
	display: flex;
	justify-content: space-between;
	align-items: center;
	.close-btn {
		font-size: 48rpx;
		padding: 0 20rpx;
	}
}
.list-scroll {
	height: calc(100vh - 180rpx);
	padding: 20rpx;
}
.after-sale-list {
	display: flex;
	flex-direction: column;
	gap: 24rpx;
}
.after-sale-card {
	background: #fff;
	border-radius: 24rpx;
	padding: 24rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
	border: 1rpx solid #f0f0f0;
}
.card-header {
	display: flex;
	justify-content: space-between;
	flex-wrap: wrap;
	margin-bottom: 20rpx;
	.header-left {
		font-size: 24rpx;
		color: #999;
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
	}
	.header-right {
		display: flex;
		gap: 12rpx;
	}
}
.type-tag,
.status-tag {
	padding: 4rpx 16rpx;
	border-radius: 30rpx;
	font-size: 22rpx;
}
.type-refund {
	background: #fff3cd;
	color: #856404;
}
.type-refund-return {
	background: #d1ecf1;
	color: #0c5460;
}
.type-exchange {
	background: #d4edda;
	color: #155724;
}

.status-pending {
	background: #fff3cd;
	color: #856404;
}
.status-processing {
	background: #d1ecf1;
	color: #0c5460;
}
.status-agreed {
	background: #d4edda;
	color: #155724;
}
.status-rejected {
	background: #f8d7da;
	color: #721c24;
}
.status-completed {
	background: #e2e3e5;
	color: #383d41;
}
.status-cancelled {
	background: #e2e3e5;
	color: #6c757d;
}

.product-info {
	display: flex;
	gap: 20rpx;
	margin-bottom: 20rpx;
	.product-img {
		width: 140rpx;
		height: 140rpx;
		border-radius: 12rpx;
		background: #f5f5f5;
	}
	.product-detail {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		.product-name {
			font-size: 28rpx;
			font-weight: 600;
			color: #333;
		}
		.product-spec {
			font-size: 24rpx;
			color: #666;
		}
		.product-price {
			font-size: 28rpx;
			color: #e60012;
			font-weight: bold;
		}
	}
}
.card-footer {
	display: flex;
	justify-content: space-between;
	align-items: center;
	border-top: 1rpx solid #f0f0f0;
	padding-top: 20rpx;
	.apply-time {
		font-size: 24rpx;
		color: #999;
	}
	.seller-actions {
		display: flex;
		gap: 16rpx;
	}
	.action-btn {
		padding: 12rpx 28rpx;
		border-radius: 40rpx;
		font-size: 26rpx;
		border: none;
		background: #f5f5f5;
		color: #666;
	}
	.cancel-btn {
		background: #fff0f0;
		color: #e74c3c;
	}
	.agree-btn {
		background: #27ba9b;
		color: #fff;
	}
	.reject-btn {
		background: #e74c3c;
		color: #fff;
	}
	.detail-btn {
		background: #f0f9f7;
		color: #27ba9b;
	}
}
.empty-state {
	text-align: center;
	padding: 120rpx 40rpx;
	.empty-title {
		font-size: 32rpx;
		color: #333;
		display: block;
		margin-bottom: 12rpx;
	}
	.empty-desc {
		font-size: 26rpx;
		color: #999;
	}
}
// 详情模态框
.detail-modal {
	background: #fff;
	border-radius: 32rpx 32rpx 0 0;
	max-height: 85vh;
	display: flex;
	flex-direction: column;
	.modal-header {
		padding: 30rpx;
		border-bottom: 1rpx solid #eee;
		display: flex;
		justify-content: space-between;
		align-items: center;
		.modal-title {
			font-size: 34rpx;
			font-weight: bold;
		}
		.close-icon {
			font-size: 48rpx;
			color: #999;
		}
	}
	.modal-body {
		flex: 1;
		padding: 30rpx;
		max-height: 60vh;
		overflow-y: auto;
	}
	.detail-section {
		margin-bottom: 32rpx;
		.section-title {
			font-size: 30rpx;
			font-weight: bold;
			display: block;
			margin-bottom: 20rpx;
		}
		.info-grid {
			.info-row {
				display: flex;
				margin-bottom: 16rpx;
				font-size: 28rpx;
				.label {
					width: 160rpx;
					color: #666;
				}
				.value {
					flex: 1;
					color: #333;
					word-break: break-all;
				}
				.price {
					color: #e60012;
					font-weight: bold;
				}
			}
		}
		.product-block {
			display: flex;
			gap: 20rpx;
			background: #f9f9f9;
			padding: 20rpx;
			border-radius: 16rpx;
			.detail-product-img {
				width: 120rpx;
				height: 120rpx;
				border-radius: 12rpx;
			}
			.product-block-info {
				flex: 1;
				display: flex;
				flex-direction: column;
				gap: 8rpx;
			}
		}
		.proof-images {
			margin-top: 16rpx;
			.image-scroll {
				white-space: nowrap;
				margin-top: 12rpx;
				.proof-img {
					width: 160rpx;
					height: 160rpx;
					border-radius: 12rpx;
					margin-right: 16rpx;
					display: inline-block;
					background: #f5f5f5;
				}
			}
		}
		.remark-text {
			background: #f9f9f9;
			padding: 20rpx;
			border-radius: 12rpx;
			font-size: 28rpx;
			display: block;
		}
	}
	.modal-footer {
		display: flex;
		gap: 20rpx;
		padding: 20rpx 30rpx 30rpx;
		border-top: 1rpx solid #eee;
		.footer-btn {
			flex: 1;
			padding: 20rpx;
			border-radius: 40rpx;
			font-size: 28rpx;
			text-align: center;
			border: none;
		}
		.close-btn {
			background: #f5f5f5;
			color: #666;
		}
		.cancel-btn {
			background: #fff0f0;
			color: #e74c3c;
		}
	}
}
</style>
