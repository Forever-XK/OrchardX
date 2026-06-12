<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="店铺管理"
			@clickLeft="back"
		/>
		<!-- 商品管理区域（仅认证用户显示） -->
		<view v-if="isAuthenticated" class="product-management">
			<uni-notice-bar
				v-if="showSuccessToast"
				show-close
				single
				show-icon
				text="恭喜！您的店铺申请已通过！"
				color="#2979FF"
				background-color="#EAF2FF"
			/>
			<view class="seller-header"></view>

			<view class="seller-basic-info">
				<view class="row-one">
					<view class="avatar-name">
						<image :src="shopData.avatar" mode="aspectFill"></image>
						<view class="seller-name">
							<text>{{
								shopData.shopName ||
								userInfo?.username + '的小店'
							}}</text>
						</view>
					</view>
					<view class="follow-btn" @click="">
						<uni-icons
							type="compose"
							size="25"
							@click="showEditShopModal = true"
						></uni-icons>
					</view>
				</view>
				<view class="row-two">
					<view class="seller-stats"
						>在售商品：{{ products.length }}</view
					>
					<view class="seller-stats">累积销量：{{ totalSales }}</view>
				</view>
				<view class="row-three">
					<view class="slogan">{{
						shopData.slogan || '快来完善你的店铺描述吧！'
					}}</view>
				</view>
			</view>
			<view v-if="filteredProducts.length > 0" class="product-grid">
				<view class="product-card" v-for="product in filteredProducts">
					<SellerFruitCard
						:key="product.id"
						:id="product.id"
						:name="product.name"
						:price="product.price"
						:stock="product.stock"
						:image="product.mainImage"
						:rating="product.rating"
						:tag="product.tag"
						@edit="handleEditProduct"
						@delete="handleDeleteProduct"
					/>
				</view>
			</view>
			<!-- 空状态 -->
			<view v-else class="empty-state">
				<view class="empty-icon"> </view>
				<text class="empty-text">暂无商品，快去添加第一个商品吧！</text>
			</view>
		</view>
		<view v-else class="auth-required-section">
			<view class="auth-card">
				<view class="auth-icon">
					<uni-notice-bar
						showIcon
						text="您需要完成营业执照认证才能使用店铺管理功能"
					></uni-notice-bar>
				</view>
				<view class="auth-features">
					<view class="feature-item">
						<uni-icons
							type="checkbox-filled"
							size="20"
							color="#00aa00"
						></uni-icons>
						<text>上传和销售商品</text>
					</view>
					<view class="feature-item">
						<uni-icons
							type="checkbox-filled"
							size="20"
							color="#00aa00"
						></uni-icons>
						<text>查看销售统计</text>
					</view>
					<view class="feature-item">
						<uni-icons
							type="checkbox-filled"
							size="20"
							color="#00aa00"
						></uni-icons>
						<text>管理商品库存</text>
					</view>
				</view>
				<view class="auth-status">
					<view class="status-item">
						<text class="status-label">用户状态：</text>
						<text
							class="status-value"
							:class="getLicenseStatusClass"
							>{{ getLicenseStatusText }}</text
						>
					</view>
					<view class="status-item">
						<text class="status-label">认证状态：</text>
						<text
							class="status-value"
							:class="getLicenseStatusClass"
							>{{ getLicenseStatusText }}</text
						>
					</view>
					<view v-if="verifyData.rejectReason" class="reject-reason">
						<uni-icons
							type="info"
							size="25"
							color="#c0392b"
						></uni-icons>
						<text>拒绝原因：{{ verifyData.rejectReason }}</text>
					</view>
				</view>

				<!-- 营业执照上传区域 -->
				<view class="license-upload-section">
					<view v-if="uploading" class="upload-loading">
						<uni-icons
							type="spinner-cycle"
							size="25"
							class="spin"
						></uni-icons>
						<text>上传中...</text>
					</view>
					<view v-else-if="licenseImageUrl" class="preview-container">
						<image
							:src="licenseImageUrl"
							mode="aspectFill"
							class="license-preview"
						></image>
						<view class="preview-overlay">
							<button
								class="preview-btn remove-btn"
								@click="removeLicenseImage"
							>
								删除
							</button>
						</view>
					</view>
					<view
						v-else
						class="upload-content"
						@click="chooseLicenseImage"
					>
						<view class="upload-icon">
							<uni-icons
								type="cloud-upload-filled"
								size="40"
								color="#27ba9b"
							></uni-icons>
						</view>
						<view class="upload-text">
							<text class="primary-text">点击上传营业执照</text>
							<text class="secondary-text"
								>支持 JPG、PNG 格式，不超过 5MB</text
							>
						</view>
					</view>
				</view>

				<!-- 提交按钮区域 -->
				<view class="bottom-btn-container">
					<button
						type="primary"
						class="confirm-btn"
						:disabled="
							submitting ||
							verifyData.licenseStatus === 1 ||
							verifyData.licenseStatus === 2
						"
						@click="submitLicense"
					>
						{{ getAuthButtonText }}
					</button>
				</view>
				<text class="auth-tips"
					>认证审核通常需要1-3个工作日，请耐心等待</text
				>
			</view>
		</view>
		<Loading :show="loading" />
	</view>
	<!-- 编辑店铺模态框 -->
	<EditShopModal
		:visible="showEditShopModal"
		:shop-data="shopData"
		@update:visible="showEditShopModal = $event"
		@save="handleSaveShopInfo"
	/>

	<!-- 编辑商品模态框 -->
	<EditProductModal
		:visible="showEditProductModal"
		:product="editingProduct"
		@update:visible="showEditProductModal = $event"
		@save="handleUpdateProduct"
	/>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { uploadImage } from '@/utils/upload'
import { onLoad } from '@dcloudio/uni-app'
import { useAuthStore } from '@/stores/authStore'
import { fruitApi } from '@/apis/fruit'
import { userApi } from '@/apis/user'

const authStore = useAuthStore()

// state
const loading = ref(false)
const showSuccessToast = ref(false)
const previewUrl = ref('')
const showEditShopModal = ref(false)
const showEditProductModal = ref(false)
const editingProduct = ref<any>({
	id: null,
	name: '',
	price: '',
	stock: '',
	detail: ''
})
// 图片上传相关
const licenseImageUrl = ref<string>('') // 上传后返回的永久 URL
const localTempPath = ref<string>('') // 本地临时路径（用于预览，可选）
const uploading = ref(false)
const submitting = ref(false)

const defaultImage =
	'https://fruit-trading-system.oss-cn-beijing.aliyuncs.com/29f5fe22-a883-465d-9140-6323d791b8a4.png'
const verifyData = ref({
	verified: false,
	licenseStatus: 0, // 0-未提交，1-审核中，2-审核通过，3-审核拒绝
	rejectReason: null,
	userStatus: 2 // 0-封禁，1-正常，2-未认证
})
// 编辑表单数据
const editForm = reactive({
	shopName: '',
	slogan: ''
})
// 店铺数据
const shopData = reactive({
	id: -1,
	shopName: '',
	slogan: '',
	avatar: ''
})
// 商品数据
const products = ref<any>([])
const selectedProduct = ref({})
const totalSales = ref(0)

const filteredProducts = computed(() => {
	// 后续可搜索
	return products.value
})
const userInfo = computed(() => {
	return authStore.userInfo
})
const getShopAvatar = computed(() => {
	if (shopData.avatar) {
		return shopData.avatar
	}
	if (userInfo.value && userInfo.value.avatar) {
		return userInfo.value.avatar
	}
	return defaultImage
})
// 认证相关计算属性
const isAuthenticated = computed(() => {
	return (
		verifyData.value.verified ||
		(verifyData.value.userStatus === 1 &&
			verifyData.value.licenseStatus === 2)
	)
})

// method
// 编辑店铺信息
const handleSaveShopInfo = async (data: {
	name: string
	description: string
}) => {
	try {
		const updateData = {
			id: shopData.id,
			shopName: data.name,
			slogan: data.description
		}
		const response = await authStore.updateUserInfo(updateData)
		if (response.success) {
			shopData.shopName = data.name
			shopData.slogan = data.description
			uni.showToast({ title: '更新成功', icon: 'success' })
		} else {
			uni.showToast({ title: '更新失败', icon: 'none' })
		}
	} catch (error) {
		console.error(error)
		uni.showToast({ title: '更新失败', icon: 'none' })
	}
}

// 编辑商品
const handleEditProduct = async (product: any) => {
	try {
		// 获取完整商品信息
		const response = await fruitApi.getFruitDetail(product.id)
		if (response.code === 1 && response.data) {
			editingProduct.value = response.data
			showEditProductModal.value = true
		} else {
			uni.showToast({ title: '获取商品信息失败', icon: 'none' })
		}
	} catch (error) {
		console.error(error)
		uni.showToast({ title: '获取商品信息失败', icon: 'none' })
	}
}

// 更新商品
const handleUpdateProduct = async (updated: any) => {
	try {
		const response = await fruitApi.updateFruit(updated)
		if (response.code === 1) {
			uni.showToast({ title: '更新成功', icon: 'success' })
			await loadProducts() // 刷新列表
		} else {
			uni.showToast({ title: response.msg || '更新失败', icon: 'none' })
		}
	} catch (error) {
		console.error(error)
		uni.showToast({ title: '更新失败', icon: 'none' })
	}
}

// 删除商品
const handleDeleteProduct = async (productId: number) => {
	try {
		const response = await fruitApi.deleteFruit(productId)
		if (response.code === 1) {
			uni.showToast({ title: '删除成功', icon: 'success' })
			await loadProducts()
		} else {
			uni.showToast({ title: response.msg || '删除失败', icon: 'none' })
		}
	} catch (error) {
		console.error(error)
		uni.showToast({ title: '删除失败', icon: 'none' })
	}
}
// 选择营业执照图片
const chooseLicenseImage = async () => {
	if (uploading.value) return

	try {
		// 选择图片
		const res = await new Promise<{ tempFilePaths: string[] }>(
			(resolve, reject) => {
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success: resolve,
					fail: reject
				})
			}
		)

		const tempPath = res.tempFilePaths[0]
		if (!tempPath) return

		// 预览临时图片
		localTempPath.value = tempPath
		licenseImageUrl.value = tempPath // 先用临时路径预览，上传后会替换为真实 URL

		// 立即上传
		uploading.value = true
		const uploadRes = await uploadImage(tempPath)

		if (uploadRes.success && uploadRes.url) {
			licenseImageUrl.value = uploadRes.url // 替换为真实 URL
			uni.showToast({ title: '上传成功', icon: 'success' })
		} else {
			// 上传失败，清除预览
			licenseImageUrl.value = ''
			localTempPath.value = ''
			uni.showToast({
				title: uploadRes.message || '上传失败',
				icon: 'none'
			})
		}
	} catch (error) {
		console.error('选择图片失败', error)
		uni.showToast({ title: '选择图片失败', icon: 'none' })
	} finally {
		uploading.value = false
	}
}

// 删除已上传的图片
const removeLicenseImage = () => {
	licenseImageUrl.value = ''
	localTempPath.value = ''
}

// 提交认证
const submitLicense = async () => {
	if (!licenseImageUrl.value) {
		uni.showToast({ title: '请先上传营业执照照片', icon: 'none' })
		return
	}

	// 如果当前 URL 是临时路径（未成功上传），不允许提交
	if (
		licenseImageUrl.value.startsWith('_doc') ||
		licenseImageUrl.value.startsWith('file://')
	) {
		uni.showToast({ title: '请等待图片上传完成', icon: 'none' })
		return
	}

	submitting.value = true
	try {
		const response = await userApi.updateLicense(licenseImageUrl.value)
		if (response.code === 1) {
			uni.showToast({ title: '提交成功！', icon: 'success' })
			// 刷新认证状态
			await loadVerifyStatus()
			// 清空本地图片
			removeLicenseImage()
		} else {
			throw new Error(response.message || '提交失败')
		}
	} catch (error: any) {
		uni.showToast({ title: error.message || '提交失败', icon: 'none' })
	} finally {
		submitting.value = false
	}
}
const getAuthPrompt = computed(() => {
	const { licenseStatus } = verifyData.value
	switch (licenseStatus) {
		case 0:
			return '请先完成营业执照认证，解锁更多店铺功能'
		case 1:
			return '营业执照审核中，请耐心等待...'
		case 2:
			return '认证成功！可以开始管理您的商品了'
		case 3:
			return '认证未通过，请重新提交营业执照'
		default:
			return '请完成店铺认证'
	}
})
const getAuthButtonText = computed(() => {
	const { licenseStatus } = verifyData.value
	switch (licenseStatus) {
		case 0:
			return '提交'
		case 1:
			return '等待审核'
		case 3:
			return '重新提交'
		default:
			return '提交'
	}
})
const getUserStatusText = computed(() => {
	const { userStatus } = verifyData.value
	switch (userStatus) {
		case 0:
			return '封禁'
		case 1:
			return '正常'
		case 2:
			return '未认证'
		default:
			return '未知'
	}
})
const getUserStatusClass = computed(() => {
	const { userStatus } = verifyData.value
	switch (userStatus) {
		case 0:
			return 'status-banned'
		case 1:
			return 'status-normal'
		case 2:
			return 'status-pending'
		default:
			return ''
	}
})
const getLicenseStatusText = computed(() => {
	const { licenseStatus } = verifyData.value
	switch (licenseStatus) {
		case 0:
			return '未提交'
		case 1:
			return '审核中'
		case 2:
			return '已通过'
		case 3:
			return '已拒绝'
		default:
			return '未知'
	}
})
const getLicenseStatusClass = computed(() => {
	const { licenseStatus } = verifyData.value
	switch (licenseStatus) {
		case 0:
			return 'status-pending'
		case 1:
			return 'status-reviewing'
		case 2:
			return 'status-approved'
		case 3:
			return 'status-rejected'
		default:
			return ''
	}
})
// 加载认证状态
const loadVerifyStatus = async () => {
	try {
		const response = await userApi.getVertifyStatus()
		if (response.code === 1 && response.data) {
			verifyData.value = {
				verified: response.data.verified,
				licenseStatus: response.data.licenseStatus,
				rejectReason: response.data.rejectReason,
				userStatus: response.data.userStatus
			}

			// 检查是否刚刚认证通过（第一次查看）
			const previousStatus = uni.getStorageSync('previousLicenseStatus')
			const currentStatus = response.data.licenseStatus

			if (previousStatus === '1' && currentStatus === 2) {
				showSuccessToast.value = true
			}

			// 保存当前状态
			uni.setStorageSync(
				'previousLicenseStatus',
				currentStatus.toString()
			)
		}
	} catch (error) {
		console.error('获取认证状态失败:', error)
		// 可以在这里添加重试逻辑
	}
}
// 初始化店铺数据
const initShopData = () => {
	if (userInfo.value) {
		shopData.id = userInfo.value.id
		shopData.shopName = userInfo.value.shopName || ''
		shopData.slogan = userInfo.value.slogan || ''
		shopData.avatar = userInfo.value.avatar || ''

		// 初始化编辑表单数据
		editForm.shopName = shopData.shopName
		editForm.slogan = shopData.slogan
	}
}
// 加载商品列表（仅认证用户可加载）
const loadProducts = async () => {
	if (!isAuthenticated.value) {
		products.value = []
		return
	}

	loading.value = true

	try {
		const sellerId = userInfo.value ? userInfo.value.id : null
		if (!sellerId) {
			return
		}

		const response = await fruitApi.getFruitsBySellerId(sellerId)
		if (response.code === 1 && response.data) {
			products.value = Array.isArray(response.data) ? response.data : []

			// 格式化商品数据 - 修复 price 类型问题
			products.value.forEach((product: any) => {
				// 确保 price 是数字类型，然后格式化为两位小数
				const priceNum = Number(product.price)
				product.price = !isNaN(priceNum) ? priceNum.toFixed(2) : '0.00'

				// 确保 rating 和 stock 是数字类型
				product.rating = Number(product.rating) || 0
				product.stock = Number(product.stock) || 0
				product.quality = product.quality || 'good'
				product.tag = getProductTag(product)
				product.mainImage = product.mainImage || defaultImage
			})

			// 计算总销量 - 确保 sales 是数字类型
			totalSales.value = products.value.reduce(
				(sum: number, product: any) => {
					const sales = Number(product.saleCount) || 0
					return sum + sales
				},
				0
			)
		} else {
			products.value = []
		}
	} catch (err) {
		uni.showToast({
			title: '加载商品失败！',
			icon: 'none'
		})
		products.value = []
	} finally {
		loading.value = false
	}
}
const getProductTag = (product: any) => {
	if (product.isHot) return '热销'
	if (product.isNew) return '新品'
	if (product.isDiscount) return '特价'
	if (product.rating >= 4.5) return '爆款'
	return
}

const back = () => {
	uni.navigateBack()
}
watch(isAuthenticated, async (newVal: boolean) => {
	if (newVal) {
		// 认证通过后加载商品列表
		await loadProducts()
	}
})
onLoad(() => {
	initShopData()
	loadVerifyStatus()
	if (isAuthenticated.value) {
		loadProducts()
	}
})
</script>

<style lang="scss" scope>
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
.product-grid {
	display: flex;
	flex-wrap: wrap;
	padding: 20rpx;
}

.product-card {
	width: 50%;
	box-sizing: border-box;
	padding: 10rpx;
}
.auth-required-section {
	.auth-status {
		background: #f8f9fa;
		border-radius: 15px;
		padding: 20rpx;
		margin: 20rpx;
		.status-item {
			margin-bottom: 10rpx;
			&:last-child {
				margin-bottom: 0;
			}
			.status-label {
				color: #666;
				font-size: 30rpx;
			}
			.status-value {
				font-weight: 600;
			}
			.status-value.status-pending {
				color: #ff9500;
			}

			.status-value.status-reviewing {
				color: #3498db;
			}

			.status-value.status-approved {
				color: #27ba9b;
			}

			.status-value.status-rejected {
				color: #e74c3c;
			}
		}
		.reject-reason {
			display: flex;
			align-items: center;
			padding: 10rpx;
			background: rgba(231, 76, 60, 0.1);
			color: #c0392b;
			border-radius: 15rpx;
		}
	}
	.auth-features {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		background: #f8f9fa;
		border-radius: 15px;
		padding: 20rpx;
		margin: 20rpx;
		.feature-item {
			display: flex;
			align-items: center;
			gap: 10rpx;
		}
	}
	.bottom-btn-container {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		padding: 20rpx 30rpx;
		background-color: #fff;
		box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
		z-index: 100;
		.confirm-btn {
			background: linear-gradient(135deg, #ff9500 0%, #ff6b00 100%);
			color: #fff;
			border-radius: 44rpx;
			height: 88rpx;
			line-height: 88rpx;
			font-size: 32rpx;
			border: none;
			&::after {
				border: none;
			}
		}
	}
	.auth-tips {
		color: #666;
		font-size: small;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-top: 20rpx;
	}
}
.license-upload-section {
	margin: 30rpx;
	background: #f8f9fa;
	border-radius: 20rpx;
	overflow: hidden;

	.upload-loading {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 60rpx 20rpx;
		background: #f0f0f0;
		.spin {
			animation: spin 1s linear infinite;
		}
	}

	.upload-content {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 60rpx 20rpx;
		background: #f0f0f0;
		border: 2rpx dashed #ccc;
		border-radius: 20rpx;
		margin: 20rpx;
		cursor: pointer;
		transition: all 0.3s;
		&:active {
			background: #e0e0e0;
		}
		.upload-icon {
			margin-bottom: 20rpx;
		}
		.upload-text {
			text-align: center;
			.primary-text {
				display: block;
				font-size: 30rpx;
				color: #333;
				margin-bottom: 10rpx;
			}
			.secondary-text {
				display: block;
				font-size: 24rpx;
				color: #999;
			}
		}
	}

	.preview-container {
		position: relative;
		margin: 20rpx;
		border-radius: 20rpx;
		overflow: hidden;
		.license-preview {
			width: 100%;
			height: 300rpx;
			display: block;
		}
		.preview-overlay {
			position: absolute;
			bottom: 0;
			left: 0;
			right: 0;
			background: rgba(0, 0, 0, 0.6);
			padding: 20rpx;
			text-align: center;
			.remove-btn {
				background: #e74c3c;
				color: white;
				border: none;
				border-radius: 30rpx;
				padding: 10rpx 30rpx;
				font-size: 28rpx;
				&::after {
					border: none;
				}
			}
		}
	}
}
.product-management {
	.empty-state {
		text-align: center;
		padding: 180rpx 60rpx;
		margin-top: 20rpx;
	}
}
@keyframes spin {
	from {
		transform: rotate(0deg);
	}
	to {
		transform: rotate(360deg);
	}
}
</style>
