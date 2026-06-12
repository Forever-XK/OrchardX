<template>
	<view class="card" @click="goDetail">
		<image :src="image" mode="aspectFill" class="img"></image>
		<view class="stars">
			<uni-icons
				v-for="n in 5"
				:key="n"
				:type="getStarType(n)"
				size="16"
				:color="getStarColor(n)"
			/>
			<text class="score">{{ rating.toFixed(1) }}</text>
		</view>
		<text class="name">{{ name }}</text>
		<view @click.stop>
			<text class="price">￥{{ price }}</text>
			<uni-icons
				type="plus-filled"
				size="25"
				class="plus"
				color="#91E0CC;"
				@click="addToCart"
			></uni-icons>
		</view>
	</view>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/authStore'
import { useCartStore } from '@/stores/cartStore'
const cartStore = useCartStore()
const authStore = useAuthStore()
const props = defineProps({
	id: Number,
	name: String,
	price: Number,
	stock: Number,
	image: String,
	rating: Number,
	tag: String
})
const addToCart = async () => {
	if (!props.stock || props.stock <= 0) {
		uni.showToast({
			title: '库存不足！',
			icon: 'none'
		})
		return
	}
	try {
		const addToCartData = {
			userId: authStore.userInfo!.id,
			productId: props.id!,
			quantity: 1
		}
		await cartStore.addToCart(addToCartData)
		uni.showToast({
			title: `添加成功！`,
			icon: 'success'
		})
	} catch (error) {
		uni.showToast({
			title: `添加商品失败！${error}`,
			icon: 'none'
		})
	}
}
const getStarType = (n: number) => {
	const fullStars = Math.floor(props.rating!)
	const hasHalf = props.rating! - fullStars >= 0.5

	if (n <= fullStars) return 'star-filled'
	if (n === fullStars + 1 && hasHalf) return 'starhalf'
	return 'star'
}

const getStarColor = (n: number) => {
	const fullStars = Math.floor(props.rating!)
	const hasHalf = props.rating! - fullStars >= 0.5

	if (n <= fullStars || (n === fullStars + 1 && hasHalf)) {
		return '#ffb300'
	}
	return '#ddd'
}
const goDetail = () => {
	uni.navigateTo({
		url: `/pages/detail/detail?id=${props.id}`
	})
}
</script>

<style lang="scss">
.card {
	position: relative;
	padding: 15rpx;
	background-color: #fff;
	// height: 400rpx;
	border-radius: 20rpx;
	/* width: 45%; */
	.img {
		width: 100%;
		height: 250rpx;
	}
	.score {
		color: #ffb300;
	}
	.name {
		display: block;
		white-space: nowrap; /* 强制在一行显示 */
		overflow: hidden; /* 溢出隐藏 */
		text-overflow: ellipsis; /* 溢出显示省略号 */
		font-weight: 600;
		font-size: 25rpx;
		margin: 5rpx;
	}
	.price {
		color: #e4393c;
		font-weight: bold;
	}
	.plus {
		position: absolute;
		right: 15rpx;
	}
}
</style>
