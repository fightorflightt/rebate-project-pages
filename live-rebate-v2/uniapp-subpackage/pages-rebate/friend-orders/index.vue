<template>
  <view class="rb-page">
    <view class="rb-sub-top">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="rb-nav-bar" :style="{ height: navBarHeight + 'px' }">
        <view class="rb-nav-back" @tap="handleNavBack('/pages-rebate/invite/index')">
          <image class="rb-nav-back-ico" :src="icons.backDark" mode="aspectFit" />
        </view>
        <text class="rb-nav-title">{{ friend.name ? friend.name + '的订单' : '好友订单' }}</text>
      </view>
    </view>

    <view class="fo-body">
      <view v-if="friend.name" class="fo-head-card">
        <view class="fo-left">
          <view class="fo-av">{{ friend.name.charAt(0) }}</view>
          <view>
            <text class="fo-name">{{ friend.name }}</text>
            <text class="fo-time rb-num">{{ friend.joined }} 注册绑定</text>
          </view>
        </view>
        <view class="fo-right rb-num">
          <text class="fo-k">累计贡献好友返利</text>
          <text class="fo-v">+¥{{ formatMoney(friend.contrib) }}</text>
        </view>
      </view>

      <view v-if="orders.length === 0" class="rb-empty-stage">
        <image class="rb-empty-img" src="/pages-rebate/static/miaoj/07-empty-orders.png" mode="aspectFit" />
        <text class="rb-empty-title">该好友暂无抖音订单</text>
        <text class="rb-empty-desc">好友通过小程序查券下单后，订单与提成将自动显示在这里</text>
      </view>

      <view v-for="o in orders" :key="o.id" class="ord-card">
        <view class="ord-top">
          <text class="ord-time rb-num">{{ o.time }}</text>
          <text class="ord-st" :class="statusCls(o)">{{ o.stLbl }}</text>
        </view>
        <view class="ord-mid">
          <view v-if="o.privacyHidden" class="ord-thumb privacy-mask">
            <image class="privacy-ico" :src="icons.lockGray" mode="aspectFit" />
            <text class="privacy-txt">已隐藏</text>
          </view>
          <image v-else class="ord-thumb" :src="o.img" mode="aspectFill" />
          <view class="ord-info">
            <view class="ord-title">
              <view class="rb-plat-badge">
                <image class="rb-plat-ico" src="/pages-rebate/static/logo-douyin.png" mode="aspectFill" />
                <text>抖音</text>
              </view>
              <text :class="{ 'is-muted': o.privacyHidden }">
                {{ o.privacyHidden ? '好友已开启隐私保护 · 商品信息已隐藏' : o.title }}
              </text>
            </view>
            <view class="ord-no-row rb-num">
              <text>订单号 {{ o.id }}</text>
              <text class="ord-copy" @tap="copyOrderNo(o.id)">复制</text>
            </view>
            <view class="ord-price-row">
              <text class="ord-paid">下单好友 <text class="ord-paid-b">{{ o.friendName }}</text></text>
              <text v-if="o.st === 'invalid'" class="ord-zero rb-num">返利 ¥0.00</text>
              <view v-else class="rb-rebate-tag is-friend rb-num">
                <text class="rb-rebate-k">{{ o.rebateLbl || '返利' }}</text>
                <text class="rb-rebate-v">{{ o.rebate }}</text>
              </view>
            </view>
          </view>
        </view>
        <view class="ord-bot rb-num">
          <text class="ord-foot-txt">{{ o.foot }}</text>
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
      friend: { name: '', joined: '', contrib: 0 },
      orders: []
    };
  },
  onLoad(query) {
    var fid = (query && query.friendId) ? decodeURIComponent(query.friendId) : '';
    var name = (query && query.name) ? decodeURIComponent(query.name) : '';
    if (name) this.friend.name = name;
    this.loadData(fid || name);
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toFixed(2);
    },
    statusCls(o) {
      if (o.st === 'pending') return o.stLbl === '已收货' ? 'received' : 'paid';
      return o.st;
    },
    loadData(fid) {
      var self = this;
      rebateApi.getFriendOrders(fid).then(function(res) {
        if (res && res.friend) self.friend = res.friend;
        self.orders = (res && res.orders) || [];
      });
    },
    copyOrderNo(id) {
      uni.setClipboardData({
        data: id,
        success: function() {
          uni.showToast({ title: '已复制订单号', icon: 'none' });
        }
      });
    }
  }
};
</script>

<style lang="scss" scoped>
@import '../styles/tokens.scss';

.fo-body {
  padding: 20rpx 24rpx calc(48rpx + env(safe-area-inset-bottom));
}

.fo-head-card {
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.fo-left {
  display: flex;
  align-items: center;
}

.fo-av {
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  background-color: #FFF2EC;
  color: #D94826;
  font-size: 26rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 18rpx;
}

.fo-name {
  display: block;
  font-size: 28rpx;
  font-weight: 800;
}

.fo-time {
  display: block;
  font-size: 21rpx;
  color: #9A9194;
  margin-top: 4rpx;
}

.fo-right {
  text-align: right;
}

.fo-k {
  display: block;
  font-size: 21rpx;
  color: #8A8185;
}

.fo-v {
  display: block;
  font-size: 32rpx;
  font-weight: 900;
  color: $brand-primary;
  margin-top: 4rpx;
}

.ord-card {
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 22rpx 24rpx;
  margin-bottom: 18rpx;
}

.ord-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 14rpx;
  border-bottom: 1rpx solid #F4EEF0;
  margin-bottom: 18rpx;
}

.ord-time { font-size: 23rpx; color: $text-4; }
.ord-st { font-size: 24rpx; font-weight: 700; }
.ord-st.paid { color: $st-paid; }
.ord-st.received { color: $st-received; }
.ord-st.settled { color: $st-settled; }
.ord-st.invalid { color: $st-invalid; }

.ord-mid { display: flex; }

.ord-thumb {
  width: 128rpx;
  height: 128rpx;
  border-radius: 18rpx;
  flex-shrink: 0;
  margin-right: 20rpx;
  background-color: #F4F5F7;
}

.ord-thumb.privacy-mask {
  background: linear-gradient(135deg, #F3EFF1, #E9E2E6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.privacy-ico { width: 40rpx; height: 40rpx; margin-bottom: 6rpx; }
.privacy-txt { font-size: 19rpx; font-weight: 700; color: #8C8085; }

.ord-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.ord-title {
  font-size: 25rpx;
  font-weight: 600;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ord-title .is-muted {
  color: #8A8185;
  font-weight: 500;
}

.ord-no-row {
  display: flex;
  align-items: center;
  font-size: 22rpx;
  color: #9A9194;
  margin-top: 6rpx;
}

.ord-copy {
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
  background-color: #F4F1F3;
  color: $text-3;
  font-size: 20rpx;
  font-weight: 600;
  margin-left: 12rpx;
}

.ord-price-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12rpx;
}

.ord-paid { font-size: 23rpx; color: #7C7377; }
.ord-paid-b { font-weight: 800; color: $text-1; margin-left: 6rpx; }
.ord-zero { font-size: 24rpx; color: #8D8588; font-weight: 600; }

.ord-bot {
  margin-top: 18rpx;
  padding-top: 14rpx;
  border-top: 1rpx solid #F5EFF1;
  font-size: 22rpx;
  color: #7C7377;
}
</style>
