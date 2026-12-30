<template>
  <view class="rb-page">
    <view class="rb-sub-top">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="rb-nav-bar" :style="{ height: navBarHeight + 'px' }">
        <view class="rb-nav-back" @tap="handleNavBack('/pages-rebate/home/index')">
          <image class="rb-nav-back-ico" :src="icons.backDark" mode="aspectFit" />
        </view>
        <text class="rb-nav-title">查询记录</text>
      </view>

      <view class="search-wrap">
        <view class="search-box">
          <image class="search-ico" :src="icons.searchGray" mode="aspectFit" />
          <input
            v-model="keyword"
            class="search-inp"
            placeholder="搜索抖音商品名称、口令或订单号"
            placeholder-style="color: #9A9194;"
            confirm-type="search"
            @input="fetchHistory"
          />
          <view v-if="keyword" class="search-clr" @tap="clearSearch">×</view>
        </view>
      </view>
      <text class="hist-tip">最近 30 天 · 历史结果仅供参考，再次操作会重新查询</text>
    </view>

    <view class="hist-body">
      <view v-if="list.length === 0" class="rb-empty-stage">
        <image
          class="rb-empty-img"
          :src="keyword ? '/pages-rebate/static/miaoj/06-loading-search.png' : '/pages-rebate/static/miaoj/08-empty-history.png'"
          mode="aspectFit"
        />
        <text class="rb-empty-title">{{ keyword ? '没有找到相关查询记录' : '最近 30 天还没有查询记录' }}</text>
        <text v-if="!keyword" class="rb-empty-desc">复制抖音商品口令，回首页发给喵酱立刻查返利</text>
        <view v-if="keyword" class="rb-btn-sec" @tap="clearSearch">清空搜索</view>
        <view v-else class="rb-btn-pri" @tap="handleNavBack('/pages-rebate/home/index')">去首页查返利</view>
      </view>

      <view v-for="x in list" :key="x.id" class="hist-block">
        <view class="chat-time rb-num">{{ x.time }}</view>
        <view class="msg-right">
          <view class="user-bubble">{{ x.queryText }}</view>
        </view>
        <view class="msg-left">
          <view class="bot-avatar">
            <image class="bot-avatar-img" src="/pages-rebate/static/miaoj/01-avatar.png" mode="aspectFit" />
          </view>
          <view class="prod-card">
            <view class="prod-top">
              <view class="prod-thumb">
                <image class="prod-thumb-img" :src="x.item.img" mode="aspectFill" />
                <view v-if="x.item.coupon" class="coupon-tag rb-num">{{ x.item.coupon }}</view>
              </view>
              <view class="prod-meta">
                <view class="prod-title">
                  <view class="rb-plat-badge">
                    <image class="rb-plat-ico" src="/pages-rebate/static/logo-douyin.png" mode="aspectFill" />
                    <text>抖音</text>
                  </view>
                  <text>{{ x.item.title }}</text>
                </view>
                <view class="price-row">
                  <view class="price-left">
                    <text class="price-lbl">{{ x.item.priceLbl }}</text>
                    <text class="price-yen">¥</text>
                    <text class="price-num rb-num">{{ x.item.price }}</text>
                  </view>
                  <view class="rb-rebate-tag rb-num">
                    <text class="rb-rebate-k">预计返</text>
                    <text class="rb-rebate-v">{{ x.item.rebate }}</text>
                  </view>
                </view>
              </view>
            </view>
            <view class="card-btns">
              <view class="card-btn sec" @tap="copyCommand(x.item.command)">复制口令</view>
              <view class="card-btn pri" @tap="copyCommand(x.item.command)">立即下单</view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import navMixin from '../mixins/navMixin';
import ICONS from '../utils/icons';
import { rebateApi } from '../api/rebate';

export default {
  mixins: [navMixin],
  data() {
    return {
      icons: ICONS,
      keyword: '',
      list: []
    };
  },
  onShow() {
    this.fetchHistory();
  },
  methods: {
    fetchHistory() {
      var self = this;
      rebateApi.getChatList('history', this.keyword).then(function(rows) {
        self.list = rows || [];
      });
    },
    clearSearch() {
      this.keyword = '';
      this.fetchHistory();
    },
    copyCommand(cmd) {
      uni.setClipboardData({
        data: cmd || '复制打开抖音查看返利商品',
        success: function() {
          uni.showToast({ title: '已复制最新抖音商品口令', icon: 'none' });
        }
      });
    }
  }
};
</script>

<style lang="scss" scoped>
@import '../styles/tokens.scss';

.search-wrap { padding: 16rpx 24rpx 12rpx; }
.search-box { height: 72rpx; border-radius: 36rpx; background-color: #F4F1F3; padding: 0 20rpx 0 24rpx; display: flex; align-items: center; }
.search-ico { width: 28rpx; height: 28rpx; margin-right: 14rpx; flex-shrink: 0; }
.search-inp { flex: 1; font-size: 26rpx; color: $text-1; }
.search-clr { width: 36rpx; height: 36rpx; border-radius: 50%; background-color: #C8C0C3; color: #FFFFFF; font-size: 24rpx; display: flex; align-items: center; justify-content: center; }

.hist-tip {
  display: block;
  font-size: 22rpx;
  color: #9A9194;
  padding: 0 24rpx 18rpx;
}

.hist-body {
  padding: 20rpx 24rpx calc(48rpx + env(safe-area-inset-bottom));
}

.chat-time { text-align: center; font-size: 22rpx; color: $text-4; margin: 4rpx 0 18rpx; }
.msg-right { display: flex; justify-content: flex-end; margin-bottom: 18rpx; }
.user-bubble {
  max-width: 548rpx; padding: 16rpx 22rpx; border-radius: 26rpx 8rpx 26rpx 26rpx;
  background-color: #F9ECEE; border: 1rpx solid #F0DCE0; color: #2C1D20;
  font-size: 25rpx; line-height: 1.5; font-weight: 500;
}
.msg-left { display: flex; align-items: flex-start; margin-bottom: 24rpx; }
.bot-avatar {
  width: 60rpx; height: 60rpx; border-radius: 18rpx; background-color: #FFF6EC;
  border: 1rpx solid #F4D8C8; display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; margin-right: 16rpx; overflow: hidden;
}
.bot-avatar-img { width: 56rpx; height: 56rpx; }

.prod-card {
  flex: 1; min-width: 0; background-color: #FFFFFF;
  border-radius: 8rpx 28rpx 28rpx 28rpx; padding: 20rpx 22rpx;
}
.prod-top { display: flex; margin-bottom: 18rpx; }
.prod-thumb { position: relative; width: 148rpx; height: 148rpx; border-radius: 18rpx; overflow: hidden; flex-shrink: 0; margin-right: 20rpx; background-color: #F4F5F7; }
.prod-thumb-img { width: 100%; height: 100%; }
.coupon-tag { position: absolute; left: 0; bottom: 0; background-color: $brand-primary; color: #FFFFFF; font-size: 20rpx; font-weight: 700; padding: 4rpx 12rpx; border-top-right-radius: 14rpx; }
.prod-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; }
.prod-title { font-size: 25rpx; font-weight: 600; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.price-row { display: flex; align-items: center; justify-content: space-between; margin-top: 8rpx; }
.price-left { display: flex; align-items: baseline; }
.price-lbl { font-size: 21rpx; color: #8D8588; margin-right: 6rpx; }
.price-yen { font-size: 22rpx; font-weight: 700; }
.price-num { font-size: 33rpx; font-weight: 800; }
.card-btns { display: flex; gap: 16rpx; }
.card-btn { flex: 1; height: 68rpx; border-radius: 17rpx; font-size: 25rpx; font-weight: 600; display: flex; align-items: center; justify-content: center; }
.card-btn.sec { background-color: #FFFFFF; color: #2F272A; border: 1rpx solid #E5DDE0; }
.card-btn.pri { flex: 1.15; background-color: $brand-primary; color: #FFFFFF; }
</style>
