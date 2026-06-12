<template>
	<uni-popup ref="popup" type="center" :mask-click="false">
		<view class="edit-product-modal">
			<view class="modal-header">
				<text class="modal-title">编辑商品</text>
				<text class="modal-close" @click="close">✕</text>
			</view>
			<view class="modal-body">
				<view class="form-group">
					<text class="label">商品名称</text>
					<input
						type="text"
						v-model="form.name"
						placeholder="请输入商品名称"
					/>
				</view>
				<view class="form-group">
					<text class="label">价格 (元)</text>
					<input
						type="digit"
						v-model="form.price"
						placeholder="请输入价格"
					/>
				</view>
				<view class="form-group">
					<text class="label">库存</text>
					<input
						type="number"
						v-model="form.stock"
						placeholder="请输入库存"
					/>
				</view>
				<view class="form-group">
					<text class="label">商品详情</text>
					<textarea
						v-model="form.detail"
						placeholder="请输入商品详情"
						rows="4"
					/>
				</view>
				<view class="form-actions">
					<button class="cancel-btn" @click="close">取消</button>
					<button class="save-btn" @click="save">保存修改</button>
				</view>
			</view>
		</view>
	</uni-popup>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
	visible: Boolean,
	product: {
		type: Object,
		default: () => ({})
	}
})
const emit = defineEmits(['update:visible', 'save'])

const popup = ref(null)
const form = ref({})

watch(
	() => props.visible,
	(val) => {
		if (val) {
			form.value = { ...props.product }
			popup.value?.open()
		} else {
			popup.value?.close()
		}
	}
)
watch(
	() => props.product,
	(newVal) => {
		if (newVal) form.value = { ...newVal }
	},
	{ deep: true }
)

const close = () => emit('update:visible', false)

const save = () => {
	if (!form.value.name?.trim() || !form.value.price || !form.value.stock) {
		uni.showToast({ title: '请填写完整信息', icon: 'none' })
		return
	}
	// 保留所有原始字段，只更新用户修改的字段
	const updated = {
		...form.value,
		name: form.value.name,
		price: parseFloat(form.value.price),
		stock: parseInt(form.value.stock),
		detail: form.value.detail
	}
	emit('save', updated)
	close()
}
</script>

<style lang="scss" scoped>
.edit-product-modal {
	width: 650rpx;
	max-height: 80vh;
	background: #fff;
	border-radius: 32rpx;
	overflow: hidden;
	display: flex;
	flex-direction: column;
}
.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 30rpx;
	border-bottom: 1rpx solid #eee;
	flex-shrink: 0;
	.modal-title {
		font-size: 36rpx;
		font-weight: bold;
	}
	.modal-close {
		font-size: 48rpx;
		color: #999;
		line-height: 1;
	}
}
.modal-body {
	flex: 1;
	padding: 30rpx;
	.form-group {
		margin-bottom: 30rpx;
		.label {
			display: block;
			font-size: 28rpx;
			margin-bottom: 12rpx;
			color: #333;
		}
		input,
		textarea {
			width: 90%;
			border: 1rpx solid #ddd;
			border-radius: 16rpx;
			padding: 20rpx;
			font-size: 28rpx;
			background: #f9f9f9;
		}
	}
	.form-actions {
		display: flex;
		gap: 20rpx;
		margin-top: 40rpx;
		button {
			flex: 1;
			height: 80rpx;
			border-radius: 44rpx;
			font-size: 32rpx;
		}
		.cancel-btn {
			background: #f5f5f5;
			color: #666;
			border: none;
		}
		.save-btn {
			background: #27ba9b;
			color: #fff;
			border: none;
		}
	}
}
</style>
