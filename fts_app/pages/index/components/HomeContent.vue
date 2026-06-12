<template>
	<!-- <AppHeader /> -->
	<view>
		<view class="uni-margin-wrap">
			<swiper
				indicator-dots
				autoplay
				circular
				interval="4000"
				class="swiper"
			>
				<swiper-item>
					<image
						src="../../../static/imgs/banner3.png"
						alt="banner3"
						class="swiper-item"
						mode="aspectFill"
					/>
				</swiper-item>
				<swiper-item>
					<image
						src="../../../static/imgs/banner2.png"
						alt="banner2"
						class="swiper-item"
						mode="aspectFill"
					/>
				</swiper-item>
				<swiper-item>
					<image
						src="../../../static/imgs/banner1.jpg"
						alt="banner1"
						class="swiper-item"
						mode="aspectFill"
					/>
				</swiper-item>
			</swiper>
		</view>
		<view class="goods">
			<view class="title">
				<view class="left">
					<text>评分最高</text>
				</view>
				<view class="right">
					<uni-icons
						type="arrow-right"
						size="15"
						@click="goToRank('rating')"
						>查看全部</uni-icons
					>
				</view>
			</view>
			<view class="bd">
				<view class="items">
					<view
						v-for="item in topRatedProducts"
						:key="item.id"
						class="item"
					>
						<FruitCard
							:id="item.id"
							:name="item.name"
							:image="item.image"
							:price="item.price"
							:rating="item.rating"
							:tag="item.tag"
							:stock="item.stock"
						/>
					</view>
				</view>
			</view>
		</view>
		<view class="goods">
			<view class="title">
				<view class="left">
					<text>销量最高</text>
				</view>
				<view class="right">
					<uni-icons
						type="arrow-right"
						size="15"
						@click="goToRank('sale')"
						>查看全部</uni-icons
					>
				</view>
			</view>
			<view class="bd">
				<view class="items">
					<view
						v-for="item in bestSellingProducts"
						:key="item.id"
						class="item"
					>
						<FruitCard
							:id="item.id"
							:name="item.name"
							:image="item.image"
							:price="item.price"
							:rating="item.rating"
							:tag="item.tag"
							:stock="item.stock"
						/>
					</view>
				</view>
			</view>
		</view>
		<view class="goods">
			<view class="title">
				<view class="left">
					<text>新品上市</text>
				</view>
				<view class="right">
					<uni-icons
						type="arrow-right"
						size="15"
						@click="goToRank('latest')"
						>查看全部</uni-icons
					>
				</view>
			</view>
			<view class="bd">
				<view class="items">
					<view
						v-for="item in newProducts"
						:key="item.id"
						class="item"
					>
						<FruitCard
							:id="item.id"
							:name="item.name"
							:image="item.image"
							:price="item.price"
							:rating="item.rating"
							:tag="item.tag"
							:stock="item.stock"
						/>
					</view>
				</view>
			</view>
		</view>
		<view class="goods">
			<view class="title">
				<view class="left">
					<text>猜你喜欢</text>
				</view>
				<view class="right">
					<uni-icons type="arrow-right" size="15">查看全部</uni-icons>
				</view>
			</view>
			<view class="bd">
				<view class="items">
					<view
						v-for="item in guessProducts"
						:key="item.id"
						class="item"
					>
						<FruitCard
							:id="item.id"
							:name="item.name"
							:image="item.image"
							:price="item.price"
							:rating="item.rating"
							:tag="item.tag"
							:stock="item.stock"
						/>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useFruitStore } from '@/stores/fruitStore'
import { onLoad } from '@dcloudio/uni-app'
import { useCartStore } from '@/stores/cartStore'
const cartStore = useCartStore()
const fruitStore = useFruitStore()
const topRatedProducts = ref<any[]>([])
const bestSellingProducts = ref<any[]>([])
const newProducts = ref<any[]>([])
const guessProducts = ref<any[]>([])

const loading = ref(false)
const getDefaultTag = (type: string) => {
	if (type === 'rating') return '高分'
	if (type === 'sale') return '热销'
	if (type === 'latest') return '最新'
	return '推荐'
}
const fetchTopProducts = async (type: string) => {
	try {
		loading.value = true
		// 从排行榜获取评分最高的商品
		let response = null
		if (type !== 'guess') response = await fruitStore.fetchRankings(type, 4)
		else response = await fruitStore.getRecommendFruit(4)
		if (response.code === 1 && response.data) {
			const defaultTag = getDefaultTag(type)
			const filtered = response.data.map((item: any) => ({
				id: item.id,
				name: item.name,
				price: item.price,
				stock: item.stock,
				image:
					item.mainImage ||
					'https://fruit-trading-system.oss-cn-beijing.aliyuncs.com/29f5fe22-a883-465d-9140-6323d791b8a4.png',
				rating: item.rating || 0,
				tag: item.tag || defaultTag,
				sellerId: item.sellerId
			}))
			switch (type) {
				case 'rating':
					topRatedProducts.value = filtered
					break
				case 'sale':
					bestSellingProducts.value = filtered
					break
				case 'latest':
					newProducts.value = filtered
					break
				default:
					guessProducts.value = filtered
			}
		}
	} catch (error) {
		console.error('获取商品失败:', error)
		switch (type) {
			case 'rating':
				topRatedProducts.value = []
				break
			case 'sale':
				bestSellingProducts.value = []
				break
			case 'latest':
				newProducts.value = []
				break
			default:
				guessProducts.value = []
		}
	} finally {
		loading.value = false
	}
}
const refreshData = async () => {
	await fetchTopProducts('rating')
	await fetchTopProducts('sale')
	await fetchTopProducts('latest')
	await fetchTopProducts('guess')
}
const goToRank = (key: string) => {
	uni.$emit('switchToRank', { key })
}
defineExpose({ refreshData })
onLoad(() => {
	fetchTopProducts('rating')
	fetchTopProducts('sale')
	fetchTopProducts('latest')
	fetchTopProducts('guess')
})
</script>

<style lang="scss">
.uni-margin-wrap {
	position: relative;
	height: 300rpx;
	width: 100%;
}
.swiper {
	height: 100%;
	width: 100%;
	image {
		height: 100%;
		width: 100%;
	}
}
.goods {
	margin: 0 15rpx;
}
.title {
	display: flex;
	margin-top: 40rpx;
	margin-bottom: 30rpx;
}
.left {
	font-size: large;
	font-weight: 700;
}
.right {
	position: absolute;
	right: 40rpx;
}
.items {
	width: 100%;
	display: flex;
	flex-wrap: wrap;
	/* 如果要去掉左右间距缝隙，可以加上：
	  justify-content: space-between; 
	  */
}
.item {
	width: 50%; // 两列
	box-sizing: border-box;
	padding: 10rpx; // 内边距控制间距
}
</style>
