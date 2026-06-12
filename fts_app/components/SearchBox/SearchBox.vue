<template>
  <view class="search-bar" :class="{ 'search-bar-focus': isFocus }">
    <view class="search-inner">
      <uni-icons type="search" size="16" color="#999" class="search-icon" />
      
      <input
        :value="modelValue"
        :placeholder="placeholder"
        :focus="autoFocus"
        :disabled="disabled"
        :maxlength="maxlength"
        class="search-input"
        confirm-type="search"
        @input="onInput"
        @focus="onFocus"
        @blur="onBlur"
        @confirm="onConfirm"
        @keyboardheightchange="onKeyboardChange"
      />
      
      <view 
        v-if="showClear && modelValue" 
        class="clear-btn"
        @click="onClear"
      >
        <uni-icons type="clear" size="14" color="#ccc" />
      </view>
	  <text
	    v-if="showAction" 
	    class="search-action"
	    @click="onAction"
	  >
	    {{ actionText }}
	  </text>
    </view>
    
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Props {
  modelValue?: string
  placeholder?: string
  showClear?: boolean
  showAction?: boolean
  actionText?: string
  autoFocus?: boolean
  disabled?: boolean
  maxlength?: number
  bgColor?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  placeholder: '请输入搜索内容',
  showClear: true,
  showAction: true,
  actionText: '搜索',
  autoFocus: false,
  disabled: false,
  maxlength: 100,
  bgColor: '#f5f5f5'
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'search': [value: string]
  'focus': []
  'blur': []
  'clear': []
  'cancel': []
  'input': [value: string]
}>()

const isFocus = ref(false)

// 输入
const onInput = (e: any) => {
  const value = e.detail.value
  emit('update:modelValue', value)
  emit('input', value)
}

// 聚焦
const onFocus = () => {
  isFocus.value = true
  emit('focus')
}

// 失焦
const onBlur = () => {
  // 延迟处理，避免点击清空按钮时先触发 blur
  setTimeout(() => {
    isFocus.value = false
  }, 100)
  emit('blur')
}

// 确认搜索（回车）
const onConfirm = (e: any) => {
  const value = e.detail.value
  emit('search', value)
}

// 清空
const onClear = () => {
  emit('update:modelValue', '')
  emit('clear')
  emit('search', '')
}

// 点击右侧按钮
const onAction = () => {
  emit('search', props.modelValue)
}

// 键盘高度变化
const onKeyboardChange = (e: any) => {
  // 可在这里处理键盘弹起/收起
}
</script>

<style lang="scss" scoped>
.search-bar {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  transition: all 0.3s;
}

.search-inner {
  flex: 1;
  display: flex;
  border: 2rpx solid #5eb69c;
  align-items: center;
  height: 72rpx;
  background: v-bind('props.bgColor');
  border-radius: 15rpx;
  padding: 0 24rpx;
  transition: all 0.3s;
}

.search-icon {
  margin-right: 12rpx;
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  height: 100%;
  font-size: 28rpx;
  color: #333;
  
  &::placeholder {
    color: #999;
  }
}

.clear-btn {
  padding: 10rpx;
  margin-right: -10rpx;
  flex-shrink: 0;
}

.search-action {
  margin-left: 20rpx;
  font-size: 28rpx;
  font-weight: bold;
  color: #5eb69c;
  white-space: nowrap;
}
</style>