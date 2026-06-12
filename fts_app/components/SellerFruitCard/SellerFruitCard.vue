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
			<text class="score">{{ formatPrice(rating) }}</text>
		</view>
		<text class="name">{{ name }}</text>
		<view class="row">
			<text class="price">￥{{ price }}</text>
			<view class="right">
				<view class="action-icon" @click.stop="handleEdit">
					<uni-icons
						type="compose"
						size="25"
						color="#666"
					></uni-icons>
				</view>
				<view class="action-icon" @click.stop="handleDelete">
					<uni-icons
						type="trash"
						size="25"
						color="#e74c3c"
					></uni-icons>
				</view>
			</view>
		</view>
		<text class="stock">库存：{{ stock }}</text>
	</view>
</template>

<script setup lang="ts">
import { formatPrice } from '@/utils/format'

const props = defineProps({
	id: Number,
	name: String,
	price: Number,
	stock: Number,
	image: String,
	rating: Number,
	tag: String
})
const emit = defineEmits(['edit', 'delete'])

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
	if (n <= fullStars || (n === fullStars + 1 && hasHalf)) return '#ffb300'
	return '#ddd'
}
const goDetail = () => {
	uni.navigateTo({ url: `/pages/detail/detail?id=${props.id}` })
}
const handleEdit = () => {
	emit('edit', {
		id: props.id,
		name: props.name,
		price: props.price,
		stock: props.stock
	})
}
const handleDelete = () => {
	uni.showModal({
		title: '提示',
		content: `确定删除商品“${props.name}”吗？`,
		success: (res) => {
			if (res.confirm) emit('delete', props.id)
		}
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
	.row {
		display: flex;
		justify-content: space-between;
		.price {
			display: flex;
			align-items: center;
			color: #e4393c;
			font-weight: bold;
		}
		.right{
			display: flex;
			gap: 10rpx;
			.action-icon {
				display: inline-flex;
				align-items: center;
				justify-content: center;
			}
		}
	}
}
</style>
