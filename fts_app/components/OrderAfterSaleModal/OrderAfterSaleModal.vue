<template>
	<view class="modal-mask" v-if="show" @click="close">
		<view class="modal-container" @click.stop>
			<view class="modal-header">
				<text class="title">选择售后商品</text>
				<text class="close" @click="close">×</text>
			</view>

			<scroll-view scroll-y class="modal-body">
				<!-- 订单信息 -->
				<view class="order-info">
					<view class="info-item">
						<text class="label">订单号：</text>
						<text class="value">{{ order?.orderNo }}</text>
					</view>
					<view class="info-item">
						<text class="label">下单时间：</text>
						<text class="value">{{
							formatDate(order?.createdAt)
						}}</text>
					</view>
					<view class="order-tip">
						<text class="tip-icon">ℹ️</text>
						<text>请选择需要申请售后的商品</text>
					</view>
				</view>

				<!-- 商品列表 -->
				<view class="product-list">
					<view
						v-for="item in order?.items"
						:key="item.id"
						class="product-item"
						:class="{
							'has-after-sale':
								item.afterSaleStatus &&
								item.afterSaleStatus !== 3,
							'can-apply': canApplyItem(item)
						}"
					>
						<image
							:src="item.productImage || defaultImage"
							class="product-img"
							mode="aspectFill"
							@error="onImageError"
						/>
						<view class="product-details">
							<text class="product-name">{{
								item.productName
							}}</text>
							<view class="product-spec">
								<text class="price"
									>¥{{ item.price.toFixed(2) }}</text
								>
								<text class="quantity"
									>×{{ item.quantity }}</text
								>
								<text class="total"
									>最大可退: ¥{{
										calculateMaxRefund(item)
									}}</text
								>
							</view>
							<!-- 售后状态 -->
							<view
								v-if="
									item.afterSaleStatus &&
									item.afterSaleStatus !== 3
								"
								class="after-sale-status"
							>
								<text
									:class="
										getStatusClass(item.afterSaleStatus)
									"
								>
									{{ item.afterSaleStatusText }}
								</text>
							</view>
							<!-- 可申请提示 -->
							<view
								v-else-if="canApplyItem(item)"
								class="can-apply-tip"
							>
								<text>✓ 可申请售后</text>
							</view>
						</view>
						<!-- 操作按钮 -->
						<view class="product-actions">
							<button
								v-if="canApplyItem(item)"
								class="apply-btn"
								@click="selectItem(item)"
								:disabled="checkingStatus[item.id]"
							>
								{{
									checkingStatus[item.id]
										? '检查中...'
										: '申请售后'
								}}
							</button>
							<view
								v-else-if="item.afterSaleStatus === 3"
								class="status-hint"
							>
								申请通过
							</view>
							<view v-else class="status-hint">
								已有售后申请
							</view>
						</view>
					</view>
				</view>
			</scroll-view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAfterSaleStore } from '@/stores/afterSaleStore'

const props = defineProps<{
	show: boolean
	order: any
}>()

const emit = defineEmits(['close', 'select-item'])

const afterSaleStore = useAfterSaleStore()
const checkingStatus = ref<Record<number, boolean>>({})
const defaultImage = '/static/default-product.png'

const formatDate = (dateStr: string) => {
	if (!dateStr) return ''
	const date = new Date(dateStr)
	return `${date.getFullYear()}-${(date.getMonth() + 1)
		.toString()
		.padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date
		.getHours()
		.toString()
		.padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

// 判断商品是否可以申请售后（没有售后状态或售后状态为已完成/已取消/已驳回）
const canApplyItem = (item: any) => {
	return !item.afterSaleStatus || [4, 5, 6, 7].includes(item.afterSaleStatus)
}

const getStatusClass = (status: number) => {
	const map: Record<number, string> = {
		1: 'pending',
		2: 'pending',
		3: 'processing',
		4: 'completed',
		5: 'rejected',
		6: 'cancelled',
		7: 'completed'
	}
	return `status-tag ${map[status] || ''}`
}

// 计算商品最大可退金额（考虑优惠券分摊）
const calculateMaxRefund = (item: any) => {
	if (!props.order) return '0.00'
	const itemTotal = item.price * item.quantity
	const orderTotal = props.order.items.reduce(
		(sum: number, i: any) => sum + i.price * i.quantity,
		0
	)
	const discountShare =
		(itemTotal / orderTotal) * (props.order.discountAmount || 0)
	const maxRefund = itemTotal - discountShare
	return maxRefund > 0 ? maxRefund.toFixed(2) : '0.00'
}

const selectItem = async (item: any) => {
	checkingStatus.value[item.id] = true
	try {
		const canApply = await afterSaleStore.checkCanApply(item.id)
		if (canApply) {
			emit('select-item', item)
		} else {
			uni.showToast({ title: '该商品当前无法申请售后', icon: 'none' })
		}
	} catch (error) {
		uni.showToast({ title: '检查申请资格失败', icon: 'none' })
	} finally {
		checkingStatus.value[item.id] = false
	}
}

const close = () => {
	emit('close')
}

const onImageError = (e: any) => {
	e.target.src = defaultImage
}
</script>

<style lang="scss" scoped>
.modal-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 1000;
}
.modal-container {
	width: 90%;
	max-height: 85vh;
	background: #fff;
	border-radius: 32rpx;
	display: flex;
	flex-direction: column;
	overflow: hidden;
}
.modal-header {
	padding: 30rpx;
	border-bottom: 1rpx solid #eee;
	display: flex;
	justify-content: space-between;
	align-items: center;
	.title {
		font-size: 36rpx;
		font-weight: bold;
	}
	.close {
		font-size: 48rpx;
		color: #999;
		padding: 0 20rpx;
	}
}
.modal-body {
	flex: 1;
	padding-right: 20rpx;
	padding: 30rpx;
	max-height: 60vh;
	box-sizing: border-box;
}
.order-info {
	background: #f9f9f9;
	padding: 20rpx;
	border-radius: 16rpx;
	margin-bottom: 30rpx;
	.info-item {
		font-size: 28rpx;
		margin-bottom: 10rpx;
		.label {
			color: #666;
		}
		.value {
			color: #333;
			font-weight: 500;
		}
	}
	.order-tip {
		margin-top: 10rpx;
		color: #27ba9b;
		font-size: 26rpx;
		display: flex;
		align-items: center;
		gap: 10rpx;
	}
}
.product-list {
	.product-item {
		display: flex;
		padding: 20rpx;
		border: 1rpx solid #eee;
		border-radius: 16rpx;
		margin-bottom: 20rpx;
		background: #fff;
		&.has-after-sale {
			background: rgba(230, 162, 60, 0.05);
		}
		&.can-apply {
			background: rgba(39, 186, 155, 0.05);
		}
	}
	.product-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		margin-right: 20rpx;
		flex-shrink: 0;
	}
	.product-details {
		flex: 1;
		.product-name {
			font-size: 30rpx;
			font-weight: 600;
			display: block;
			margin-bottom: 8rpx;
		}
		.product-spec {
			display: flex;
			flex-wrap: wrap;
			gap: 15rpx;
			font-size: 26rpx;
			color: #666;
			.price {
				color: #e60012;
				font-weight: 500;
			}
			.total {
				color: #27ba9b;
			}
		}
		.after-sale-status {
			margin-top: 8rpx;
			.status-tag {
				padding: 4rpx 12rpx;
				border-radius: 20rpx;
				font-size: 24rpx;
				&.pending {
					background: #fff8e6;
					color: #e67e22;
				}
				&.processing {
					background: #e8f6f1;
					color: #27ba9b;
				}
				&.rejected {
					background: #fdeaea;
					color: #e74c3c;
				}
				&.completed {
					background: #f0f9eb;
					color: #67c23a;
				}
				&.cancelled {
					background: #f4f4f5;
					color: #909399;
				}
			}
		}
		.can-apply-tip {
			margin-top: 8rpx;
			color: #27ba9b;
			font-size: 24rpx;
		}
	}
	.product-actions {
		flex-shrink: 0;
		margin-left: 20rpx;
		display: flex;
		flex-direction: column;
		justify-content: center;
		.apply-btn {
			background: linear-gradient(135deg, #5eb69c, #27ba9b);
			color: white;
			border: none;
			padding: 12rpx 24rpx;
			border-radius: 40rpx;
			font-size: 26rpx;
		}
		.status-hint {
			font-size: 24rpx;
			color: #999;
		}
	}
}
.modal-footer {
	padding: 20rpx 30rpx;
	border-top: 1rpx solid #eee;
	display: flex;
	justify-content: flex-end;
	.cancel-btn {
		background: #f5f5f5;
		color: #666;
		padding: 16rpx 40rpx;
		border-radius: 40rpx;
		font-size: 28rpx;
		border: none;
	}
}
</style>
