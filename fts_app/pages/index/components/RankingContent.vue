<template>
	<view class="main">
		<view class="rank-nav">
			<view class="nav-content">
				<view
					v-for="type in rankTypes"
					:key="type.key"
					:class="{ active: currentRankType === type.key }"
					@click="switchRankType(type.key)"
				>
					{{ type.name }}
				</view>
			</view>
		</view>
		<view class="top-three-content">
			<view
				class="top-one"
				v-for="(item, index) in topThree"
				:key="item.id"
				@click="goDetail(item.id)"
			>
				<view class="img-container">
					<image :src="item.mainImage" mode="aspectFill"></image>
					<view class="top-mark">NO.{{ index + 1 }}</view>
				</view>
				<view class="top-info">
					<view class="top-name">{{ item.name }}</view>
					<view class="other-info">
						<text class="price">￥{{ item.price }}</text>
						<view class="indicator-info">
							<view
								class="indicator-item"
								v-if="currentRankType === 'sale'"
							>
								<text class="indicator-value"
									>已售{{ item.saleCount || 0 }}份</text
								>
							</view>
							<view
								class="indicator-item"
								v-else-if="currentRankType === 'rating'"
							>
								<text class="indicator-value"
									>{{ (item.rating || 0).toFixed(1) }}分</text
								>
							</view>
							<view
								class="indicator-item"
								v-else-if="currentRankType === 'latest'"
							>
								<!-- <text class="indicator-value">{{ formatDate(fruit.createdAt) }}</text>-->
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>
		<view class="rest-content">
			<view
				v-for="(item, index) in restItems"
				:key="item.id"
				class="normal-item"
				@click="goDetail(item.id)"
			>
				<view class="item-main">
					<view class="img-container">
						<image
							:src="item.mainImage"
							mode="aspectFill"
							class="item-img"
						></image>
						<view class="rank-badge">
							<view class="rank-number">{{ index + 4 }}</view>
						</view>
					</view>
					<view class="product-info">
						<text class="product-name">{{ item.name }}</text>
						<text class="product-desc">{{ item.detail }}</text>
						<view class="other-info">
							<view class="price">￥{{ item.price }}</view>
							<view class="indicator-info">
								<view
									class="indicator-item"
									v-if="currentRankType === 'sale'"
								>
									<text class="indicator-value"
										>已售{{ item.saleCount || 0 }}份</text
									>
								</view>
								<view
									class="indicator-item"
									v-else-if="currentRankType === 'rating'"
								>
									<text class="indicator-value"
										>{{
											(item.rating || 0).toFixed(1)
										}}分</text
									>
								</view>
								<view
									class="indicator-item"
									v-else-if="currentRankType === 'latest'"
								>
									<!-- <text class="indicator-value">{{ formatDate(fruit.createdAt) }}</text>-->
								</view>
							</view>
							<view class="btn"></view>
						</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useFruitStore } from '@/stores/fruitStore'
import { useCartStore } from '@/stores/cartStore'
import { useAuthStore } from '@/stores/authStore'

const fruitStore = useFruitStore()
const cartStore = useCartStore()
const authStore = useAuthStore()
const rankingLoading = ref<boolean>(false)
const currentRankType = ref<string>('sale')
const rankTypes = ref([
	{ name: '热销', key: 'sale', label: '销量' },
	{ name: '高分', key: 'rating', label: '评分' },
	{ name: '最新', key: 'latest', label: '最新' }
])
// 计算属性：显示的水果列表（支持搜索）
const displayedFruits = computed(() => {
	let fruits = fruitStore.getRankingByType(currentRankType.value)
	return fruits
})
const topThree = computed(() => displayedFruits.value.slice(0, 3))
const restItems = computed(() => displayedFruits.value.slice(3))
// 加载排行榜数据
const loadRankingData = async () => {
	try {
		rankingLoading.value = true
		await fruitStore.fetchRankings(currentRankType.value, 20)

		// 异步加载卖家信息，不阻塞页面显示
		setTimeout(() => {
			// loadSellersInfo()
		}, 100)
	} catch (error) {
		uni.showToast({
			title: '加载排行榜数据失败！',
			duration: 2000,
			icon: 'fail'
		})
	} finally {
		rankingLoading.value = false
	}
}
const switchRankType = async (type: string) => {
	currentRankType.value = type
	await loadRankingData()
}
const goDetail = (id: number) => {
	uni.navigateTo({
		url: `/pages/detail/detail?id=${id}`
	})
}
const setRankType = async (type: string) => {
	if (currentRankType.value === type) return
	currentRankType.value = type
	await loadRankingData()
}
defineExpose({
	setRankType
})
onLoad((options: any) => {
	if (options.key) {
		currentRankType.value = options.key
	}
	loadRankingData()
})
</script>

<style lang="scss">
.rank-nav {
	.nav-content {
		display: flex;
		gap: 30rpx;
		padding: 20rpx;
		view {
			&.active {
				font-weight: bold;
			}
		}
	}
}

.top-one {
	width: 220rpx;
	height: 330rpx;
	border-radius: 15rpx 15rpx 0 0;
	background-image: linear-gradient(
		to bottom right,
		#c49b3e,
		rgba(85, 49, 82, 0.4)
	);
	&:nth-child(1) {
		height: 360rpx; // 冠军更高
		order: 2; // 放到中间
	}

	&:nth-child(2) {
		order: 1; // 第2名放左边
		height: 325rpx;
		background-image: linear-gradient(
			to bottom right,
			#707070,
			rgba(73, 55, 111, 0.4)
		);
		.img-container {
			background-color: #b7bbc2;
			.top-mark {
				background-color: #b7bbc2;
			}
		}
	}

	&:nth-child(3) {
		order: 3; // 第3名放右边
		height: 300rpx;
		background-image: linear-gradient(
			to bottom right,
			#6e435a,
			rgba(65, 37, 85, 0.4)
		);
		.img-container {
			background-color: #e57806;
			.top-mark {
				background-color: #e57806;
			}
		}
	}
	.img-container {
		width: 180rpx;
		height: 180rpx;
		position: relative;
		left: 50%;
		top: -40rpx;
		transform: translateX(-50%);
		border-radius: 15rpx;
		padding: 4rpx;
		background-color: #ffbd2b;
		image {
			position: relative;
			left: 50%;
			transform: translateX(-50%);
			border-radius: 15rpx;
			width: 100%;
			height: 100%;
		}
		.top-mark {
			font-size: small;
			text-align: center;
			align-items: center;
			height: 18%;
			width: 50%;
			font-style: italic;
			font-weight: bold;
			color: #624100;
			background-color: #ffbd2b;
			position: absolute;
			border-radius: 15rpx 0 15rpx 0;
			bottom: 0;
			right: 0;
		}
	}
}
.top-three-content {
	height: 420rpx;
	background-image: url('/static/imgs/rank.jpg');
	background-size: cover;
	margin-bottom: 20rpx;
	display: flex;
	justify-content: space-evenly;
	align-items: flex-end;
	.top-info {
		transform: translateY(-30rpx);
		.top-name {
			font-size: 30rpx;
			margin: 0 10rpx 5rpx 10rpx;
			font-weight: bold;
			display: -webkit-box; /* 将对象作为弹性伸缩盒子模型显示 */
			-webkit-box-orient: vertical; /* 设置子元素的排列方式为垂直 */
			-webkit-line-clamp: 1; /* 限制在1行内显示文本 */
			overflow: hidden;
			text-overflow: ellipsis;
		}
		.top-desc {
			font-size: small;
			margin: 0 10rpx 5rpx 10rpx;
			display: -webkit-box; /* 将对象作为弹性伸缩盒子模型显示 */
			-webkit-box-orient: vertical; /* 设置子元素的排列方式为垂直 */
			-webkit-line-clamp: 1; /* 限制在1行内显示文本 */
			overflow: hidden;
			text-overflow: ellipsis;
		}
		.other-info {
			margin: 0 10rpx 0 10rpx;
			.price {
				color: #832124;
				font-weight: bold;
				font-size: small;
			}
			.indicator-value {
				font-size: small;
				color: #6b4700;
			}
		}
	}
}
.rest-content {
	.normal-item {
		margin-bottom: 20rpx;
		border-radius: 15rpx;
		display: flex;
		align-items: center;
		background-color: #fff;
		.item-main {
			display: flex;
			flex: 1;
			gap: 20rpx;
			.img-container {
				position: relative;
				margin: 15rpx;
				.item-img {
					width: 200rpx;
					height: 200rpx;
					border-radius: 15rpx;
				}
				.rank-badge {
					position: absolute;
					top: 0;
					left: 0;
					height: 25%;
					width: 25%;
					font-style: italic;
					font-weight: bold;
					background-color: #e5f3ef;
					border-radius: 15rpx 0 15rpx 0;
					text-align: center;
				}
			}
			.product-info {
				.product-name {
					font-size: 30rpx;
					display: block;
					font-weight: bold;
					margin-top: 15rpx;
					margin-bottom: 15rpx;
				}
				.product-desc {
					font-size: small;
					display: -webkit-box; /* 将对象作为弹性伸缩盒子模型显示 */
					-webkit-box-orient: vertical; /* 设置子元素的排列方式为垂直 */
					-webkit-line-clamp: 1; /* 限制在1行内显示文本 */
					overflow: hidden;
					text-overflow: ellipsis; /* 使用省略号表示文本溢出 */
					margin-bottom: 5rpx;
				}
				.other-info {
					display: flex;
					justify-content: space-between;
					.price {
						color: #e4393c;
						font-weight: bold;
					}
					.indicator-value {
						font-size: small;
						color: darkgoldenrod;
					}
					.btn {
					}
				}
			}
		}
	}
}
</style>
