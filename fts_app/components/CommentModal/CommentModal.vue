<template>
	<uni-popup ref="popup" type="center" :mask-click="false">
		<view class="comment-modal">
			<view class="modal-header">
				<text class="title">评价订单</text>
				<text class="close" @click="close">✕</text>
			</view>
			<scroll-view scroll-y class="modal-body">
				<!-- 订单信息 -->
				<view class="order-info">
					<view class="info-item">
						<text class="label">订单号：</text>
						<text class="value">{{ order?.orderNo }}</text>
					</view>
					<view class="info-item">
						<text class="label">卖家：</text>
						<text class="value">{{ order?.sellerName }}</text>
					</view>
					<view class="info-item">
						<text class="label">下单时间：</text>
						<text class="value">{{
							formatDate(order?.createdAt)
						}}</text>
					</view>
				</view>

				<!-- 商品评价列表 -->
				<view
					v-for="item in orderItems"
					:key="item.id"
					class="product-item"
				>
					<view class="product-header">
						<image
							:src="item.productImage || defaultImage"
							mode="aspectFill"
							class="product-img"
						/>
						<view class="product-info">
							<text class="name">{{ item.productName }}</text>
							<text class="price"
								>¥{{ item.price.toFixed(2) }} ×{{
									item.quantity
								}}</text
							>
						</view>
						<view
							v-if="item.reviewStatus === 1"
							class="reviewed-tag"
							>已评价</view
						>
					</view>

					<view v-if="item.reviewStatus === 0" class="comment-area">
						<view class="rate-row">
							<text class="rate-label">评分：</text>
							<uni-rate
								:value="tempRatings[item.productId]"
								@change="
									(val) => (tempRatings[item.productId] = val)
								"
							/>
						</view>
						<textarea
							class="comment-input"
							v-model="tempComments[item.productId]"
							placeholder="评价内容（选填）"
						/>
						<button
							class="submit-btn"
							:disabled="loading[item.productId]"
							@click="submitComment(item)"
						>
							{{
								loading[item.productId]
									? '提交中...'
									: '提交评价'
							}}
						</button>
					</view>
				</view>
			</scroll-view>
		</view>
	</uni-popup>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useCommentStore } from '@/stores/commentStore'
import { fruitApi } from '@/apis/fruit'

const props = defineProps({
	show: Boolean,
	order: Object
})
const emit = defineEmits(['close', 'refresh'])

const popup = ref(null)
const commentStore = useCommentStore()
const defaultImage =
	'https://fruit-trading-system.oss-cn-beijing.aliyuncs.com/29f5fe22-a883-465d-9140-6323d791b8a4.png'

const tempComments = ref({})
const tempRatings = ref({})
const loading = ref({})

const orderItems = computed(() => props.order?.items || [])

watch(
	() => props.show,
	(val) => {
		if (val) {
			// 初始化每个未评价商品的临时数据
			props.order?.items.forEach((item) => {
				if (item.reviewStatus === 0) {
					tempComments.value[item.productId] = ''
					tempRatings.value[item.productId] = 5 // 默认5分
				}
			})
			popup.value?.open()
		} else {
			popup.value?.close()
		}
	}
)

const formatDate = (dateStr) => {
	if (!dateStr) return ''
	const d = new Date(dateStr)
	return `${d.getFullYear()}-${
		d.getMonth() + 1
	}-${d.getDate()} ${d.getHours()}:${d.getMinutes()}:${d.getSeconds()}`
}

const close = () => {
	emit('close')
}

const submitComment = async (item) => {
	const productId = item.productId
	const comment = tempComments.value[productId] || ''
	const rating = tempRatings.value[productId] || 0

	if (rating === 0) {
		uni.showToast({ title: '请选择评分', icon: 'none' })
		return
	}

	loading.value[productId] = true
	try {
		// 提交评论
		const commentRes = await commentStore.submitComment(
			props.order.orderNo,
			productId,
			comment,
			props.order.customerId,
			props.order.sellerId
		)
		// 提交评分
		const ratingRes = await fruitApi.evaluateFruit({
			id: productId,
			rating
		})
		if (ratingRes.code === 1) {
			uni.showToast({ title: '评价成功', icon: 'success' })
			// 标记为已评价
			const idx = orderItems.value.findIndex(
				(i) => i.productId === productId
			)
			if (idx !== -1) orderItems.value[idx].reviewStatus = 1
			delete tempComments.value[productId]
			delete tempRatings.value[productId]
			// 若全部评价完毕，自动关闭并刷新
			const allReviewed = orderItems.value.every(
				(i) => i.reviewStatus === 1
			)
			if (allReviewed) {
				setTimeout(() => {
					close()
					emit('refresh')
				}, 1000)
			}
		} else {
			uni.showToast({ title: ratingRes.msg || '评价失败', icon: 'none' })
		}
	} catch (err) {
		console.error(err)
		uni.showToast({ title: '评价失败', icon: 'none' })
	} finally {
		loading.value[productId] = false
	}
}
</script>

<style lang="scss" scoped>
.comment-modal {
	margin-top: 120rpx;
	width: 600rpx;
	background: #fff;
	border-radius: 24rpx;
	overflow: hidden;
	max-height: 80vh;
	display: flex;
	flex-direction: column;
}
.modal-header {
	display: flex;
	justify-content: space-between;
	padding: 30rpx;
	border-bottom: 1rpx solid #eee;
	.title {
		font-size: 36rpx;
		font-weight: bold;
	}
	.close {
		font-size: 48rpx;
		color: #999;
		line-height: 1;
	}
}
.modal-body {
	width: 90%;
	flex: 1;
	padding: 30rpx;
	overflow-y: auto;
}
.order-info {
	background: #f8f8f8;
	padding: 20rpx;
	border-radius: 16rpx;
	margin-bottom: 30rpx;
	.info-item {
		font-size: 26rpx;
		margin-bottom: 10rpx;
		.label {
			color: #666;
		}
		.value {
			color: #333;
			font-weight: 500;
		}
	}
}
.product-item {
	border-bottom: 1rpx solid #f0f0f0;
	margin-bottom: 30rpx;
	padding-bottom: 20rpx;
	&:last-child {
		border-bottom: none;
	}
}
.product-header {
	display: flex;
	align-items: center;
	gap: 20rpx;
	.product-img {
		width: 100rpx;
		height: 100rpx;
		border-radius: 12rpx;
	}
	.product-info {
		flex: 1;
		.name {
			font-size: 28rpx;
			font-weight: bold;
			display: block;
		}
		.price {
			font-size: 24rpx;
			color: #e4393c;
		}
	}
	.reviewed-tag {
		background: #e8f5e9;
		color: #27ba9b;
		padding: 6rpx 16rpx;
		border-radius: 30rpx;
		font-size: 24rpx;
	}
}
.comment-area {
	margin-top: 20rpx;
	// width: 90%;
	.rate-row {
		display: flex;
		align-items: center;
		gap: 20rpx;
		margin-bottom: 20rpx;
		.rate-label {
			font-size: 28rpx;
		}
	}
	.comment-input {
		width: 90%;
		border: 1rpx solid #ddd;
		border-radius: 12rpx;
		padding: 20rpx;
		font-size: 28rpx;
		min-height: 70rpx;
	}
	.submit-btn {
		margin-top: 20rpx;
		background: #27ba9b;
		color: white;
		border-radius: 44rpx;
		height: 70rpx;
		line-height: 70rpx;
		font-size: 28rpx;
	}
}
</style>
