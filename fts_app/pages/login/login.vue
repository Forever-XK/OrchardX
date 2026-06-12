<template>
	<view class="main">
		<view class="welcome"> </view>
		<view class="form-section">
			<view class="login-form">
				<form class="form-content">
					<view class="form-group">
						<view class="text">
							<uni-icons type="contact" size="25"></uni-icons>
							<label class="form-label">用户名/手机号</label>
						</view>
						<input
							type="text"
							v-model="formData.username"
							class="form-input"
							placeholder="请输入用户名/手机号"
						/>
					</view>
					<view class="form-group">
						<view class="text">
							<uni-icons type="locked" size="25"></uni-icons>
							<label class="form-label">密码</label>
						</view>
						<input
							type="password"
							v-model="formData.password"
							class="form-input"
							placeholder="请输入密码"
						/>
					</view>
				</form>
				<view class="check-box">
					<checkbox-group>
						<label>
							<checkbox
								value="cb"
								:checked="agree"
								style="transform: scale(0.7)"
							/>已阅读并同意《用户服务协议》
						</label>
					</checkbox-group>
				</view>
				<button @click="handleLogin" class="login-btn">立即登录</button>
			</view>
			<view class="actions">
				<text @click="goToRegister">立即注册</text>
				<text>忘记密码</text>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useAuthStore } from '../../stores/authStore'
const authStore = useAuthStore()
const loading = ref(false)
const agree = ref(true)
const formData = reactive({
	username: '',
	password: ''
})
const handleLogin = async () => {
	if (!formData.username || !formData.password) {
		uni.showToast({
			title: '请填写用户名和密码',
			icon: 'none'
		})
		return
	}
	if (!agree.value) {
		uni.showToast({
			title: '请同意《用户服务协议》',
			icon: 'none'
		})
		return
	}

	loading.value = true

	try {
		const loginData = {
			account: formData.username,
			password: formData.password
		}

		const result = await authStore.login(loginData)

		if (result.success) {
			console.log('用户登录成功:', result.data)
			// const redirect = router.currentRoute.value.query.redirect as string
			// router.push(redirect || '/home')
			uni.switchTab({
				url: '/pages/index/index'
			})
		} else {
			uni.showToast({
				title: `${result.msg || '登录失败'}`,
				icon: 'none'
			})
		}
	} catch (error: any) {
		uni.showToast({
			title: `登录失败`,
			icon: 'none'
		})
	} finally {
		loading.value = false
	}
}
const goToRegister = () => {
	uni.navigateTo({
		url: '/pages/register/register'
	})
}
</script>

<style lang="scss" scoped>
.main {
	position: relative;
	height: 100vh;
	background-color: #fff;
}
.welcome {
	background-image: url('/static/imgs/login.png');
	width: 100%;
	height: 500rpx;
	background-size: cover;
}
.form-section {
	position: absolute;
	top: 480rpx;
	left: 0;
	right: 0;
	padding: 40rpx 50rpx;
	display: flex;
	flex-direction: column;
	justify-content: center;
	border-radius: 20rpx 20rpx 0 0;
	background-color: #fff;
}
.form-group {
	padding: 20rpx 0;
	border-bottom: 3rpx solid rgba(0, 0, 0, 0.1);
	.text {
		display: flex;
		gap: 10rpx;
		margin-bottom: 20rpx;
		.form-label {
			display: flex;
			align-items: center;
		}
	}
	.form-input {
		color: #666;
	}
}
.check-box {
	margin: 20rpx 0;
	label {
		font-size: small;
	}
}
.login-btn {
	width: 100%;
	padding: 16rpx;
	background: linear-gradient(135deg, #5eb69c 0%, #34ad54 100%);
	color: white;
	border: none;
	border-radius: 25rpx;
	font-size: 30rpx;
	font-weight: 600;
	display: flex;
	align-items: center;
	justify-content: center;
	margin-bottom: 20rpx;
}
.actions {
	display: flex;
	justify-content: space-between;
	color: #666;
	font-size: small;
}
</style>
