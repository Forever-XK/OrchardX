<template>
	<view class="item-content">
		<image :src="productImage" mode="aspectFill"></image>
		<view class="detail-info">
			<view class="name">
				{{ productName }}
			</view>
			<view class="price-info">
				<view class="price"> ￥{{ price }} </view>
				<view class="quantity"> x{{ quantity }} </view>
			</view>
		</view>
	</view>
</template>

<script setup>
const props = defineProps({
	createdAt: String,
	orderNo: String,
	sellerName: String,
	orderStatusText: String,
	productId: Number,
	productImage: String,
	productName: String,
	price: Number,
	quantity: Number,
	// receiverName: String,
	payAmount: Number,
	orderStatus: Number
})
</script>

<style lang="scss" scope>
.item-content {
	display: flex;
	margin-bottom: 10rpx;
	image {
		width: 180rpx;
		height: 180rpx;
		border-radius: 15rpx;
	}
	.detail-info {
		flex: 1;
		margin-left: 20rpx;
		.name {
			margin-bottom: 20rpx;
			font-weight: 500;
		}
		.price-info {
			display: flex;
			justify-content: space-between;
			.price {
				color: #e4393c;
				font-weight: bold;
			}
			.quantity {
				color: #666;
				font-size: small;
				padding-right: 20rpx;
			}
		}
	}
}
</style>
