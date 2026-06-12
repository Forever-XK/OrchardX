<template>
  <div 
    class="message"
    :class="message.sender === 'user' ? 'user-message' : 'ai-message'"
  >
    <!-- AI消息：头像在左侧 -->
    <div class="message-avatar" v-if="message.sender === 'ai'">
      <img :src="aiAvatar" alt="果宝AI">
    </div>
    
    <div class="message-content">
      <div class="message-bubble" ref="bubbleRef">
        <div v-html="formattedContent"></div>
        
        <!-- RAG版本的商品详情卡片 -->
        <div v-if="message.sender === 'ai' && message.productDetails && message.productDetails.length > 0" class="product-details-section">
          <div class="section-title">
            <el-icon><Goods /></el-icon>
            推荐商品
          </div>
          <div class="product-details">
            <div 
              v-for="(product, index) in message.productDetails" 
              :key="index" 
              class="product-card"
              @click="viewProductDetail(product)"
            >
              <img 
                :src="product.mainImage || aiAvatar" 
                :alt="product.name"
                class="product-image"
                @error="handleImageError"
              />
              <div class="product-info">
                <div class="product-name">{{ product.name }}</div>
                <div class="product-type">
                  <el-tag size="small" v-if="product.type">{{ product.type }}</el-tag>
                  <el-tag size="small" type="success" v-if="product.quality">{{ product.quality }}</el-tag>
                </div>
                <div class="product-price">¥{{ product.price }}</div>
                <div class="product-meta">
                  <span class="product-stock">
                    <el-icon><Box /></el-icon>
                    库存: {{ product.stock }}{{ product.unit || '件' }}
                  </span>
                  <span v-if="product.weight" class="product-weight">
                    <el-icon><ScaleToOriginal /></el-icon>
                    {{ product.weight }}kg
                  </span>
                </div>
                <button class="view-detail-btn" @click.stop="viewProductDetail(product)">
                  <el-icon><View /></el-icon>
                  查看详情
                </button>
              </div>
            </div>
          </div>
        </div>
        
        <!-- AI消息的交互按钮 -->
        <div class="message-actions" v-if="message.sender === 'ai' && !isWelcome">
          <button 
            class="action-btn regenerate-btn" 
            @click="regenerateResponse"
            title="重新生成"
          >
            <span class="iconfont icon-icon-test4"></span>
            重新生成
          </button>
          <div class="feedback-buttons">
            <button 
              class="feedback-btn like-btn"
              :class="{ active: message.feedback === 'like' }"
              @click="rateMessage('like')"
              title="有帮助"
            >
              <span class="iconfont icon-fabulous"></span>
            </button>
            <button 
              class="feedback-btn dislike-btn"
              :class="{ active: message.feedback === 'dislike' }"
              @click="rateMessage('dislike')"
              title="没帮助"
            >
              <span class="iconfont icon-icon-test5"></span>
            </button>
          </div>
        </div>
      </div>
      <div class="message-time">{{ formatTime(message.timestamp) }}</div>
    </div>
    
    <!-- 用户消息：头像在右侧 -->
    <div class="message-avatar" v-if="message.sender === 'user'">
      <img :src="userAvatar" alt="用户">
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Goods, Box, ScaleToOriginal, View } from '@element-plus/icons-vue'
import ai from '../../assets/img/ai.png'
import pitaya from '../../assets/img/pitaya.png'
import { useAuthStore } from '@/stores/authStore'

const router = useRouter()
const authStore = useAuthStore()
const bubbleRef = ref<HTMLElement>()

interface Props {
  message: any
  isWelcome?: boolean
}

const props = defineProps<Props>()

const userAvatar = computed(() => {
  if (!authStore.isLoggedIn) {
    return pitaya
  }
  return authStore.userInfo?.avatar || pitaya
})

const aiAvatar = ai

const emit = defineEmits(['regenerate', 'rate'])

const formatTime = (time: Date) => {
  const now = new Date()
  const messageTime = new Date(time)
  const diffMinutes = Math.floor((now.getTime() - messageTime.getTime()) / (1000 * 60))
  
  if (diffMinutes < 1) return '刚刚'
  if (diffMinutes < 60) return `${diffMinutes}分钟前`
  
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}小时前`
  
  return messageTime.toLocaleDateString() + ' ' + messageTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const formattedContent = computed(() => {
  const content = props.message.content || ''
  if (!content) return ''
  
  let formattedContent = content.replace(/\n/g, '<br>')
  
  // 如果是RAG版本且已经有商品详情卡片，就不需要在文本中渲染商品卡片
  if (!props.message.productDetails || props.message.productDetails.length === 0) {
    // 处理商品推荐信息（原版AI）
    formattedContent = formatFruitRecommendations(formattedContent)
  }
  
  // 处理购买链接 - 将链接移除，避免重复
  formattedContent = formatPurchaseLinks(formattedContent)
  
  return formattedContent
})

const formatFruitRecommendations = (content: string) => {
  // 匹配商品推荐的各种格式
  const patterns = [
    {
      // 格式1: 带序号的详细格式（包含购买链接）
      regex: /(\d+)\.\s*([^<]+?)<br>\s*-\s*店铺：([^<]+)<br>\s*-\s*卖家：([^<]+)<br>\s*-\s*价格：¥?([\d\.]+)<br>\s*-\s*评分：([\d\.]+)分?<br>\s*-\s*销量：(\d+)件?<br>\s*-\s*图片：([^<]+)<br>\s*-\s*立即购买：<a[^>]+href=['"]([^'"]+)['"][^>]*>([^<]+)<\/a>/g,
      replace: (match: string, index: string, name: string, shop: string, seller: string, price: string, rating: string, saleCount: string, imageUrl: string, link: string, linkText: string) => {
        const validImageUrl = imageUrl?.trim() || ai
        
        // 从链接中提取商品ID
        let productId = parseInt(index) // 默认使用序号作为ID
        const detailMatch = link.match(/\/detail\/(\d+)/) || link.match(/#\/detail\/(\d+)/)
        if (detailMatch && detailMatch[1]) {
          productId = parseInt(detailMatch[1])
        }
        
        return createFruitCard(name, shop, seller, price, rating, saleCount, validImageUrl, productId)
      }
    },
    {
      // 格式2: 带【标签】的格式（包含购买链接）
      regex: /(\d+)\.\s*【([^】]+)】\s*([^<]+?)<br>\s*-\s*店铺：([^<]+)<br>\s*-\s*卖家：([^<]+)<br>\s*-\s*价格：¥?([\d\.]+)<br>\s*-\s*评分：([\d\.]+)分?<br>\s*-\s*销量：(\d+)件?<br>\s*-\s*图片：([^<]+)<br>\s*-\s*立即购买：<a[^>]+href=['"]([^'"]+)['"][^>]*>([^<]+)<\/a>/g,
      replace: (match: string, index: string, tag: string, name: string, shop: string, seller: string, price: string, rating: string, saleCount: string, imageUrl: string, link: string, linkText: string) => {
        const validImageUrl = imageUrl?.trim() || ai
        
        // 从链接中提取商品ID
        let productId = parseInt(index) // 默认使用序号作为ID
        const detailMatch = link.match(/\/detail\/(\d+)/) || link.match(/#\/detail\/(\d+)/)
        if (detailMatch && detailMatch[1]) {
          productId = parseInt(detailMatch[1])
        }
        
        return createFruitCardWithTag(tag, name, shop, seller, price, rating, saleCount, validImageUrl, productId)
      }
    },
    {
      // 格式3: 不带购买链接的简单格式
      regex: /(\d+)\.\s*([^<]+?)<br>\s*-\s*店铺：([^<]+)<br>\s*-\s*卖家：([^<]+)<br>\s*-\s*价格：¥?([\d\.]+)<br>\s*-\s*评分：([\d\.]+)分?<br>\s*-\s*销量：(\d+)件?<br>\s*-\s*图片：([^<]+)/g,
      replace: (match: string, index: string, name: string, shop: string, seller: string, price: string, rating: string, saleCount: string, imageUrl: string) => {
        const validImageUrl = imageUrl?.trim() || ai
        const productId = parseInt(index) // 使用序号作为ID
        
        return createFruitCard(name, shop, seller, price, rating, saleCount, validImageUrl, productId)
      }
    }
  ]
  
  let result = content
  patterns.forEach(pattern => {
    result = result.replace(pattern.regex, pattern.replace)
  })
  
  return result
}

const formatPurchaseLinks = (content: string) => {
  // 将所有的购买链接移除，避免重复显示
  return content.replace(/<a[^>]+href=['"]([^'"]+)['"][^>]*>([^<]+)<\/a>/g, (match, href, text) => {
    // 匹配商品详情链接
    const detailMatch = href.match(/\/detail\/(\d+)/) || href.match(/#\/detail\/(\d+)/)
    if (detailMatch) {
      // 如果已经生成了商品卡片，那么这里的单独购买链接就不需要显示了
      // 直接返回空字符串，完全移除这个链接
      return ''
    }
    
    // 保留其他链接（非商品详情链接）
    return match
  })
}

const createFruitCard = (name: string, shop: string, seller: string, price: string, rating: string, saleCount: string, imageUrl: string, productId: number) => {
  return `
    <div class="fruit-recommendation-card">
      <div class="fruit-card-header">
        <div class="fruit-card-title">${name}</div>
      </div>
      <div class="fruit-card-content">
        <img class="fruit-image" src="${imageUrl}" alt="${name}" onerror="this.src='${ai}'">
        <div class="fruit-card-details">
          ${shop ? `<div class="fruit-detail-item"><span class="iconfont icon-shop"></span> ${shop}</div>` : ''}
          ${seller ? `<div class="fruit-detail-item"><span class="iconfont icon-user"></span> ${seller}</div>` : ''}
          <div class="fruit-stats">
            <div class="fruit-stat-item">
              <span class="iconfont icon-star"></span>
              <span>${rating}</span>
            </div>
            <div class="fruit-stat-item">
              <span class="iconfont icon-price"></span>
              <span>¥${price}</span>
            </div>
            <div class="fruit-stat-item">
              <span class="iconfont icon-sale"></span>
              <span>${saleCount}件</span>
            </div>
          </div>
          <button class="fruit-view-detail" data-product-id="${productId}">
            <span class="iconfont icon-eye"></span>
            查看详情
          </button>
        </div>
      </div>
    </div>
  `
}

const createFruitCardWithTag = (tag: string, name: string, shop: string, seller: string, price: string, rating: string, saleCount: string, imageUrl: string, productId: number) => {
  const tagElement = tag ? `<span class="fruit-tag">${tag}</span>` : ''
  
  return `
    <div class="fruit-recommendation-card">
      <div class="fruit-card-header">
        ${tagElement}
        <div class="fruit-card-title">${name}</div>
      </div>
      <div class="fruit-card-content">
        <img class="fruit-image" src="${imageUrl}" alt="${name}" onerror="this.src='${ai}'">
        <div class="fruit-card-details">
          ${shop ? `<div class="fruit-detail-item"><span class="iconfont icon-shop"></span> ${shop}</div>` : ''}
          ${seller ? `<div class="fruit-detail-item"><span class="iconfont icon-user"></span> ${seller}</div>` : ''}
          <div class="fruit-stats">
            <div class="fruit-stat-item">
              <span class="iconfont icon-star"></span>
              <span>${rating}</span>
            </div>
            <div class="fruit-stat-item">
              <span class="iconfont icon-price"></span>
              <span>¥${price}</span>
            </div>
            <div class="fruit-stat-item">
              <span class="iconfont icon-sale"></span>
              <span>${saleCount}件</span>
            </div>
          </div>
          <button class="fruit-view-detail" data-product-id="${productId}">
            <span class="iconfont icon-eye"></span>
            查看详情
          </button>
        </div>
      </div>
    </div>
  `
}

// 处理商品详情点击事件
const handleProductClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  
  // 查找"查看详情"按钮
  const detailButton = target.closest('.fruit-view-detail') as HTMLElement
  
  if (detailButton) {
    event.preventDefault()
    event.stopPropagation()
    
    const productId = detailButton.getAttribute('data-product-id')
    if (productId) {
      // 使用 router.push 跳转到商品详情页
      router.push(`/detail/${productId}`)
      console.log('跳转到商品详情页，ID:', productId)
    }
  }
}

// RAG版本的商品详情查看
const viewProductDetail = (product: any) => {
  console.log('查看商品详情:', product)
  if (product.id) {
    router.push(`/detail/${product.id}`)
  }
}

// 图片加载错误处理
const handleImageError = (event: Event) => {
  const img = event.target as HTMLImageElement
  img.src = ai
}

// 绑定点击事件
const setupClickListeners = () => {
  nextTick(() => {
    if (bubbleRef.value) {
      // 移除旧的监听器
      bubbleRef.value.removeEventListener('click', handleProductClick)
      // 添加新的监听器
      bubbleRef.value.addEventListener('click', handleProductClick)
    }
  })
}

const regenerateResponse = () => {
  emit('regenerate', props.message.id)
}

const rateMessage = (rating: 'like' | 'dislike') => {
  emit('rate', props.message.id, rating)
}

// 监听内容变化，重新绑定事件
watch(formattedContent, () => {
  setupClickListeners()
})

onMounted(() => {
  setupClickListeners()
})
</script>

<style scoped>
.message {
  display: flex;
  margin-bottom: 24px;
  gap: 16px;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.ai-message {
  justify-content: flex-start;
}

.user-message {
  justify-content: flex-end;
}

.message-avatar img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 2px solid #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.ai-message .message-avatar img {
  border-color: #5EB69C;
}

.user-message .message-avatar img {
  border-color: #5eb68b;
}

.message-content {
  max-width: 75%;
  display: flex;
  flex-direction: column;
}

.user-message .message-content {
  align-items: flex-end;
}

.ai-message .message-content {
  align-items: flex-start;
}

.message-bubble {
  padding: 16px 20px;
  border-radius: 20px;
  position: relative;
  line-height: 1.6;
  font-size: 0.95rem;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.ai-message .message-bubble {
  background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
  border: 1px solid #e9ecef;
  border-top-left-radius: 4px;
  color: #333;
}

.user-message .message-bubble {
  background: linear-gradient(135deg, #5eb68b 0%, #4da58a 100%);
  color: white;
  border-top-right-radius: 4px;
}

.message-time {
  font-size: 0.75rem;
  color: #6c757d;
  margin-top: 6px;
  opacity: 0.8;
  padding: 0 4px;
}

.user-message .message-time {
  color: rgba(255, 255, 255, 0.8);
}

.message-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
}

.user-message .message-actions {
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.regenerate-btn {
  background: rgba(0, 0, 0, 0.05);
  border: none;
  padding: 8px 14px;
  border-radius: 20px;
  font-size: 0.85rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;
  color: #666;
  font-weight: 500;
}

.user-message .regenerate-btn {
  background: rgba(255, 255, 255, 0.15);
  color: white;
}

.regenerate-btn:hover {
  background: rgba(0, 0, 0, 0.1);
  transform: translateY(-1px);
}

.user-message .regenerate-btn:hover {
  background: rgba(255, 255, 255, 0.25);
}

.feedback-buttons {
  display: flex;
  gap: 4px;
}

.feedback-btn {
  background: rgba(0, 0, 0, 0.05);
  border: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.user-message .feedback-btn {
  background: rgba(255, 255, 255, 0.15);
}

.like-btn {
  color: #666;
}

.like-btn.active {
  color: #28a745;
  background: rgba(40, 167, 69, 0.1);
}

.dislike-btn {
  color: #666;
}

.dislike-btn.active {
  color: #dc3545;
  background: rgba(220, 53, 69, 0.1);
}

.feedback-btn:hover {
  background: rgba(0, 0, 0, 0.1);
  transform: scale(1.1);
}

.user-message .feedback-btn:hover {
  background: rgba(255, 255, 255, 0.25);
}

/* RAG版本商品卡片样式 */
.product-details-section {
  margin-top: 16px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e9ecef;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #dee2e6;
}

.section-title .el-icon {
  color: #5EB69C;
}

.product-details {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.product-card {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: white;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1px solid transparent;
  align-items: flex-start;
}

.product-card:hover {
  border-color: #5EB69C;
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
}

.product-image {
  width: 100px;
  height: 100px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #e9ecef;
  background: #f8f9fa;
  flex-shrink: 0;
}

.product-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.product-name {
  font-weight: 600;
  font-size: 1rem;
  color: #333;
  line-height: 1.4;
}

.product-type {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.product-price {
  font-size: 1.1rem;
  color: #ff6b6b;
  font-weight: 700;
  margin: 4px 0;
}

.product-meta {
  display: flex;
  gap: 16px;
  font-size: 0.85rem;
  color: #666;
  margin-top: 4px;
}

.product-meta span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.product-meta .el-icon {
  font-size: 0.8rem;
  color: #888;
}

.view-detail-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(135deg, #5EB69C 0%, #4da58a 100%);
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
  margin-top: 8px;
  transition: all 0.2s ease;
  align-self: flex-start;
}

.view-detail-btn:hover {
  background: linear-gradient(135deg, #4da58a 0%, #3d9479 100%);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(94, 182, 156, 0.3);
}

.view-detail-btn .el-icon {
  font-size: 0.9rem;
}

/* 原版AI商品卡片样式 */
:deep(.fruit-recommendation-card) {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin: 12px 0;
  border: 1px solid #e9ecef;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

:deep(.fruit-recommendation-card:hover) {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

:deep(.fruit-card-header) {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

:deep(.fruit-tag) {
  background: #ff6b6b;
  color: white;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
}

:deep(.fruit-card-title) {
  font-weight: 600;
  color: #333;
  font-size: 1rem;
  flex: 1;
}

:deep(.fruit-card-content) {
  display: flex;
  gap: 16px;
}

:deep(.fruit-image) {
  width: 120px;
  height: 120px;
  object-fit: cover;
  border-radius: 8px;
  background: #f8f9fa;
  border: 1px solid #e9ecef;
}

:deep(.fruit-card-details) {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

:deep(.fruit-detail-item) {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9rem;
  color: #666;
}

:deep(.fruit-stats) {
  display: flex;
  gap: 16px;
  margin-top: 8px;
}

:deep(.fruit-stat-item) {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.9rem;
  color: #555;
  font-weight: 500;
}

:deep(.fruit-stat-item .iconfont) {
  color: #5EB69C;
}

:deep(.fruit-view-detail) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(135deg, #5EB69C 0%, #4da58a 100%);
  color: white;
  text-decoration: none;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 500;
  margin-top: 12px;
  transition: all 0.2s ease;
  align-self: flex-start;
  cursor: pointer;
  border: none;
  font-family: inherit;
}

:deep(.fruit-view-detail:hover) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(94, 182, 156, 0.3);
}

/* 移动端适配 */
@media (max-width: 768px) {
  /* 确保消息气泡不会超出屏幕 */
  .message-content {
    max-width: 100% !important;
  }
  
  .message-bubble {
    max-width: 100%;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }
  
  /* RAG商品卡片移动端适配 */
  .product-card {
    flex-direction: column;
  }
  
  .product-image {
    width: 100%;
    height: 150px;
    object-fit: contain;
  }
  
  .product-meta {
    flex-wrap: wrap;
    gap: 8px;
  }
  
  /* 原版AI商品卡片移动端适配 */
  :deep(.fruit-recommendation-card) {
    max-width: 100% !important;
    width: 100% !important;
    box-sizing: border-box;
    margin: 12px 0;
  }
  
  :deep(.fruit-card-content) {
    flex-direction: column !important;
  }
  
  :deep(.fruit-image) {
    width: 100% !important;
    height: auto !important;
    max-height: 200px;
    object-fit: contain;
  }
  
  :deep(.fruit-stats) {
    flex-wrap: wrap;
    gap: 8px;
  }
  
  :deep(.fruit-stat-item) {
    flex: 1;
    min-width: 80px;
  }
}
</style>