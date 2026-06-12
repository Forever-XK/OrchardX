<template>
	<uni-popup ref="popup" type="center" :mask-click="false">
		<view class="edit-shop-modal">
			<view class="modal-header">
				<text class="modal-title">编辑店铺信息</text>
				<text class="modal-close" @click="close">✕</text>
			</view>
			<view class="modal-body">
				<view class="form-group">
					<text class="label">店铺名称</text>
					<input
						type="text"
						v-model="form.shopName"
						placeholder="请输入店铺名称"
						maxlength="50"
					/>
				</view>
				<view class="form-group">
					<text class="label">店铺描述 (Slogan)</text>
					<textarea
						v-model="form.slogan"
						placeholder="请输入店铺简介"
						rows="4"
						maxlength="200"
					/>
					<text class="char-count">{{ form.slogan.length }}/200</text>
				</view>
				<view class="form-actions">
					<button class="cancel-btn" @click="close">取消</button>
					<button
						class="save-btn"
						:disabled="!form.shopName.trim()"
						@click="save"
					>
						保存
					</button>
				</view>
			</view>
		</view>
	</uni-popup>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
	visible: Boolean,
	shopData: {
		type: Object,
		default: () => ({ shopName: '', slogan: '' })
	}
})
const emit = defineEmits(['update:visible', 'save'])

const popup = ref(null)
const form = ref({ shopName: '', slogan: '' })

watch(
	() => props.visible,
	(val) => {
		if (val) {
			form.value = { ...props.shopData }
			popup.value?.open()
		} else {
			popup.value?.close()
		}
	}
)
watch(
	() => props.shopData,
	(newVal) => {
		form.value = { ...newVal }
	},
	{ deep: true }
)

const close = () => {
	emit('update:visible', false)
}
const save = () => {
	if (!form.value.shopName.trim()) return
	emit('save', { name: form.value.shopName, description: form.value.slogan })
	close()
}
</script>

<style lang="scss" scoped>
.edit-shop-modal {
	width: 600rpx;
	background: #fff;
	border-radius: 32rpx;
	overflow: hidden;
}
.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 30rpx;
	border-bottom: 1rpx solid #eee;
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
		textarea {
			min-height: 160rpx;
		}
		.char-count {
			text-align: right;
			font-size: 24rpx;
			color: #999;
			margin-top: 8rpx;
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
			&:disabled {
				background: #ccc;
			}
		}
	}
}
</style>
