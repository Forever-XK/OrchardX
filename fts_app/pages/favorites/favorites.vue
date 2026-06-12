<template>
	<view class="items-content">
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			@clickLeft="back"
			title="收藏"
		/>
		<view class="content">
			<view
				v-for="(item, _) in favorites"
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
					</view>
					<view class="product-info">
						<text class="product-name">{{ item.name }}</text>
						<text class="product-desc">{{ item.detail }}</text>
						<view class="other-info">
							<view class="price">￥{{ item.price }}</view>
							<view class="btns">
								<view @click.stop>
									<uni-icons
										type="trash"
										size="25"
										color="#86140B"
										@click="removeFavorite(item.id)"
									></uni-icons>
								</view>
								<view @click.stop>
								<uni-icons
									type="plus-filled"
									size="25"
									color="#91E0CC;"
									@click="addToCart(item)"
								></uni-icons>
								</view>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { favoriteApi } from '@/apis/favorite'
import type { FavoriteItem } from '@/types/favoriteType'
import { useCartStore } from '@/stores/cartStore'
import { useAuthStore } from '@/stores/authStore'
const cartStore = useCartStore()
const authStore = useAuthStore()

// 响应式数据
const favorites = ref<FavoriteItem[]>([])
const loading = ref(false)
const goDetail = (productId: number) => {
	uni.navigateTo({
		url: `/pages/detail/detail?id=${productId}`
	})
}
const loadFavorites = async () => {
	try {
		loading.value = true
		const response = await favoriteApi.getFavoriteList()

		favorites.value = response.data
	} catch (error) {
		uni.showToast({
			title: '加载数据失败！',
			icon: 'none'
		})
	} finally {
		loading.value = false
	}
}
// 取消收藏
const removeFavorite = async (fruitId: number) => {
	try {
		const response = await favoriteApi.removeFavorite(fruitId)
		// 从列表中移除
		if (response.code === 1) {
			favorites.value = favorites.value.filter(
				(item) => item.id !== fruitId
			)
		}
	} catch (error) {
		uni.showToast({
			title: '取消收藏失败！',
			icon: 'none'
		})
	}
}
const addToCart = async (fruit:any) => {
	if (!fruit.stock || fruit.stock <= 0) {
		uni.showToast({
			title: '库存不足！',
			icon: 'none'
		})
		return
	}
	try {
		const addToCartData = {
			userId: authStore.userInfo!.id,
			productId: fruit.id,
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
const back = () => {
	uni.switchTab({
		url: '/pages/my/my'
	})
}

onLoad(() => {
	loadFavorites()
})
</script>

<style lang="scss">
.content {
	padding: 20rpx;
}
.items-content {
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
				margin: 15rpx;
				.item-img {
					width: 200rpx;
					height: 200rpx;
					border-radius: 15rpx;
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
					margin-bottom: 20rpx;
				}
				.other-info {
					display: flex;
					justify-content: space-between;
					.price {
						color: #e4393c;
						font-weight: bold;
					}
					.btns {
						display: flex;
						gap: 20rpx;
					}
				}
			}
		}
	}
}
</style>
