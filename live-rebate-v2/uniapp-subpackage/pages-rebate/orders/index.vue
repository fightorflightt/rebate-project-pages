<template>
  <view class="rb-page">
    <view class="rb-sub-top">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="rb-nav-bar" :style="{ height: navBarHeight + 'px' }">
        <view class="rb-nav-back" @tap="handleNavBack('/pages-rebate/home/index')">
          <image class="rb-nav-back-ico" :src="icons.backDark" mode="aspectFit" />
        </view>
        <text class="rb-nav-title">我的订单</text>
      </view>

      <!-- 搜索框 -->
      <view class="search-wrap">
        <view class="search-box">
          <image class="search-ico" :src="icons.searchGray" mode="aspectFit" />
          <input
            v-model="keyword"
            class="search-inp"
            placeholder="搜索抖音订单号、商品标题"
            placeholder-style="color: #9A9194;"
            confirm-type="search"
            @input="fetchOrders"
          />
          <view v-if="keyword" class="search-clr" @tap="clearSearch">×</view>
        </view>
      </view>

      <!-- 来源筛选 + 右侧隐私保护开关 -->
      <view class="src-bar">
        <view class="src-pills">
          <view
            v-for="item in sourceList"
            :key="item.key"
            class="src-pill"
            :class="{ active: source === item.key }"
            @tap="setSource(item.key)"
          >
            {{ item.label }}
          </view>
        </view>
        <view class="privacy-toggle" :class="{ on: privacyProtect }" @tap="togglePrivacy">
          <text class="pt-lbl">隐私保护</text>
          <view class="pt-sw"><view class="pt-knob"></view></view>
        </view>
      </view>

      <!-- 4 态 Tab -->
      <view class="underline-tabs">
        <view
          v-for="tab in statusList"
          :key="tab.key"
          class="u-tab"
          :class="{ active: status === tab.key }"
          @tap="setStatus(tab.key)"
        >
          <text>{{ tab.label }}</text>
          <view v-if="status === tab.key" class="u-tab-line"></view>
        </view>
      </view>
    </view>

    <view class="ord-list">
      <!-- 隐私保护提示条 -->
      <view v-if="privacyProtect" class="privacy-notice">
        <image class="pn-ico" :src="icons.lockRed" mode="aspectFit" />
        <text class="pn-txt">隐私保护已开启：上级查看你的订单时看不到商品图片与标题，不影响返利结算</text>
      </view>

      <!-- 空态 -->
      <view v-if="orders.length === 0" class="rb-empty-stage">
        <image class="rb-empty-img" :src="keyword ? '/pages-rebate/static/miaoj/06-loading-search.png' : '/pages-rebate/static/miaoj/07-empty-orders.png'" mode="aspectFit" />
        <text class="rb-empty-title">{{ keyword ? '没找到相关订单' : '还没有抖音返利订单哦' }}</text>
        <text class="rb-empty-desc">{{ keyword ? '换个商品关键词或回首页发送抖音订单编号尝试绑定' : '去首页粘贴抖音商品口令查券下单，或发送订单号绑定认领' }}</text>
        <view v-if="keyword" class="rb-btn-sec" @tap="clearSearch">清空搜索</view>
        <view v-else class="rb-btn-pri" @tap="handleNavBack('/pages-rebate/home/index')">去查返利</view>
      </view>

      <!-- 订单卡片列表 -->
      <view v-for="o in orders" :key="o.id" class="ord-card">
        <view class="ord-top">
          <text class="ord-time rb-num">{{ o.time }}</text>
          <text class="ord-st" :class="statusCls(o)">{{ o.stLbl }}</text>
        </view>
        <view class="ord-mid">
          <view v-if="o.src === 'friend' && o.privacyHidden" class="ord-thumb privacy-mask">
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
              <text :class="{ 'is-muted': o.src === 'friend' && o.privacyHidden }">
                {{ o.src === 'friend' && o.privacyHidden ? '好友已开启隐私保护 · 商品信息已隐藏' : o.title }}
              </text>
            </view>
            <view class="ord-no-row rb-num">
              <text>订单号 {{ o.id }}</text>
              <text class="ord-copy" @tap="copyOrderNo(o.id)">复制</text>
            </view>
            <view class="ord-price-row">
              <text v-if="o.src === 'friend'" class="ord-paid">下单好友 <text class="ord-paid-b">{{ o.friendName }}</text></text>
              <text v-else class="ord-paid rb-num">实付款 <text class="ord-paid-b">¥{{ o.paid }}</text></text>

              <text v-if="o.st === 'invalid'" class="ord-zero rb-num">返利 ¥0.00</text>
              <view v-else class="rb-rebate-tag rb-num" :class="{ 'is-friend': o.src === 'friend' }">
                <text class="rb-rebate-k">{{ o.rebateLbl || '返利' }}</text>
                <text class="rb-rebate-v">{{ o.rebate }}</text>
              </view>
            </view>
          </view>
        </view>
        <view class="ord-bot rb-num">
          <text class="ord-foot-txt">{{ o.foot }}</text>
          <text class="ord-detail-link" @tap="openDetail(o)">详情 ›</text>
        </view>
      </view>
    </view>

    <!-- 订单与结算明细抽屉 -->
    <view v-if="detailOrder" class="rb-mask" @tap="detailOrder = null">
      <view class="rb-sheet" @tap.stop>
        <view class="rb-sh-head">
          <text class="rb-sh-title">{{ detailOrder.src === 'friend' ? '好友订单返利明细' : '订单与结算明细' }}</text>
          <view class="rb-sh-close" @tap="detailOrder = null">×</view>
        </view>

        <view class="det-head-box">
          <view v-if="detailOrder.src === 'friend' && detailOrder.privacyHidden" class="det-thumb-mask">
            <image class="privacy-ico" :src="icons.lockGray" mode="aspectFit" />
          </view>
          <image v-else class="det-thumb" :src="detailOrder.img" mode="aspectFill" />
          <view class="det-meta">
            <view class="det-title">
              <view class="rb-plat-badge">
                <image class="rb-plat-ico" src="/pages-rebate/static/logo-douyin.png" mode="aspectFill" />
                <text>抖音</text>
              </view>
              <text>{{ detailOrder.src === 'friend' && detailOrder.privacyHidden ? '好友已开启隐私保护 · 商品信息已隐藏' : detailOrder.title }}</text>
            </view>
            <text class="det-no rb-num">订单号 {{ detailOrder.id }}</text>
          </view>
        </view>

        <!-- 订单时间线（下单 / 收货 / 预估结算 / 实际到账 / 失效） -->
        <view class="ord-timeline-box">
          <view class="ord-tl-head">
            <text>订单时间线</text>
            <text class="ord-tl-sub">北京时间</text>
          </view>
          <view class="ord-tl-list">
            <view
              v-for="(node, nIdx) in detailTimeline"
              :key="nIdx"
              class="ord-tl-item"
              :class="[node.cls, { 'is-last': nIdx === detailTimeline.length - 1 }]"
            >
              <view class="ord-tl-axis">
                <view class="ord-tl-dot"></view>
                <view v-if="nIdx !== detailTimeline.length - 1" class="ord-tl-line"></view>
              </view>
              <view class="ord-tl-body">
                <text class="ord-tl-k">{{ node.k }}</text>
                <text class="ord-tl-v rb-num">{{ node.v }}</text>
              </view>
            </view>
          </view>
        </view>

        <view class="rb-kv-box rb-num">
          <view class="rb-kv">
            <text class="rb-kv-k">订单归属</text>
            <text class="rb-kv-v">{{ detailOrder.src === 'friend' ? '好友订单（' + detailOrder.friendName + '）' : '本人抖音订单' }}</text>
          </view>
          <view class="rb-kv">
            <text class="rb-kv-k">订单状态</text>
            <text class="rb-kv-v">{{ detailOrder.stLbl }}</text>
          </view>
          <view v-if="detailOrder.src !== 'friend'" class="rb-kv">
            <text class="rb-kv-k">实付款</text>
            <text class="rb-kv-v">¥{{ detailOrder.paid }}</text>
          </view>
          <view class="rb-kv">
            <text class="rb-kv-k">本单返利</text>
            <text class="rb-kv-v is-em">{{ detailOrder.rebate }}</text>
          </view>
          <template v-if="detailOrder.offset > 0">
            <view class="rb-kv">
              <text class="rb-kv-k">自动抵扣待抵扣欠款</text>
              <text class="rb-kv-v is-warn">-¥{{ formatMoney(detailOrder.offset) }}</text>
            </view>
            <view class="rb-kv">
              <text class="rb-kv-k">实际入账可提现余额</text>
              <text class="rb-kv-v is-em">+¥{{ formatMoney(detailOrder.actual) }}</text>
            </view>
          </template>
          <view v-else class="rb-kv">
            <text class="rb-kv-k">结算说明</text>
            <text class="rb-kv-v" style="font-weight: 500; font-size: 24rpx; max-width: 410rpx">{{ detailOrder.detailNote }}</text>
          </view>
        </view>

        <view class="rb-sh-btns">
          <button class="rb-sh-btn sec" open-type="contact">联系客服</button>
          <view class="rb-sh-btn pri" @tap="detailOrder = null">我知道了</view>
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
      source: 'all',
      status: 'all',
      privacyProtect: false,
      orders: [],
      detailOrder: null,
      sourceList: [
        { key: 'all', label: '全部来源' },
        { key: 'self', label: '我的订单' },
        { key: 'friend', label: '好友订单' }
      ],
      statusList: [
        { key: 'all', label: '全部' },
        { key: 'pending', label: '待结算' },
        { key: 'settled', label: '已到账' },
        { key: 'invalid', label: '已失效' }
      ]
    };
  },
  computed: {
    detailTimeline() {
      var o = this.detailOrder;
      if (!o) return [];
      var nodes = [];
      var isInvalid = o.st === 'invalid';
      var isSettled = o.st === 'settled';
      var hasRecv = !!o.receivedAt;
      nodes.push({ k: '下单时间', v: o.time || '--', cls: 'done' });
      if (isInvalid) {
        if (hasRecv) nodes.push({ k: '收货时间', v: o.receivedAt, cls: 'done' });
        if (o.estSettleAt) nodes.push({ k: '预估结算时间', v: o.estSettleAt, cls: 'pending' });
        if (o.settledAt) nodes.push({ k: '实际到账时间', v: o.settledAt, cls: 'done' });
        nodes.push({ k: '失效时间', v: o.invalidAt || '--', cls: 'invalid' });
      } else {
        nodes.push({
          k: '收货时间',
          v: hasRecv ? o.receivedAt : '待确认收货',
          cls: hasRecv ? 'done' : 'curr'
        });
        nodes.push({
          k: '预估结算时间',
          v: o.estSettleAt ? (isSettled ? o.estSettleAt : '预计 ' + o.estSettleAt) : '确认收货后更新',
          cls: isSettled ? 'done' : (hasRecv ? 'curr' : 'pending')
        });
        nodes.push({
          k: '实际到账时间',
          v: o.settledAt ? o.settledAt : '待结算入账',
          cls: isSettled ? 'settled-end' : 'pending'
        });
      }
      return nodes;
    }
  },
  onLoad(query) {
    if (query && query.source) this.source = query.source;
    if (query && query.status) this.status = query.status;
    this.loadUserPrivacy();
    this.fetchOrders();
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toFixed(2);
    },
    statusCls(o) {
      if (o.st === 'pending') return o.stLbl === '已收货' ? 'received' : 'paid';
      return o.st;
    },
    loadUserPrivacy() {
      var self = this;
      rebateApi.getUserProfile().then(function(u) {
        if (u) self.privacyProtect = !!u.privacyProtect;
      }).catch(function() {});
    },
    fetchOrders() {
      var self = this;
      rebateApi.getOrders({
        source: this.source,
        status: this.status,
        keyword: this.keyword
      }).then(function(list) {
        self.orders = list || [];
      });
    },
    setSource(key) {
      this.source = key;
      this.fetchOrders();
    },
    setStatus(key) {
      this.status = key;
      this.fetchOrders();
    },
    clearSearch() {
      this.keyword = '';
      this.fetchOrders();
    },
    togglePrivacy() {
      var self = this;
      var nextVal = !this.privacyProtect;
      rebateApi.updatePrivacy(nextVal).then(function() {
        self.privacyProtect = nextVal;
        uni.showToast({
          title: nextVal ? '已开启隐私保护' : '已关闭隐私保护',
          icon: 'none'
        });
      });
    },
    copyOrderNo(id) {
      uni.setClipboardData({
        data: id,
        success: function() {
          uni.showToast({ title: '已复制订单号', icon: 'none' });
        }
      });
    },
    openDetail(o) {
      this.detailOrder = o;
    }
  }
};
</script>

<style lang="scss" scoped>
@import '../styles/tokens.scss';

.search-wrap {
  padding: 16rpx 24rpx 12rpx;
}

.search-box {
  height: 72rpx;
  border-radius: 36rpx;
  background-color: #F4F1F3;
  padding: 0 20rpx 0 24rpx;
  display: flex;
  align-items: center;
}

.search-ico {
  width: 28rpx;
  height: 28rpx;
  margin-right: 14rpx;
  flex-shrink: 0;
}

.search-inp {
  flex: 1;
  font-size: 26rpx;
  color: $text-1;
}

.search-clr {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background-color: #C8C0C3;
  color: #FFFFFF;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.src-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4rpx 24rpx 12rpx;
}

.src-pills {
  display: flex;
  gap: 12rpx;
}

.src-pill {
  height: 48rpx;
  line-height: 48rpx;
  padding: 0 18rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  font-weight: 600;
  background-color: #F4F1F3;
  color: #7C7377;
}

.src-pill.active {
  background-color: $brand-tint;
  color: $brand-primary;
  border: 1rpx solid $brand-tint-border;
}

.privacy-toggle {
  display: flex;
  align-items: center;
}

.pt-lbl {
  font-size: 22rpx;
  font-weight: 600;
  color: #6E6569;
  margin-right: 10rpx;
}

.privacy-toggle.on .pt-lbl {
  color: $brand-primary;
}

.pt-sw {
  width: 64rpx;
  height: 36rpx;
  border-radius: 999rpx;
  background-color: #DDD6D9;
  position: relative;
}

.privacy-toggle.on .pt-sw {
  background-color: $brand-primary;
}

.pt-knob {
  position: absolute;
  top: 4rpx;
  left: 4rpx;
  width: 28rpx;
  height: 28rpx;
  border-radius: 50%;
  background-color: #FFFFFF;
  transition: transform 0.18s;
}

.privacy-toggle.on .pt-knob {
  transform: translateX(28rpx);
}

.underline-tabs {
  display: flex;
  height: 76rpx;
  padding: 0 12rpx;
}

.u-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  color: #7C7377;
  position: relative;
}

.u-tab.active {
  color: $text-1;
  font-weight: 700;
}

.u-tab-line {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 44rpx;
  height: 5rpx;
  border-radius: 4rpx;
  background-color: $brand-primary;
}

.ord-list {
  padding: 20rpx 24rpx calc(48rpx + env(safe-area-inset-bottom));
}

.privacy-notice {
  display: flex;
  align-items: center;
  background-color: #FFF5F7;
  border: 1rpx solid #F3CBD5;
  color: #C72947;
  border-radius: 20rpx;
  padding: 14rpx 20rpx;
  margin-bottom: 18rpx;
  font-size: 22rpx;
  font-weight: 600;
  line-height: 1.45;
}

.pn-ico {
  width: 26rpx;
  height: 26rpx;
  margin-right: 12rpx;
  flex-shrink: 0;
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
.ord-paid-b { font-size: 28rpx; font-weight: 800; color: $text-1; margin-left: 4rpx; }
.ord-zero { font-size: 24rpx; color: #8D8588; font-weight: 600; }

.ord-bot {
  margin-top: 18rpx;
  padding-top: 14rpx;
  border-top: 1rpx solid #F5EFF1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 22rpx;
  color: #7C7377;
}

.ord-detail-link {
  color: $brand-primary;
  font-weight: 600;
  margin-left: 12rpx;
  flex-shrink: 0;
}

.det-head-box {
  display: flex;
  padding: 20rpx;
  border-radius: 24rpx;
  background-color: #FAF8F9;
  border: 1rpx solid #F0E8EB;
  margin-bottom: 22rpx;
}

.det-thumb,
.det-thumb-mask {
  width: 104rpx;
  height: 104rpx;
  border-radius: 16rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.det-thumb-mask {
  background-color: #EFEAEF;
  display: flex;
  align-items: center;
  justify-content: center;
}

.det-meta {
  flex: 1;
  min-width: 0;
}

.det-title {
  font-size: 25rpx;
  font-weight: 600;
  line-height: 1.4;
}

.det-no {
  display: block;
  font-size: 22rpx;
  color: #8A8185;
  margin-top: 8rpx;
}

.ord-timeline-box {
  background-color: #FAF8F9;
  border: 1rpx solid #F0E8EB;
  border-radius: 24rpx;
  padding: 22rpx 24rpx 18rpx;
  margin-bottom: 22rpx;
}

.ord-tl-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 24rpx;
  font-weight: 800;
  color: $text-1;
  margin-bottom: 18rpx;
}

.ord-tl-sub {
  font-size: 21rpx;
  font-weight: 500;
  color: #9A9194;
}

.ord-tl-item {
  display: flex;
  align-items: stretch;
  padding-bottom: 22rpx;
}

.ord-tl-item.is-last {
  padding-bottom: 0;
}

.ord-tl-axis {
  width: 28rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-right: 18rpx;
  flex-shrink: 0;
  padding-top: 6rpx;
}

.ord-tl-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background-color: #D7CFD2;
  flex-shrink: 0;
  box-sizing: border-box;
}

.ord-tl-item.done .ord-tl-dot { background-color: $brand-primary; }
.ord-tl-item.curr .ord-tl-dot {
  width: 22rpx;
  height: 22rpx;
  background-color: #FFFFFF;
  border: 5rpx solid #EA580C;
}
.ord-tl-item.settled-end .ord-tl-dot {
  width: 22rpx;
  height: 22rpx;
  background-color: $brand-primary;
}
.ord-tl-item.invalid .ord-tl-dot {
  width: 22rpx;
  height: 22rpx;
  background-color: #8A8185;
}

.ord-tl-line {
  width: 3rpx;
  flex: 1;
  min-height: 26rpx;
  background-color: #EAE2E5;
  margin-top: 4rpx;
  margin-bottom: -24rpx;
}

.ord-tl-item.done .ord-tl-line { background-color: #F1BCC7; }

.ord-tl-body {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.ord-tl-k {
  font-size: 24rpx;
  font-weight: 700;
  color: #8A8185;
  margin-right: 16rpx;
  white-space: nowrap;
}

.ord-tl-item.done .ord-tl-k,
.ord-tl-item.settled-end .ord-tl-k { color: $text-1; }
.ord-tl-item.curr .ord-tl-k { color: #C2410C; }
.ord-tl-item.invalid .ord-tl-k { color: $text-3; }

.ord-tl-v {
  font-size: 23rpx;
  color: #9A9194;
  text-align: right;
  font-weight: 500;
}

.ord-tl-item.done .ord-tl-v { color: #4E464A; font-weight: 600; }
.ord-tl-item.curr .ord-tl-v { color: #EA580C; font-weight: 700; }
.ord-tl-item.settled-end .ord-tl-v { color: $brand-primary; font-weight: 800; }
.ord-tl-item.invalid .ord-tl-v { color: #6E6569; font-weight: 700; }
</style>
