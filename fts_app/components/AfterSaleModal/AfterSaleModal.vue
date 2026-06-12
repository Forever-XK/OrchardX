<template>
	<view class="modal-mask" v-if="show" @click="close">
		<view class="modal-container" @click.stop>
			<view class="modal-header">
				<text class="title">申请售后</text>
				<text class="close" @click="close">×</text>
			</view>

			<scroll-view scroll-y class="modal-body">
				<!-- 商品信息 -->
				<view class="product-info" v-if="orderItem">
					<image
						:src="orderItem.productImage || defaultImage"
						class="product-img"
						mode="aspectFill"
						@error="onImageError"
					/>
					<view class="product-details">
						<text class="product-name">{{
							orderItem.productName
						}}</text>
						<text class="product-price"
							>单价: ¥{{ orderItem.price.toFixed(2) }}</text
						>
						<text class="product-quantity"
							>购买数量: {{ orderItem.quantity }}</text
						>
						<text class="product-total"
							>订单金额: ¥{{
								(orderItem.price * orderItem.quantity).toFixed(
									2
								)
							}}</text
						>
					</view>
				</view>

				<!-- 售后类型 -->
				<view class="form-group">
					<text class="form-label">售后类型</text>
					<view class="radio-group">
						<view
							v-for="type in afterSaleTypes"
							:key="type.value"
							class="radio-option"
							:class="{
								active: formData.afterSaleType === type.value
							}"
							@click="formData.afterSaleType = type.value"
						>
							<view class="radio-dot"></view>
							<view class="radio-content">
								<text class="radio-label">{{
									type.label
								}}</text>
								<text class="type-desc">{{ type.desc }}</text>
							</view>
						</view>
					</view>
				</view>

				<!-- 退货数量（仅退货退款） -->
				<view class="form-group" v-if="formData.afterSaleType === 2">
					<text class="form-label">退货数量</text>
					<view class="quantity-selector">
						<button
							class="quantity-btn"
							@click="decreaseQuantity"
							:disabled="formData.quantity <= 1"
						>
							-
						</button>
						<input
							class="quantity-input"
							type="number"
							v-model.number="formData.quantity"
							:min="1"
							:max="maxQuantity"
							disabled
						/>
						<button
							class="quantity-btn"
							@click="increaseQuantity"
							:disabled="formData.quantity >= maxQuantity"
						>
							+
						</button>
						<text class="quantity-hint"
							>最大可退: {{ maxQuantity }}</text
						>
					</view>
				</view>

				<!-- 退款金额 -->
				<view class="form-group">
					<text class="form-label">退款金额</text>
					<view class="amount-input">
						<text class="currency">¥</text>
						<input
							class="amount-field"
							type="digit"
							v-model.number="formData.refundAmount"
							:disabled="formData.afterSaleType !== 3"
							:class="{ readonly: formData.afterSaleType !== 3 }"
						/>
					</view>
					<view class="amount-controls">
						<text class="amount-hint"
							>最大可退: ¥{{ maxRefundAmount.toFixed(2) }}</text
						>
						<button
							v-if="formData.afterSaleType === 3"
							class="amount-max-btn"
							@click="formData.refundAmount = maxRefundAmount"
						>
							退全款
						</button>
					</view>
				</view>

				<!-- 退款原因 -->
				<view class="form-group">
					<text class="form-label">退款原因</text>
					<picker
						mode="selector"
						:range="reasonOptions"
						@change="onReasonChange"
					>
						<view class="picker">{{
							formData.reason || '请选择退款原因'
						}}</view>
					</picker>
					<text v-if="validationErrors.reason" class="error-text">{{
						validationErrors.reason
					}}</text>
				</view>

				<!-- 问题描述 -->
				<view class="form-group">
					<text class="form-label">问题描述</text>
					<textarea
						v-model="formData.description"
						placeholder="请详细描述您遇到的问题..."
						maxlength="500"
						class="textarea"
					/>
					<view class="char-count">
						<text>{{ formData.description.length }}/500</text>
						<text
							v-if="formData.description.length < 10"
							class="char-warning"
							>（至少10字）</text
						>
					</view>
					<text
						v-if="validationErrors.description"
						class="error-text"
						>{{ validationErrors.description }}</text
					>
				</view>

				<!-- 上传凭证 -->
				<view class="form-group">
					<text class="form-label">上传凭证</text>
					<view class="image-upload">
						<scroll-view scroll-x class="image-scroll">
							<view
								v-for="(img, idx) in images"
								:key="img.id"
								class="preview-item"
							>
								<image
									:src="img.url"
									class="preview-img"
									mode="aspectFill"
								/>
								<view class="image-overlay">
									<text
										class="remove-btn"
										@click="removeImage(idx)"
										>×</text
									>
								</view>
								<view
									v-if="img.uploading"
									class="upload-progress"
								>
									<text>{{ img.progress }}%</text>
								</view>
							</view>
							<view
								v-if="images.length < 3"
								class="upload-btn"
								@click="chooseImage"
							>
								<uni-icons
									type="cloud-upload"
									size="30"
									color="#666"
								></uni-icons>
							</view>
						</scroll-view>
					</view>
					<view class="upload-tips">
						<text>支持 JPG/PNG，最多3张，每张不超过5MB</text>
					</view>
				</view>
			</scroll-view>

			<view class="modal-footer">
				<button
					class="cancel-btn"
					@click="close"
					:disabled="submitting"
				>
					取消
				</button>
				<button
					class="confirm-btn"
					@click="submit"
					:disabled="submitting"
				>
					{{ submitting ? '提交中...' : '提交申请' }}
				</button>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useAfterSaleStore } from '@/stores/afterSaleStore'
import { useAuthStore } from '@/stores/authStore'

const props = defineProps<{
	show: boolean
	orderItem: any
	order: any
}>()
const emit = defineEmits(['close', 'success'])

const authStore = useAuthStore()
const afterSaleStore = useAfterSaleStore()

const defaultImage = '/static/default-product.png'
const afterSaleTypes = [
	{ value: 1, label: '仅退款', desc: '不退货，直接退款' },
	{ value: 2, label: '退货退款', desc: '退货后退款' },
	{ value: 3, label: '部分退款', desc: '退部分金额，不退货' }
]
const reasonOptions = [
	'商品质量问题',
	'商品与描述不符',
	'商品损坏/污渍',
	'商品错发/漏发',
	'未按约定时间发货',
	'快递长时间未送达',
	'其他原因'
]

const formData = ref({
	afterSaleType: 1,
	quantity: 1,
	refundAmount: 0,
	reason: '',
	description: ''
})
const images = ref<any[]>([])
const submitting = ref(false)
const validationErrors = ref({ reason: '', description: '' })

const maxQuantity = computed(() => props.orderItem?.quantity || 1)

// 计算最大可退金额（考虑优惠券分摊）
const maxRefundAmount = computed(() => {
	if (!props.orderItem || !props.order) return 0
	const itemTotal = props.orderItem.price * props.orderItem.quantity
	const orderTotal = props.order.items.reduce(
		(sum: number, i: any) => sum + i.price * i.quantity,
		0
	)
	const discountShare =
		(itemTotal / orderTotal) * (props.order.discountAmount || 0)
	let max = itemTotal - discountShare
	if (formData.value.afterSaleType === 2) {
		// 退货退款：按数量比例
		const unitPriceAfterDiscount =
			(itemTotal - discountShare) / props.orderItem.quantity
		max = unitPriceAfterDiscount * formData.value.quantity
	}
	return Number(max.toFixed(2))
})

// 监听类型变化
watch(
	() => formData.value.afterSaleType,
	(type) => {
		if (type === 1) {
			formData.value.refundAmount = maxRefundAmount.value
		} else if (type === 2) {
			formData.value.quantity = 1
			const unitPrice = maxRefundAmount.value / props.orderItem.quantity
			formData.value.refundAmount = Number((unitPrice * 1).toFixed(2))
		} else {
			formData.value.refundAmount = maxRefundAmount.value
		}
	},
	{ immediate: true }
)

watch(
	() => formData.value.quantity,
	(qty) => {
		if (formData.value.afterSaleType === 2) {
			const unitPrice = maxRefundAmount.value / props.orderItem.quantity
			formData.value.refundAmount = Number((unitPrice * qty).toFixed(2))
		}
	}
)

const onReasonChange = (e: any) => {
	formData.value.reason = reasonOptions[e.detail.value]
}

const increaseQuantity = () => {
	if (formData.value.quantity < maxQuantity.value) formData.value.quantity++
}
const decreaseQuantity = () => {
	if (formData.value.quantity > 1) formData.value.quantity--
}

// 图片上传
const chooseImage = () => {
	if (images.value.length >= 3) {
		uni.showToast({ title: '最多上传3张图片', icon: 'none' })
		return
	}
	uni.chooseImage({
		count: 3 - images.value.length,
		sizeType: ['compressed'],
		sourceType: ['album', 'camera'],
		success: async (res) => {
			for (let tempPath of res.tempFilePaths) {
				const id = Date.now() + Math.random()
				images.value.push({
					id,
					url: tempPath,
					uploading: true,
					progress: 0,
					serverUrl: null
				})
				// 模拟进度
				let progress = 0
				const interval = setInterval(() => {
					progress += 10
					const idx = images.value.findIndex((i) => i.id === id)
					if (idx !== -1)
						images.value[idx].progress = Math.min(progress, 90)
					if (progress >= 90) clearInterval(interval)
				}, 50)
				// 实际上传
				try {
					const uploadRes = await uploadImageToServer(tempPath)
					const idx = images.value.findIndex((i) => i.id === id)
					if (idx !== -1) {
						images.value[idx].uploading = false
						images.value[idx].serverUrl = uploadRes.url
						images.value[idx].progress = 100
					}
				} catch (err) {
					const idx = images.value.findIndex((i) => i.id === id)
					if (idx !== -1) {
						images.value[idx].uploading = false
						images.value[idx].error = true
					}
					uni.showToast({ title: '图片上传失败', icon: 'none' })
				}
			}
		}
	})
}

const uploadImageToServer = (filePath: string): Promise<{ url: string }> => {
	return new Promise((resolve, reject) => {
		uni.uploadFile({
			url: 'YOUR_UPLOAD_URL', // 替换为实际上传接口
			filePath,
			name: 'file',
			success: (res) => {
				const data = JSON.parse(res.data)
				if (data.code === 1 && data.data) {
					resolve({ url: data.data })
				} else {
					reject(new Error('上传失败'))
				}
			},
			fail: reject
		})
	})
}

const removeImage = (idx: number) => {
	images.value.splice(idx, 1)
}

// 表单验证
const validateForm = (): boolean => {
	let valid = true
	validationErrors.value = { reason: '', description: '' }
	if (!formData.value.reason) {
		validationErrors.value.reason = '请选择退款原因'
		valid = false
	}
	if (!formData.value.description.trim()) {
		validationErrors.value.description = '请填写问题描述'
		valid = false
	} else if (formData.value.description.length < 10) {
		validationErrors.value.description = '问题描述至少10个字符'
		valid = false
	}
	if (
		formData.value.refundAmount <= 0 ||
		formData.value.refundAmount > maxRefundAmount.value
	) {
		uni.showToast({
			title: `退款金额应在0~${maxRefundAmount.value}之间`,
			icon: 'none'
		})
		valid = false
	}
	return valid
}

// 提交申请
const submit = async () => {
	if (!validateForm()) return
	submitting.value = true
	// 检查是否有图片正在上传
	if (images.value.some((i) => i.uploading)) {
		uni.showToast({ title: '请等待图片上传完成', icon: 'none' })
		submitting.value = false
		return
	}
	const proofImages = images.value
		.filter((i) => i.serverUrl)
		.map((i) => i.serverUrl)
		.join(',')
	const requestData = {
		userId: authStore.userInfo?.id,
		orderItemId: props.orderItem.id,
		afterSaleType: formData.value.afterSaleType,
		quantity:
			formData.value.afterSaleType === 2 ? formData.value.quantity : 1,
		refundAmount: Number(formData.value.refundAmount.toFixed(2)),
		reason: formData.value.reason,
		description: formData.value.description,
		proofImages
	}
	try {
		const afterSaleNo = await afterSaleStore.createAfterSale(requestData)
		if (afterSaleNo) {
			emit('success', afterSaleNo)
		} else {
			uni.showToast({ title: '提交失败', icon: 'none' })
		}
	} catch (err: any) {
		uni.showToast({ title: err.message || '提交失败', icon: 'none' })
	} finally {
		submitting.value = false
	}
}

const close = () => {
	if (!submitting.value) {
		emit('close')
	}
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
	transform: none;
}
.modal-container {
	width: 90%;
	max-height: 85vh;
	background: #fff;
	border-radius: 32rpx;
	display: flex;
	flex-direction: column;
}
.modal-header {
	padding: 30rpx;
	border-bottom: 1rpx solid #eee;
	display: flex;
	justify-content: space-between;
	align-items: center;
}
.modal-body {
	flex: 1;
	padding: 30rpx;
	max-height: 60vh;
	padding-right: 20rpx;
	box-sizing: border-box;
}
.modal-footer {
	padding: 10rpx 30rpx;
	border-top: 1rpx solid #eee;
	display: flex;
	justify-content: flex-end;
	gap: 20rpx;
	background-color: #fff;
}
.product-info {
	display: flex;
	gap: 20rpx;
	background: #f9f9f9;
	padding: 20rpx;
	border-radius: 16rpx;
	margin-bottom: 30rpx;
}
.product-img {
	width: 160rpx;
	height: 160rpx;
	border-radius: 12rpx;
}
.product-details {
	flex: 1;
}
.product-name {
	font-size: 30rpx;
	font-weight: 600;
	display: block;
	margin-bottom: 8rpx;
}
.product-price,
.product-quantity,
.product-total {
	font-size: 26rpx;
	color: #666;
	display: block;
}
.form-group {
	margin-bottom: 30rpx;
}
.form-label {
	font-size: 28rpx;
	font-weight: 600;
	display: block;
	margin-bottom: 15rpx;
}
.radio-group {
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}
.radio-option {
	display: flex;
	align-items: flex-start;
	gap: 20rpx;
	padding: 20rpx;
	border: 1rpx solid #eee;
	border-radius: 16rpx;
}
.radio-option.active {
	border-color: #27ba9b;
	background: rgba(39, 186, 155, 0.05);
}
.radio-dot {
	width: 32rpx;
	height: 32rpx;
	border-radius: 50%;
	border: 2rpx solid #ccc;
	margin-top: 4rpx;
}
.radio-option.active .radio-dot {
	border-color: #27ba9b;
	position: relative;
}
.radio-option.active .radio-dot::after {
	content: '';
	position: absolute;
	width: 16rpx;
	height: 16rpx;
	background: #27ba9b;
	border-radius: 50%;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
}
.radio-label {
	font-weight: 600;
	font-size: 28rpx;
}
.type-desc {
	font-size: 24rpx;
	color: #999;
}
.quantity-selector {
	display: flex;
	align-items: center;
	gap: 20rpx;
	flex-wrap: wrap;
}
.quantity-btn {
	width: 60rpx;
	height: 60rpx;
	background: #f5f5f5;
	border-radius: 8rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 40rpx;
}
.quantity-input {
	width: 100rpx;
	text-align: center;
	background: #f9f9f9;
	border: 1rpx solid #eee;
	border-radius: 8rpx;
	padding: 12rpx;
}
.amount-input {
	display: flex;
	align-items: center;
	border: 1rpx solid #eee;
	border-radius: 12rpx;
	background: #fff;
	overflow: hidden; // 保证圆角生效

	.currency {
		padding-left: 20rpx;
		font-weight: bold;
		font-size: 32rpx;
		color: #333;
	}

	.amount-field {
		flex: 1;
		border: none;
		padding: 20rpx 20rpx 20rpx 8rpx; // 左内边距减少，因为货币符号已占位
		font-size: 32rpx;
		background: transparent;
		outline: none;
		height: auto; // 让高度由 padding 撑开，保证一致性

		&.readonly {
			background: #f9f9f9;
			color: #999;
		}
	}
}
.amount-controls {
	display: flex;
	justify-content: space-between;
	margin-top: 10rpx;
	.amount-max-btn {
		background: rgba(39, 186, 155, 0.1);
		color: #27ba9b;
		border: none;
		padding: 8rpx 20rpx;
		border-radius: 30rpx;
		font-size: 24rpx;
	}
}

.picker {
	border: 1rpx solid #eee;
	border-radius: 12rpx;
	padding: 20rpx;
	background: #fff;
}
.textarea {
	border: 1rpx solid #eee;
	border-radius: 12rpx;
	padding: 20rpx;
	width: 100%;
	height: 200rpx;
}
.char-count {
	text-align: right;
	font-size: 24rpx;
	color: #999;
	margin-top: 8rpx;
}
.char-warning {
	color: #e6a23c;
}
.image-scroll {
	white-space: nowrap;
	display: flex;
	gap: 20rpx;
}
.preview-item {
	display: inline-block;
	width: 160rpx;
	height: 160rpx;
	margin-right: 20rpx;
	position: relative;
	border-radius: 12rpx;
	overflow: hidden;
}
.preview-img {
	width: 100%;
	height: 100%;
}
.image-overlay {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.4);
	display: flex;
	align-items: center;
	justify-content: center;
	opacity: 0;
}
.preview-item:hover .image-overlay {
	opacity: 1;
}
.remove-btn {
	color: white;
	font-size: 40rpx;
	background: rgba(0, 0, 0, 0.6);
	width: 50rpx;
	height: 50rpx;
	border-radius: 50%;
	text-align: center;
	line-height: 46rpx;
}
.upload-progress {
	position: absolute;
	bottom: 0;
	left: 0;
	right: 0;
	background: rgba(0, 0, 0, 0.6);
	text-align: center;
	color: white;
	font-size: 24rpx;
	padding: 4rpx;
}
.upload-btn {
	display: inline-flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 160rpx;
	height: 160rpx;
	background: #f5f5f5;
	border-radius: 12rpx;
	border: 1rpx dashed #ccc;
}
.upload-tips {
	font-size: 24rpx;
	color: #999;
	margin-top: 15rpx;
}
.error-text {
	color: #e74c3c;
	font-size: 24rpx;
	margin-top: 8rpx;
	display: block;
}
.cancel-btn {
	background: #f5f5f5;
	color: #666;
	padding: 10rpx 40rpx;
	border-radius: 40rpx;
}
.confirm-btn {
	background: linear-gradient(135deg, #5eb69c, #27ba9b);
	color: white;
	padding: 10rpx 40rpx;
	border-radius: 40rpx;
	border: none;
}
</style>
