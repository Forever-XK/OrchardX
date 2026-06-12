<template>
	<view class="container">
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="店铺"
			@clickLeft="back"
		/>

		<view class="seller-header"></view>

		<view class="seller-basic-info">
			<view class="row-one">
				<view class="avatar-name">
					<image :src="seller.avatar" mode="aspectFill"></image>
					<view class="seller-name">
						<text>{{
							seller.shopName || seller.username + '的小店'
						}}</text>
					</view>
				</view>
				<view class="follow-btn" @click="toggleFollow">
					<uni-icons 
					:type="isFollowing ? 'heart-filled' : 'heart'" 
					size="25"
					:color="isFollowing ? '#e4393c' : '#333'"
					>
					</uni-icons>
					{{
						followLoading
							? '处理中...'
							: isFollowing
							? '已关注'
							: '加关注'
					}}
				</view>
			</view>
			<view class="row-two">
				<view class="seller-stats">在售商品：{{ totalProducts }}</view>
				<view class="phone">
					<uni-icons type="phone" size="15">{{
						seller.phone
					}}</uni-icons>
				</view>
			</view>
			<view class="row-three">
				<view class="slogan">{{ seller.slogan }}</view>
			</view>
		</view>

		<view class="items">
			<view v-for="item in allProducts" :key="item.id" class="item">
				<FruitCard
					v-bind="item"
					:image="item.mainImage"
					:price="Number(item.price)"
				/>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { userApi } from '@/apis/user'
import { followApi } from '@/apis/follow'
import { fruitApi } from '../../apis/fruit'
import { onLoad } from '@dcloudio/uni-app'
const sellerId = ref<number>(-1)
// 状态
const isFollowing = ref(false)
const followLoading = ref(false)
const productsLoading = ref(false)
const sellerLoading = ref(false)
const followIcon = ref('star')
// 商品数据
const allProducts = ref<
	Array<{
		id: number
		name: string
		price: string
		mainImage: string
		tag: string
		rating: number
		stock: number
	}>
>([])
// 卖家数据
const seller = reactive({
	id: null as number | null,
	username: '',
	shopName: '',
	avatar: '',
	phone: '',
	slogan: ''
})
// 计算总商品数
const totalProducts = computed(() => allProducts.value.length)
// 获取卖家信息
const fetchSellerInfo = async () => {
	if (!sellerId.value) {
		uni.showToast({
			title: '卖家不存在！',
			icon: 'none'
		})
		return
	}

	sellerLoading.value = true
	try {
		const response = await userApi.getUserInfoById(sellerId.value)
		const userData = response.data
		Object.assign(seller, {
			id: userData.id,
			username: userData.username,
			shopName: userData.shopName,
			avatar: userData.avatar,
			phone: userData.phone,
			slogan: userData.slogan
		})
	} catch (error) {
		uni.showToast({
			title: '获取商家信息失败！',
			icon: 'none'
		})
	} finally {
		sellerLoading.value = false
	}
}
// 获取商品列表
const fetchProducts = async () => {
	console.log('start')
	if (!sellerId.value) return

	productsLoading.value = true
	try {
		const response = await fruitApi.getFruitsBySellerId(sellerId.value)

		if (response.code === 1 && response.data) {
			allProducts.value = response.data.map((fruit: any) => ({
				id: fruit.id,
				name: fruit.name,
				price: fruit.price?.toFixed(2) || '0.00',
				mainImage: fruit.mainImage,
				tag: fruit.tag,
				rating: fruit.rating || 0,
				stock: fruit.stock || 0
			}))
		} else {
			allProducts.value = []
		}
	} catch (error) {
		uni.showToast({
			title: '加载商品失败！',
			icon: 'none'
		})
		allProducts.value = []
	} finally {
		productsLoading.value = false
	}
}
// 检查关注状态
const checkFollowStatus = async () => {
  if (!sellerId.value) return;
  try {
    const response = await followApi.checkFollow(sellerId.value);
    if (response.code === 1) {
      isFollowing.value = response.data;
    }
  } catch (error) {
    console.error("检查关注状态失败:", error);
  }
};
// 切换关注状态
const toggleFollow = async () => {
	if (!sellerId.value) return

	followLoading.value = true
	try {
		if (isFollowing.value) {
			const response = await followApi.removeFollow(sellerId.value)
			if (response.code === 1) {
				isFollowing.value = false
			} else {
				uni.showToast({
					title: '取消关注失败！',
					icon: 'none'
				})
			}
		} else {
			const response = await followApi.addFollow(sellerId.value)
			if (response.code === 1) {
				isFollowing.value = true
			} else {
				uni.showToast({
					title: '关注失败！',
					icon: 'none'
				})
			}
		}
	} catch (error) {
		uni.showToast({
			title: `操作失败！`,
			icon: 'none'
		})
	} finally {
		followLoading.value = false
	}
}
const back = () => {
	uni.navigateBack()
}
onLoad((options: any) => {
	const id = options.sellerId
	if (id) {
		sellerId.value = id
	}
	fetchSellerInfo()
	fetchProducts()
	checkFollowStatus();

})
</script>

<style lang="scss" scope>
/* 导航栏高度通常是 44px */
$nav-height: 44px;

.seller-header {
	width: 100%;
	height: 300rpx; // 稍微调小一点背景高度
	background-image: url('/static/imgs/lemon.png');
	background-size: cover;
}

.seller-basic-info {
	/* 核心吸顶代码 */
	position: sticky;
	/* top 值 = 导航栏高度 + 状态栏高度 */
	/* 在 uni-app 中，--status-bar-height 是系统状态栏高度变量 */
	top: calc(#{$nav-height} + var(--status-bar-height));
	z-index: 99; // 确保在商品列表上方

	background-color: #fff;
	border-radius: 15rpx;
	box-shadow: 0 10rpx 20rpx rgba(0, 0, 0, 0.1);
	width: 690rpx;
	padding: 20rpx;

	margin: -60rpx auto 0;
	box-sizing: border-box;

	.row-one {
		display: flex;
		justify-content: space-between;
		margin-bottom: 20rpx;
		.avatar-name {
			display: flex;
			gap: 20rpx;
			image {
				border: 5rpx solid #27ba9b;
				border-radius: 50%;
				width: 100rpx;
				height: 100rpx;
			}
			.seller-name {
				font-size: 32rpx;
				font-weight: bold;
				display: flex;
				align-items: center;
			}
		}
		.follow-btn {
			display: flex;
			align-items: center;
		}
	}

	.row-two {
		display: flex;
		gap: 100rpx;
		margin-bottom: 20rpx;
	}
	.row-three {
		.slogan {
			font-style: italic;
			color: #666;
		}
	}
}

.items {
	display: flex;
	flex-wrap: wrap;
	padding: 20rpx;
}

.item {
	width: 50%;
	box-sizing: border-box;
	padding: 10rpx;
}
</style>
