<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="个人信息"
			@clickLeft="back"
		/>
		<view class="my-info">
			<form @submit="handleSubmit">
				<view class="avatar-section">
					<view class="avatar-preview">
						<image :src="previewAvatar" mode="aspectFill"></image>
						<view
							v-if="
								form.avatar &&
								form.avatar !== authStore.userInfo?.avatar
							"
							class="avatar-badge"
						>
							新头像
						</view>
						<view class="avatar-actions">
							<view class="upload-btn"> 更改头像 </view>
						</view>
					</view>
				</view>
				<view class="form-grid">
					<view class="form-group">
						<label class="form-label">昵称</label>
						<input
							type="text"
							v-model="form.username"
							class="form-input"
							placeholder="请输入昵称"
						/>
					</view>
					<view class="form-group">
						<label class="form-label">店铺名</label>
						<input
							type="text"
							v-model="form.shopName"
							class="form-input"
							placeholder="请输入店铺名"
						/>
					</view>
					<view class="form-group">
						<label class="form-label">邮箱</label>
						<input
							type="text"
							v-model="form.email"
							class="form-input"
							placeholder="请输入邮箱"
						/>
					</view>
					<view class="form-group">
						<label class="form-label">手机号</label>
						<input
							type="text"
							v-model="form.phone"
							class="form-input"
							placeholder="请输入手机号"
						/>
					</view>
					<view class="form-group">
						<label class="form-label">性别</label>
						<picker
							mode="selector"
							:range="genderOptions"
							:value="genderIndex"
							@change="onGenderChange"
							class="form-input"
						>
							<view class="picker-value">{{
								genderDisplay
							}}</view>
						</picker>
					</view>
					<!-- 生日选择器 -->
					<view class="form-group">
						<label class="form-label">生日</label>
						<picker
							mode="date"
							:value="birthdayValue"
							@change="onBirthdayChange"
							class="form-input"
							start="1900-01-01"
							:end="currentDate"
						>
							<view class="picker-value">{{
								birthdayDisplay
							}}</view>
						</picker>
					</view>
				</view>
				<view class="form-actions">
					<button
						form-type="submit"
						plain
						size="mini"
						class="submit-btn"
					>
						保存修改
					</button>
				</view>
			</form>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { onLoad } from '@dcloudio/uni-app'
const authStore = useAuthStore()
const loading = ref<boolean>(false)
const uploadLoading = ref<boolean>(false)
const fileInput = ref(null)
const form = reactive({
	shopName: '',
	username: '',
	email: '',
	phone: '',
	avatar: '', // 表单中的头像，初始为空
	gender: 0,
	birthYear: 0,
	birthMonth: 0,
	birthDay: 0
})

const genderOptions = ['男', '女', '未知']

// 计算当前性别在选项中的索引（用于 picker 的 value）
const genderIndex = computed(() => {
	return form.gender ?? 0
})

// 显示的性别文字
const genderDisplay = computed(() => {
	const idx = form.gender ?? 0
	return genderOptions[idx] || '未知'
})

// 性别变更事件
const onGenderChange = (e: any) => {
	const idx = e.detail.value
	form.gender = idx // 直接保存索引
}
// 用户头像 - 从 store 获取
const userAvatar = computed(() => {
	return authStore.userInfo?.avatar
})
// 预览头像 - 只在表单中显示，不更新全局
const previewAvatar = computed(() => {
	// 如果表单中有新上传的头像，显示表单头像，否则显示当前用户头像
	return form.avatar || userAvatar.value
})
// 用户名
const userName = computed(() => {
	if (!authStore.isLoggedIn) {
		return '未登录'
	}
	return authStore.userInfo?.username || '用户'
})
// 当前日期（限制最大可选日期为今天）
const currentDate = computed(() => {
	const date = new Date()
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
})

// 生日显示文本（用于右侧展示）
const birthdayDisplay = computed(() => {
	if (form.birthYear && form.birthMonth && form.birthDay) {
		const year = form.birthYear
		const month = String(form.birthMonth).padStart(2, '0')
		const day = String(form.birthDay).padStart(2, '0')
		return `${year}-${month}-${day}`
	}
	return '请选择'
})

// picker 组件需要的 value（格式 YYYY-MM-DD）
const birthdayValue = computed(() => {
	if (form.birthYear && form.birthMonth && form.birthDay) {
		const year = form.birthYear
		const month = String(form.birthMonth).padStart(2, '0')
		const day = String(form.birthDay).padStart(2, '0')
		return `${year}-${month}-${day}`
	}
	return ''
})

// 生日变更事件
const onBirthdayChange = (e: any) => {
	const dateStr = e.detail.value // 格式 "YYYY-MM-DD"
	if (dateStr) {
		const [year, month, day] = dateStr.split('-')
		form.birthYear = parseInt(year)
		form.birthMonth = parseInt(month)
		form.birthDay = parseInt(day)
	}
}
// 处理表单提交
const handleSubmit = async () => {
	if (!authStore.isLoggedIn) {
		alert('请先登录')
		return
	}

	// 验证表单数据
	if (!form.username.trim()) {
		alert('请输入用户名')
		return
	}

	if (!form.phone.trim()) {
		alert('请输入手机号')
		return
	}

	// 邮箱格式验证（可选）
	if (form.email && !isValidEmail(form.email)) {
		alert('邮箱格式不正确')
		return
	}

	loading.value = true

	try {
		// 准备提交数据
		const updateData = {
			id: authStore.userInfo?.id,
			username: form.username.trim(),
			shopName: form.shopName.trim(),
			email: form.email.trim(),
			phone: form.phone.trim(),
			avatar: form.avatar, // 使用表单中的头像（可能是新上传的）
			gender: form.gender,
			birthday:
				form.birthYear && form.birthMonth && form.birthDay
					? `${form.birthYear}-${form.birthMonth
							.toString()
							.padStart(2, '0')}-${form.birthDay
							.toString()
							.padStart(2, '0')}`
					: null
		}

		await authStore.updateUserInfo(updateData)
		uni.showToast({
			title: '更新成功！',
			duration: 2000,
			icon: 'success'
		})
	} catch (error) {
		uni.showToast({
			title: '更新信息失败！',
			duration: 2000,
			icon: 'none'
		})
	} finally {
		loading.value = false
	}
}

// 邮箱验证函数
const isValidEmail = (email: string) => {
	const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
	return emailRegex.test(email)
}
// 从用户信息初始化表单
const initFormFromUserInfo = () => {
	if (authStore.userInfo) {
		console.log('初始化表单数据:', authStore.userInfo)
		form.shopName = authStore.userInfo.shopName || ''
		form.username = authStore.userInfo.username || ''
		form.email = authStore.userInfo.email || ''
		form.phone = authStore.userInfo.phone || ''
		form.avatar = authStore.userInfo.avatar || '' // 初始化表单头像为当前头像
		form.gender = authStore.userInfo.gender || 0

		// 生日 - 解析 LocalDate
		if (authStore.userInfo.birthday) {
			const birthdayStr = authStore.userInfo.birthday
			const [year, month, day] = birthdayStr.split('-')
			form.birthYear = parseInt(year) || 0
			form.birthMonth = parseInt(month) || 0
			form.birthDay = parseInt(day) || 0
		}
	}
}
const back = () => {
	uni.navigateBack()
}
onLoad(() => [initFormFromUserInfo()])
</script>

<style lang="scss">
.avatar-section {
	display: flex;
	flex-direction: column;
	justify-content: space-around;
	gap: 20rpx;
	background-image: url('/static/imgs/avatarBgi2.png');
	background-size: cover;
	width: 100%;
	height: 350rpx;
	text-align: center;
	.avatar-preview {
		image {
			border: 5rpx solid #fff;
			border-radius: 50%;
			width: 170rpx;
			height: 170rpx;
		}
	}
	.avatar-actions {
		.upload-btn {
			display: inline-flex;
			text-align: center;
			align-items: center;
			background-color: #27ba9b;
			color: #fff;
			font-weight: 500;
			padding: 10rpx 20rpx;
			border-radius: 25rpx;
		}
	}
}
.form-grid {
	padding: 20rpx;
	.form-group {
		display: flex;
		justify-content: space-between;
		padding: 30rpx;
		border-bottom: 3rpx solid rgba(0, 0, 0, 0.1);
		.form-input {
			text-align: right;
			color: #666;
		}
	}
}
.form-actions {
	display: flex;
	justify-content: flex-start;
	gap: 15rpx;
	.submit-btn {
		margin: 0 auto;
		color: #27ba9b;
		border-radius: 25rpx;
		font-size: medium;
		border: 3rpx solid #27ba9b;
	}
}
</style>
