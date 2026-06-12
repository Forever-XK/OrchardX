<template>
	<view class="container">
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			:title="editingAddress ? '编辑地址' : '新增收货地址'"
			@clickLeft="back"
		/>
		<uni-forms
			ref="baseForm"
			:modelValue="formData"
			label-position="top"
			class="form-content"
		>
			<uni-forms-item label="收货人" required>
				<uni-easyinput
					v-model="formData.receiverName"
					placeholder="请输入收货人姓名"
				/>
			</uni-forms-item>
			<uni-forms-item label="手机号" required>
				<uni-easyinput
					v-model="formData.receiverPhone"
					placeholder="请输入收货人手机号"
				/>
			</uni-forms-item>
			<uni-forms-item label="所在地" required>
				<view class="region-selector" @click="showRegionPicker">
					<text :class="{ placeholder: !formData.region }">
						{{ formData.region || '请选择省/市/区' }}
					</text>
					<uni-icons type="arrowright" size="16" color="#999" />
				</view>
			</uni-forms-item>
			<uni-forms-item label="详细地址" required>
				<uni-easyinput
					v-model="formData.detailAddress"
					placeholder="请输入详细地址"
				/>
			</uni-forms-item>
			<uni-forms-item label="标签">
				<uni-data-checkbox v-model="formData.tag" :localdata="tags" />
			</uni-forms-item>
		</uni-forms>
		<!-- 底部固定按钮 -->
		<view class="bottom-btn-container">
			<button type="primary" class="confirm-btn" @click="submitAddress">
				确认
			</button>
		</view>

		<!-- 三级联动选择器弹窗 -->
		<view
			v-if="pickerVisible"
			class="picker-mask"
			@click="hideRegionPicker"
		>
			<view class="picker-container" @click.stop>
				<view class="picker-header">
					<text class="cancel" @click="hideRegionPicker">取消</text>
					<text class="confirm" @click="confirmRegion">确定</text>
				</view>
				<picker-view
					:value="pickerIndex"
					@change="onPickerChange"
					class="picker-view"
					indicator-style="height: 40px;"
				>
					<picker-view-column>
						<view
							class="picker-item"
							v-for="(item, index) in provinceList"
							:key="index"
						>
							{{ item.name }}
						</view>
					</picker-view-column>
					<picker-view-column>
						<view
							class="picker-item"
							v-for="(item, index) in cityList"
							:key="index"
						>
							{{ item.name }}
						</view>
					</picker-view-column>
					<picker-view-column>
						<view
							class="picker-item"
							v-for="(item, index) in areaList"
							:key="index"
						>
							{{ item }}
						</view>
					</picker-view-column>
				</picker-view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getGlobalUserId } from '../../utils/globalUserId'
import provinceData from '@/area.ts' // 省市区数据
import { AddressDTO } from '../../types/addressType'
import { onLoad } from '@dcloudio/uni-app'
import { useAddressStore } from '@/stores/addressStore'
import { addressApi } from '@/apis/address'

const addressStore = useAddressStore()
const editingAddress = ref<boolean>(false)
const userId = getGlobalUserId()

// 表单数据
const formData = reactive({
	userId: userId!,
	id: null as number | null,
	receiverName: '',
	receiverPhone: '',
	region: '',
	detailAddress: '',
	isDefault: false,
	tag: ''
})

const tags = [
	{ text: '家', value: '家' },
	{ text: '公司', value: '公司' },
	{ text: '学校', value: '学校' }
]

// 三级联动数据
type ProvinceItem = { name: string; city: CityItem[] }
type CityItem = { name: string; area: string[] }

const provinceList = ref<ProvinceItem[]>([]) // 所有省份
const cityList = ref<CityItem[]>([]) // 当前省下的城市
const areaList = ref<string[]>([]) // 当前市下的区县

const pickerVisible = ref(false) // 选择器弹窗显示
const pickerIndex = ref<number[]>([0, 0, 0]) // 当前选中的索引 [省, 市, 区]

// 临时存储用户选中的索引（确认后才赋值给 formData.region）
let tempProvinceIdx = 0
let tempCityIdx = 0
let tempAreaIdx = 0

// 初始化省市区数据
const initRegionData = () => {
	provinceList.value = provinceData as ProvinceItem[]
	if (provinceList.value.length > 0) {
		updateCityList(0)
		if (cityList.value.length > 0) {
			updateAreaList(0)
		}
	}
}

// 根据省份索引更新城市列表
const updateCityList = (provinceIdx: number) => {
	const province = provinceList.value[provinceIdx]
	cityList.value = province ? province.city : []
	if (cityList.value.length === 0) {
		areaList.value = []
		return
	}
	// 默认选择第一个城市
	updateAreaList(0)
}

// 根据城市索引更新区县列表
const updateAreaList = (cityIdx: number) => {
	const city = cityList.value[cityIdx]
	areaList.value = city ? city.area : []
}

// 打开选择器
const showRegionPicker = () => {
	// 根据当前 formData.region 设置默认选中索引
	if (formData.region) {
		// 解析已有的地区字符串：省/市/区
		const parts = formData.region.split(' ') // 假设存储格式为 "省 市 区"
		if (parts.length === 3) {
			const provinceName = parts[0]
			const cityName = parts[1]
			const areaName = parts[2]

			const provinceIdx = provinceList.value.findIndex(
				(p) => p.name === provinceName
			)
			if (provinceIdx !== -1) {
				tempProvinceIdx = provinceIdx
				updateCityList(provinceIdx)
				const cityIdx = cityList.value.findIndex(
					(c) => c.name === cityName
				)
				if (cityIdx !== -1) {
					tempCityIdx = cityIdx
					updateAreaList(cityIdx)
					const areaIdx = areaList.value.findIndex(
						(a) => a === areaName
					)
					tempAreaIdx = areaIdx !== -1 ? areaIdx : 0
				} else {
					tempCityIdx = 0
					tempAreaIdx = 0
				}
			} else {
				resetTempIndices()
			}
		} else {
			resetTempIndices()
		}
	} else {
		resetTempIndices()
	}
	pickerIndex.value = [tempProvinceIdx, tempCityIdx, tempAreaIdx]
	pickerVisible.value = true
}

const resetTempIndices = () => {
	tempProvinceIdx = 0
	tempCityIdx = 0
	tempAreaIdx = 0
	updateCityList(0)
	if (cityList.value.length) {
		updateAreaList(0)
	}
}

// 选择器滚动事件
const onPickerChange = (e: any) => {
	const [provinceIdx, cityIdx, areaIdx] = e.detail.value
	tempProvinceIdx = provinceIdx
	tempCityIdx = cityIdx
	tempAreaIdx = areaIdx

	// 当省份变化时，更新城市列表和区县列表
	const needUpdateCity = provinceIdx !== pickerIndex.value[0]
	const needUpdateArea = cityIdx !== pickerIndex.value[1] || needUpdateCity

	if (needUpdateCity) {
		updateCityList(provinceIdx)
		// 城市列表更新后，重置城市选中为第一个，区县也需要重置
		tempCityIdx = 0
		updateAreaList(0)
		tempAreaIdx = 0
		// 同步pickerIndex显示
		pickerIndex.value = [provinceIdx, 0, 0]
	} else if (needUpdateArea) {
		updateAreaList(cityIdx)
		tempAreaIdx = 0
		pickerIndex.value = [provinceIdx, cityIdx, 0]
	} else {
		pickerIndex.value = [provinceIdx, cityIdx, areaIdx]
	}
}

// 确认选择
const confirmRegion = () => {
	const province = provinceList.value[tempProvinceIdx]?.name || ''
	const city = cityList.value[tempCityIdx]?.name || ''
	const area = areaList.value[tempAreaIdx] || ''
	if (province && city && area) {
		formData.region = `${province} ${city} ${area}`
	} else {
		uni.showToast({ title: '请完整选择省市区', icon: 'none' })
	}
	hideRegionPicker()
}

// 隐藏选择器
const hideRegionPicker = () => {
	pickerVisible.value = false
}
// 保存地址（新增或更新）
const submitAddress = async () => {
	// 简单表单验证
	if (!formData.receiverName.trim()) {
		uni.showToast({ title: '请填写收货人姓名', icon: 'none' })
		return
	}
	if (!formData.receiverPhone.trim()) {
		uni.showToast({ title: '请填写手机号', icon: 'none' })
		return
	}
	// 简单手机号格式校验
	const phoneReg = /^1[3-9]\d{9}$/
	if (!phoneReg.test(formData.receiverPhone)) {
		uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
		return
	}
	if (!formData.region) {
		uni.showToast({ title: '请选择所在地', icon: 'none' })
		return
	}
	if (!formData.detailAddress.trim()) {
		uni.showToast({ title: '请填写详细地址', icon: 'none' })
		return
	}
	const regionParts = formData.region.split(' ') // 使用空格分隔
	const province = regionParts[0] || ''
	const city = regionParts[1] || ''
	const district = regionParts[2] || ''
	try {
		if (editingAddress.value && formData.id) {
			const updateData = {
				id: formData.id,
				userId: userId!,
				name: formData.receiverName,
				phone: formData.receiverPhone,
				province,
				city,
				district,
				region:formData.region,
				detail: formData.detailAddress,
				tag: formData.tag,
				isDefault: formData.isDefault
			}
			console.log(formData.isDefault)
			await addressStore.updateAddress(updateData)
			uni.showToast({ title: '更新成功', icon: 'success' })
		} else {
			const addData = {
				userId: userId!,
				name: formData.receiverName,
				phone: formData.receiverPhone,
				province,
				city,
				district,
				region:formData.region,
				detail: formData.detailAddress,
				tag: formData.tag,
				isDefault: addressStore.addressList.length ? true : false
			}
			await addressStore.addAddress(addData)
			uni.showToast({ title: '添加成功', icon: 'success' })
		}
		setTimeout(() => {
			uni.navigateBack()
		}, 1500)
	} catch (error) {
		uni.showToast({ title: '操作失败', icon: 'none' })
	}
}
// 加载地址用于编辑
const loadAddress = async (id: number) => {
	try {
		const response = await addressApi.getAddressById(id)
		const addressInfo = response.data
		console.log(addressInfo)
		formData.id = addressInfo.id || null
		formData.receiverName = addressInfo.receiverName
		formData.receiverPhone = addressInfo.receiverPhone
		// 后端返回的 province, city, district 字段，假设存在
		if (addressInfo.province && addressInfo.city && addressInfo.district) {
			formData.region = `${addressInfo.province} ${addressInfo.city} ${addressInfo.district}`
		}
		formData.detailAddress = addressInfo.detailAddress
		formData.isDefault = !!addressInfo.isDefault
		formData.tag = addressInfo.tag || ''
	} catch (error) {
		uni.showToast({ title: '加载地址失败', icon: 'none' })
	}
}

const back = () => {
	uni.navigateBack()
}

onLoad((options: any) => {
	if (options.id) {
		editingAddress.value = true
		loadAddress(options.id)
	}
})

onMounted(() => {
	initRegionData()
})
</script>

<style lang="scss" scoped>
.container {
	background-color: #fff;
	min-height: 100vh;
	padding-bottom: 120rpx;
}
.form-content {
	padding: 20rpx;
}
.region-selector {
	display: flex;
	justify-content: space-between;
	align-items: center;
	border-bottom: 1px solid #e5e5e5;
	padding: 20rpx 0;
	.placeholder {
		color: #aaa;
	}
}
.picker-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 1000;
	display: flex;
	align-items: flex-end;
}
.picker-container {
	background-color: #fff;
	width: 100%;
	border-radius: 20rpx 20rpx 0 0;
	.picker-header {
		display: flex;
		justify-content: space-between;
		padding: 20rpx 30rpx;
		border-bottom: 1px solid #f0f0f0;
		.cancel {
			color: #999;
		}
		.confirm {
			color: #27ba9b;
			font-weight: bold;
		}
	}
	.picker-view {
		height: 400rpx;
		width: 100%;
	}
	.picker-item {
		height: 40px;
		line-height: 40px;
		text-align: center;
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
		background-color: #27ba9b;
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
</style>
