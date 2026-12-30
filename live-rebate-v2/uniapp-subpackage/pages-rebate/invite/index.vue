<template>
  <view class="inv-page">
    <!-- 顶部主视觉（定稿橘红喵酱头图 + 悬浮透明返回栏） -->
    <view class="inv-hero">
      <image class="inv-hero-img" src="/pages-rebate/static/invite-hero-final.jpg" mode="widthFix" />
      <view class="inv-top-overlay">
        <view :style="{ height: statusBarHeight + 'px' }"></view>
        <view class="inv-top-nav" :style="{ height: navBarHeight + 'px' }">
          <view class="inv-back-circle" @tap="handleNavBack('/pages-rebate/home/index')">
            <image class="inv-back-ico" :src="icons.backWhite" mode="aspectFit" />
          </view>
        </view>
      </view>
    </view>

    <!-- 白色主卡片：双缺口券 + 微信一键转发 + 竖向轮播播报 -->
    <view class="inv-card-body">
      <view class="inv-arch-title">
        <text>多邀多得 · </text>
        <text class="is-em">笔笔返</text>
      </view>

      <view v-if="overview.rewardSlotEnabled" class="inv-duo">
        <view class="inv-tkt orange">
          <text class="inv-tkt-tag">拉新奖励</text>
          <text class="inv-tkt-big rb-num">8.8 现金</text>
          <view class="inv-tkt-split"></view>
          <view class="inv-notch is-l"></view>
          <view class="inv-notch is-r"></view>
          <text class="inv-tkt-sub">每邀请成功 1 人\n立得 8.8 元现金</text>
        </view>
        <view class="inv-tkt gold">
          <text class="inv-tkt-tag">提成返利</text>
          <text class="inv-tkt-big">笔笔返</text>
          <view class="inv-tkt-split"></view>
          <view class="inv-notch is-l"></view>
          <view class="inv-notch is-r"></view>
          <text class="inv-tkt-sub">好友每笔结算\n订单享提成</text>
        </view>
      </view>

      <view v-else class="inv-duo">
        <view class="inv-tkt orange">
          <text class="inv-tkt-tag">提成返利</text>
          <text class="inv-tkt-big">笔笔返</text>
          <view class="inv-tkt-split"></view>
          <view class="inv-notch is-l"></view>
          <view class="inv-notch is-r"></view>
          <text class="inv-tkt-sub">好友每笔结算\n订单享提成</text>
        </view>
        <view class="inv-tkt gold">
          <text class="inv-tkt-tag">永久绑定</text>
          <text class="inv-tkt-big">永久享</text>
          <view class="inv-tkt-split"></view>
          <view class="inv-notch is-l"></view>
          <view class="inv-notch is-r"></view>
          <text class="inv-tkt-sub">一次注册绑定\n长期赚返利</text>
        </view>
      </view>

      <button class="inv-cta" open-type="share">立即邀请</button>

      <view v-if="overview.ticker && overview.ticker.length" class="inv-broadcast">
        <image class="inv-speaker-ico" :src="icons.speakerOrange" mode="aspectFit" />
        <swiper
          class="inv-ticker-swiper"
          vertical
          circular
          autoplay
          :interval="2400"
          :duration="450"
          disable-touch
        >
          <swiper-item v-for="(txt, idx) in overview.ticker" :key="idx" class="inv-ticker-item rb-num">
            <text>{{ txt }}</text>
          </swiper-item>
        </swiper>
      </view>
    </view>

    <!-- 极简 01-02-03 流程图 -->
    <view class="inv-flow-card">
      <view class="inv-flow-step">
        <text class="inv-step-num">01</text>
        <text class="inv-step-k">分享给好友</text>
        <text class="inv-step-v">好友注册</text>
      </view>
      <view class="inv-flow-dash"></view>
      <view class="inv-flow-step">
        <text class="inv-step-num">02</text>
        <text class="inv-step-k">好友收货</text>
        <text class="inv-step-v">订单结算</text>
      </view>
      <view class="inv-flow-dash"></view>
      <view class="inv-flow-step">
        <text class="inv-step-num">03</text>
        <text class="inv-step-k">提成发放</text>
        <text class="inv-step-v">余额到账</text>
      </view>
    </view>

    <!-- 邀请收益看板（不展示用户等级与杀熟比例） -->
    <view class="inv-stats-card">
      <view class="inv-sec-title">
        <text>邀请收益</text>
        <text class="inv-sec-link" @tap="goAllFriendOrders">全部好友订单 ›</text>
      </view>
      <view class="inv-metric-bar rb-num" :class="{ cols3: overview.rewardSlotEnabled }">
        <view v-if="overview.rewardSlotEnabled" class="inv-m-col">
          <text class="inv-m-k">邀请赚现金</text>
          <text class="inv-m-v">¥{{ formatMoney(overview.inviteRewardAmt) }}</text>
        </view>
        <view class="inv-m-col">
          <text class="inv-m-k">{{ overview.rewardSlotEnabled ? '提成赚现金' : '提成返利（元）' }}</text>
          <text class="inv-m-v">¥{{ formatMoney(overview.commissionTotal) }}</text>
        </view>
        <view class="inv-m-col">
          <text class="inv-m-k">{{ overview.rewardSlotEnabled ? '已邀请好友' : '已邀请好友（人）' }}</text>
          <text class="inv-m-v is-dark">{{ overview.friendCount }}</text>
        </view>
      </view>
    </view>

    <!-- 好友明细列表（点击直达单个好友专属订单） -->
    <view class="friend-list-card">
      <view class="inv-sec-title" style="margin-bottom: 8rpx">
        <text>好友明细</text>
        <text class="inv-sec-hint">点击好友看TA订单</text>
      </view>

      <view v-if="friends.length === 0" class="rb-empty-stage" style="padding: 44rpx 24rpx 20rpx">
        <image class="rb-empty-img" style="width: 172rpx; height: 172rpx" src="/pages-rebate/static/miaoj/08-empty-history.png" mode="aspectFit" />
        <text class="rb-empty-title" style="font-size: 28rpx">还没有绑定的好友哦</text>
        <text class="rb-empty-desc" style="margin-bottom: 12rpx">点上方「立即邀请」，分享给微信好友即可赚提成</text>
      </view>

      <view v-else>
        <view
          v-for="f in friends"
          :key="f.friendId"
          class="friend-row"
          @tap="openFriendOrders(f)"
        >
          <view class="friend-left">
            <view class="friend-av">{{ f.name.charAt(0) }}</view>
            <view>
              <text class="friend-name">{{ f.name }}</text>
              <text class="friend-time rb-num">{{ f.joined }}</text>
            </view>
          </view>
          <view class="friend-right rb-num">
            <view class="friend-right-num">
              <text class="friend-amt">+¥{{ formatMoney(f.contrib) }}</text>
              <text class="friend-ord">{{ f.orders }} 笔订单</text>
            </view>
            <text class="friend-arrow">›</text>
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
      inviteCode: '',
      overview: {
        rewardSlotEnabled: false,
        inviteRewardAmt: 0,
        commissionTotal: 0,
        friendCount: 0,
        ticker: [],
        shareTitle: '买抖音先查券！隐藏优惠 + 现金返利直接提支付宝',
        shareImageUrl: '/pages-rebate/static/wx-share-card-final.jpg'
      },
      friends: []
    };
  },
  onLoad() {
    this.loadData();
  },
  onShareAppMessage() {
    var code = this.inviteCode || 'DY8866';
    return {
      title: this.overview.shareTitle || '买抖音先查券！隐藏优惠 + 现金返利直接提支付宝',
      path: '/pages-rebate/home/index?inviterCode=' + encodeURIComponent(code),
      imageUrl: this.overview.shareImageUrl || '/pages-rebate/static/wx-share-card-final.jpg'
    };
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toFixed(2);
    },
    loadData() {
      var self = this;
      rebateApi.getUserProfile().then(function(u) {
        if (u && u.inviteCode) self.inviteCode = u.inviteCode;
      }).catch(function() {});

      rebateApi.getInviteOverview().then(function(res) {
        if (res) self.overview = res;
      });
      rebateApi.getInviteFriends(1).then(function(list) {
        self.friends = list || [];
      });
    },
    goAllFriendOrders() {
      uni.navigateTo({ url: '/pages-rebate/orders/index?source=friend' });
    },
    openFriendOrders(f) {
      uni.navigateTo({
        url: '/pages-rebate/friend-orders/index?friendId=' + encodeURIComponent(f.friendId) + '&name=' + encodeURIComponent(f.name)
      });
    }
  }
};
</script>

<style lang="scss" scoped>
@import '../styles/tokens.scss';

.inv-page {
  min-height: 100vh;
  background-color: #FFF5F2;
  padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.inv-hero {
  position: relative;
  width: 100%;
  background-color: #F54423;
  overflow: hidden;
}

.inv-hero-img {
  width: 100%;
  display: block;
}

.inv-top-overlay {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  z-index: 6;
}

.inv-top-nav {
  display: flex;
  align-items: center;
  padding: 0 24rpx;
}

.inv-back-circle {
  width: 60rpx;
  height: 60rpx;
  border-radius: 50%;
  background-color: rgba(130, 36, 22, 0.28);
  border: 1rpx solid rgba(255, 255, 255, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
}

.inv-back-ico {
  width: 18rpx;
  height: 32rpx;
}

.inv-card-body {
  margin: -28rpx 24rpx 20rpx;
  background-color: #FFFFFF;
  border-radius: 44rpx 44rpx 36rpx 36rpx;
  padding: 30rpx 24rpx 26rpx;
  box-shadow: 0 16rpx 44rpx rgba(210, 68, 42, 0.09);
  position: relative;
  z-index: 4;
}

.inv-arch-title {
  text-align: center;
  font-size: 40rpx;
  font-weight: 900;
  color: #241918;
  margin-bottom: 24rpx;
}

.inv-arch-title .is-em {
  color: #F04628;
}

.inv-duo {
  display: flex;
  gap: 20rpx;
  margin-bottom: 28rpx;
}

.inv-tkt {
  flex: 1;
  border-radius: 26rpx;
  padding: 48rpx 16rpx 22rpx;
  text-align: center;
  color: #FFFFFF;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.inv-tkt.orange {
  background: linear-gradient(155deg, #FF9452 0%, #F75A2D 100%);
  box-shadow: 0 12rpx 28rpx rgba(180, 62, 34, 0.16);
}

.inv-tkt.gold {
  background: linear-gradient(155deg, #FFC846 0%, #F59A18 100%);
  box-shadow: 0 12rpx 28rpx rgba(226, 140, 20, 0.24);
}

.inv-tkt-tag {
  position: absolute;
  left: 0;
  top: 0;
  font-size: 20rpx;
  font-weight: 800;
  color: #FFFFFF;
  padding: 6rpx 18rpx 6rpx 16rpx;
  border-radius: 24rpx 0 18rpx 0;
}

.inv-tkt.orange .inv-tkt-tag { background-color: #C83E1B; }
.inv-tkt.gold .inv-tkt-tag { background-color: #C46B06; }

.inv-tkt-big {
  font-size: 52rpx;
  font-weight: 900;
  line-height: 1.12;
}

.inv-tkt-split {
  width: 85%;
  height: 2rpx;
  border-top: 2rpx dashed rgba(255, 255, 255, 0.45);
  margin: 18rpx 0 14rpx;
}

.inv-notch {
  position: absolute;
  width: 22rpx;
  height: 22rpx;
  border-radius: 50%;
  background-color: #FFFFFF;
  top: 132rpx;
}

.inv-notch.is-l { left: -12rpx; }
.inv-notch.is-r { right: -12rpx; }

.inv-tkt-sub {
  font-size: 21rpx;
  color: rgba(255, 255, 255, 0.94);
  line-height: 1.4;
}

.inv-cta {
  width: 100%;
  height: 90rpx;
  line-height: 90rpx;
  border-radius: 999rpx;
  background: linear-gradient(90deg, #FF7D34 0%, #F44827 100%);
  color: #FFFFFF;
  font-size: 36rpx;
  font-weight: 900;
  letter-spacing: 3rpx;
  box-shadow: 0 14rpx 32rpx rgba(244, 72, 39, 0.3);
  border: none;
  margin-bottom: 20rpx;
}

.inv-cta::after {
  border: none;
}

.inv-broadcast {
  display: flex;
  align-items: center;
  justify-content: center;
}

.inv-speaker-ico {
  width: 28rpx;
  height: 28rpx;
  margin-right: 12rpx;
  flex-shrink: 0;
}

.inv-ticker-swiper {
  width: 420rpx;
  height: 40rpx;
}

.inv-ticker-item {
  height: 40rpx;
  line-height: 40rpx;
  font-size: 23rpx;
  color: #6B5E60;
  text-align: center;
}

.inv-flow-card {
  margin: 0 24rpx 20rpx;
  background-color: #FFFFFF;
  border-radius: 30rpx;
  padding: 22rpx 20rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.inv-flow-step {
  flex: 1;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.inv-step-num {
  font-size: 32rpx;
  font-weight: 900;
  font-style: italic;
  color: #EB422B;
  margin-bottom: 6rpx;
}

.inv-step-k {
  font-size: 21rpx;
  color: #7C7377;
}

.inv-step-v {
  font-size: 23rpx;
  font-weight: 800;
  color: $text-1;
  margin-top: 4rpx;
}

.inv-flow-dash {
  width: 44rpx;
  border-top: 3rpx dashed #F0C2BA;
  margin-top: -20rpx;
}

.inv-stats-card {
  margin: 0 24rpx 20rpx;
  background-color: #FFFFFF;
  border-radius: 30rpx;
  padding: 26rpx 28rpx;
}

.inv-sec-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 28rpx;
  font-weight: 800;
  color: $text-1;
  margin-bottom: 20rpx;
}

.inv-sec-link {
  font-size: 24rpx;
  color: #EB422B;
  font-weight: 700;
}

.inv-sec-hint {
  font-size: 22rpx;
  color: #9A9194;
  font-weight: 500;
}

.inv-metric-bar {
  display: flex;
  background-color: #FAF7F8;
  border-radius: 24rpx;
  padding: 24rpx 12rpx;
}

.inv-m-col {
  flex: 1;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  border-right: 1rpx solid #EAE2E5;
}

.inv-m-col:last-child {
  border-right: none;
}

.inv-m-k {
  font-size: 22rpx;
  color: #8A8185;
  margin-bottom: 8rpx;
}

.inv-m-v {
  font-size: 38rpx;
  font-weight: 900;
  color: #EB422B;
}

.inv-m-v.is-dark {
  color: $text-1;
}

.friend-list-card {
  margin: 0 24rpx;
  background-color: #FFFFFF;
  border-radius: 30rpx;
  padding: 24rpx 28rpx 8rpx;
}

.friend-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #F4EEF0;
}

.friend-row:last-child {
  border-bottom: none;
}

.friend-left {
  display: flex;
  align-items: center;
}

.friend-av {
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

.friend-name {
  display: block;
  font-size: 26rpx;
  font-weight: 700;
  color: $text-1;
}

.friend-time {
  display: block;
  font-size: 21rpx;
  color: #9A9194;
  margin-top: 4rpx;
}

.friend-right {
  display: flex;
  align-items: center;
}

.friend-right-num {
  text-align: right;
  margin-right: 12rpx;
}

.friend-amt {
  display: block;
  font-size: 27rpx;
  font-weight: 800;
  color: $brand-primary;
}

.friend-ord {
  display: block;
  font-size: 21rpx;
  color: #8A8185;
  margin-top: 2rpx;
}

.friend-arrow {
  color: #B8B0B3;
  font-size: 28rpx;
  font-weight: 700;
}
</style>
