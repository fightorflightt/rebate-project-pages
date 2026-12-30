<template>
  <view class="rb-page">
    <view class="rb-sub-top">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="rb-nav-bar" :style="{ height: navBarHeight + 'px' }">
        <view class="rb-nav-back" @tap="handleNavBack('/pages-rebate/home/index')">
          <image class="rb-nav-back-ico" :src="icons.backDark" mode="aspectFit" />
        </view>
        <text class="rb-nav-title">提现</text>
      </view>
    </view>

    <view class="wd-body">
      <!-- 黑曜石暗金余额卡 + 提现表单合并卡 -->
      <view class="wd-merged">
        <view class="wd-dark-head">
          <view class="wd-head-top">
            <view class="wd-pill-tag">
              <view class="wd-pill-dot"></view>
              <text>当前可提现（元）</text>
            </view>
            <text class="wd-trust-chip">支付宝打款</text>
          </view>
          <view class="wd-head-bot">
            <text class="wd-big rb-num">{{ formatMoney(user.balance) }}</text>
            <view class="wd-right-stat">
              <text class="wd-right-k">已提现（元）</text>
              <text class="wd-right-v rb-num">{{ formatMoney(user.withdrawn) }}</text>
            </view>
          </view>
        </view>

        <view v-if="user.clawbackDebt > 0" class="clawback-bar rb-num" @tap="setLedgerTab('clawback')">
          <text>● 当前有待抵扣 ¥{{ formatMoney(user.clawbackDebt) }}，新到账返利将优先抵扣</text>
          <text class="cb-more">明细 ›</text>
        </view>

        <view v-if="user.permBlacklisted" class="risk-block-bar">
          <text>⚠ 当前账号暂不可发起提现，如有疑问请联系客服</text>
          <button class="risk-cs-btn" open-type="contact">联系客服</button>
        </view>

        <view class="wd-form">
          <view class="wd-alipay-row" @tap="goAlipay">
            <view class="alipay-left">
              <text class="alipay-ico">支</text>
              <text v-if="user.alipayBound">支付宝 <text class="ali-acct rb-num">{{ maskAcct(user.alipayAcct) }}</text></text>
              <text v-else class="ali-unbound">暂未设置支付宝收款账户</text>
            </view>
            <text class="wd-set-link" :class="{ em: !user.alipayBound }">{{ user.alipayBound ? '设置 ›' : '去设置 ›' }}</text>
          </view>

          <text class="wd-field-lbl">提现金额</text>
          <view class="wd-amt-row">
            <text class="wd-yen">¥</text>
            <input
              v-model="amount"
              class="wd-amt-input rb-num"
              type="digit"
              placeholder="请输入金额"
              placeholder-style="color: #C2B9BC; font-size: 30rpx; font-weight: 500;"
            />
            <text class="wd-all" @tap="fillAll">全部提现</text>
          </view>

          <text class="wd-tip" :class="{ hit: matchedReward > 0 }">{{ withdrawHint }}</text>
          <view class="rb-btn-pri" :class="{ 'is-disabled': !canSubmit }" @tap="openWithdrawConfirm">确认提现</view>
        </view>
      </view>

      <!-- 满额提现奖励横幅（受后台总开关控制，权限黑名单时自动隐藏） -->
      <view v-if="config.rewardEnabled && !user.permBlacklisted" class="reward-banner-card" @tap="showRewardModal = true">
        <image class="reward-banner-img" src="/pages-rebate/static/withdraw-reward-banner.jpg" mode="widthFix" />
      </view>

      <!-- 账户流水 -->
      <view class="ledger-card">
        <view class="ledger-head">
          <text class="ledger-title">账户流水</text>
          <view class="ledger-tabs">
            <text
              v-for="tab in ledgerTabs"
              :key="tab.key"
              class="l-tab"
              :class="{ active: ledgerTab === tab.key }"
              @tap="setLedgerTab(tab.key)"
            >
              {{ tab.label }}
            </text>
          </view>
        </view>

        <view v-if="ledgerList.length === 0" class="ledger-empty">
          <image class="ledger-empty-img" src="/pages-rebate/static/miaoj/08-empty-history.png" mode="aspectFit" />
          <text class="ledger-empty-txt">暂无账户流水记录</text>
        </view>

        <view v-else>
          <view
            v-for="r in ledgerList"
            :key="r.id"
            class="ledger-row"
            @tap="detailLedger = r"
          >
            <view class="lr-left">
              <view class="lr-t">
                <text>{{ r.title }}</text>
                <text v-if="r.subTag" class="lr-sub">{{ r.subTag }}</text>
              </view>
              <text class="lr-d rb-num">{{ r.desc }}</text>
            </view>
            <text class="lr-amt rb-num" :class="r.plus ? 'plus' : 'minus'">{{ r.amt }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 满额提现奖励说明弹窗 -->
    <view v-if="showRewardModal" class="rb-mask is-center" @tap="showRewardModal = false">
      <view class="rb-modal" @tap.stop>
        <view class="modal-miaoj-wrap">
          <image class="modal-miaoj" src="/pages-rebate/static/miaoj/04-withdraw-reward.png" mode="aspectFit" />
        </view>
        <text class="modal-title">提现满额奖励说明</text>
        <text class="modal-sub">单笔提现达标，成功打款后自动发奖</text>
        <view class="tier-grid rb-num">
          <view v-for="t in config.rewardTiers" :key="t.threshold" class="tier-card">
            <text class="tier-k">单笔提现满 ¥{{ t.threshold }}</text>
            <view class="tier-v">
              <text class="tier-yen">奖 ¥</text>
              <text>{{ formatMoney(t.reward) }}</text>
            </view>
          </view>
        </view>
        <view class="notice-box">
          <text>• 单笔提现达到对应门槛即可享受奖励，按最高档位发放，不叠加。\n</text>
          <text>• 支付宝打款成功后，奖励自动发放到小程序可提现余额。\n</text>
          <text>• 每人每日最多享 1 次奖励，若提现未成功自动释放资格。</text>
        </view>
        <view class="rb-btn-pri" @tap="showRewardModal = false">我知道了</view>
      </view>
    </view>

    <!-- 确认本次提现抽屉 -->
    <view v-if="showConfirmSheet" class="rb-mask" @tap="showConfirmSheet = false">
      <view class="rb-sheet" @tap.stop>
        <view class="rb-sh-head">
          <text class="rb-sh-title">确认本次提现</text>
          <view class="rb-sh-close" @tap="showConfirmSheet = false">×</view>
        </view>
        <view class="rb-kv-box rb-num">
          <view class="rb-kv">
            <text class="rb-kv-k">收款支付宝</text>
            <text class="rb-kv-v">{{ maskAcct(user.alipayAcct) }}（{{ maskName(user.alipayName) }}）</text>
          </view>
          <view class="rb-kv">
            <text class="rb-kv-k">扣减可提现余额</text>
            <text class="rb-kv-v">¥{{ formatMoney(amountNum) }}</text>
          </view>
          <view class="rb-kv">
            <text class="rb-kv-k">预计支付宝到账</text>
            <text class="rb-kv-v is-em">¥{{ formatMoney(amountNum) }}</text>
          </view>
        </view>
        <view v-if="matchedReward > 0" class="confirm-reward-bar rb-num">
          ★ 本次已达满额门槛，提现成功后另奖 ¥{{ formatMoney(matchedReward) }} 至余额
        </view>
        <view class="rb-sh-btns">
          <view class="rb-sh-btn sec" @tap="showConfirmSheet = false">取消</view>
          <view class="rb-sh-btn pri" @tap="confirmSubmitWithdraw">确认提交</view>
        </view>
      </view>
    </view>

    <!-- 流水详情抽屉 -->
    <view v-if="detailLedger" class="rb-mask" @tap="detailLedger = null">
      <view class="rb-sheet" @tap.stop>
        <view class="rb-sh-head">
          <text class="rb-sh-title">流水与提现详情</text>
          <view class="rb-sh-close" @tap="detailLedger = null">×</view>
        </view>
        <view v-if="detailLedger.failReason" class="fail-box">
          <text class="fail-t">失败原因：{{ detailLedger.failReason }}</text>
          <text class="fail-d">本金 {{ detailLedger.returned }} 已原路退回小程序账户，当日次数与奖励资格已同步释放。</text>
        </view>
        <view class="rb-kv-box rb-num">
          <view class="rb-kv">
            <text class="rb-kv-k">流水单号</text>
            <text class="rb-kv-v">{{ detailLedger.id }}</text>
          </view>
          <view class="rb-kv">
            <text class="rb-kv-k">变动金额</text>
            <text class="rb-kv-v" :class="{ 'is-em': detailLedger.plus }">{{ detailLedger.amt }}</text>
          </view>
          <view class="rb-kv">
            <text class="rb-kv-k">记录说明</text>
            <text class="rb-kv-v" style="font-weight: 500; font-size: 24rpx">{{ detailLedger.desc }}</text>
          </view>
        </view>
        <view
          v-if="detailLedger.failReason"
          class="rb-btn-pri"
          @tap="detailLedger = null; goAlipay()"
        >
          去核对支付宝账户
        </view>
        <view v-else class="rb-btn-sec" @tap="detailLedger = null">关闭</view>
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
      user: {
        balance: 0,
        withdrawn: 0,
        clawbackDebt: 0,
        permBlacklisted: false,
        alipayBound: false,
        alipayAcct: '',
        alipayName: ''
      },
      config: {
        minAmount: 1,
        maxAmount: 5000,
        feeRate: 0,
        rewardEnabled: true,
        rewardTiers: [
          { threshold: 100, reward: 2 },
          { threshold: 200, reward: 5 },
          { threshold: 400, reward: 12 },
          { threshold: 500, reward: 15 }
        ]
      },
      amount: '',
      ledgerTab: 'all',
      ledgerList: [],
      showRewardModal: false,
      showConfirmSheet: false,
      detailLedger: null,
      submitting: false,
      ledgerTabs: [
        { key: 'all', label: '全部' },
        { key: 'income', label: '收益' },
        { key: 'friend', label: '好友' },
        { key: 'clawback', label: '扣回' },
        { key: 'withdraw', label: '提现' }
      ]
    };
  },
  computed: {
    amountNum() {
      var n = parseFloat(this.amount);
      return isNaN(n) ? 0 : n;
    },
    matchedReward() {
      if (!this.config.rewardEnabled || this.user.permBlacklisted) return 0;
      var v = this.amountNum;
      if (v <= 0 || v > this.user.balance) return 0;
      var tiers = (this.config.rewardTiers || []).slice().sort(function(a, b) {
        return b.threshold - a.threshold;
      });
      for (var i = 0; i < tiers.length; i++) {
        if (v >= tiers[i].threshold) return tiers[i].reward;
      }
      return 0;
    },
    canSubmit() {
      return !this.user.permBlacklisted && this.user.alipayBound && this.user.balance >= this.config.minAmount;
    },
    withdrawHint() {
      if (this.user.permBlacklisted) return '当前账号暂不可发起提现，如有疑问请联系在线客服';
      if (!this.user.alipayBound) return '需先设置支付宝收款账户，且可提现余额满 ¥' + this.formatMoney(this.config.minAmount);
      if (this.user.balance < this.config.minAmount) return '满 ¥' + this.formatMoney(this.config.minAmount) + ' 可提现，先去查一单攒攒返利吧';
      if (this.matchedReward > 0) {
        return '预计支付宝到账 ¥' + this.formatMoney(this.amountNum) + '，成功后另奖 ¥' + this.formatMoney(this.matchedReward) + ' 到余额';
      }
      return '提现至已设置的支付宝账户';
    }
  },
  onShow() {
    this.loadData();
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toFixed(2);
    },
    maskAcct(s) {
      return s && s.length >= 7 ? s.slice(0, 3) + '****' + s.slice(-4) : (s || '');
    },
    maskName(n) {
      return n ? '*' + n.slice(1) : '';
    },
    loadData() {
      var self = this;
      rebateApi.getUserProfile().then(function(u) {
        if (u) self.user = u;
      });
      rebateApi.getWithdrawConfig().then(function(cfg) {
        if (cfg) self.config = cfg;
      });
      this.fetchLedger();
    },
    fetchLedger() {
      var self = this;
      rebateApi.getWalletLedger(this.ledgerTab).then(function(rows) {
        self.ledgerList = rows || [];
      });
    },
    setLedgerTab(key) {
      this.ledgerTab = key;
      this.fetchLedger();
    },
    goAlipay() {
      uni.navigateTo({ url: '/pages-rebate/alipay/index' });
    },
    fillAll() {
      if (this.user.permBlacklisted) {
        uni.showToast({ title: '当前账号暂不可发起提现，请联系客服核实', icon: 'none' });
        return;
      }
      if (this.user.balance < this.config.minAmount) {
        uni.showToast({ title: '当前可提现余额不足', icon: 'none' });
        return;
      }
      this.amount = this.formatMoney(this.user.balance);
    },
    openWithdrawConfirm() {
      if (this.user.permBlacklisted) {
        uni.showToast({ title: '当前账号暂不可发起提现，请联系在线客服', icon: 'none' });
        return;
      }
      if (!this.user.alipayBound) {
        uni.showToast({ title: '请先设置支付宝收款账户', icon: 'none' });
        this.goAlipay();
        return;
      }
      if (this.amountNum < this.config.minAmount || this.amountNum > this.user.balance) {
        uni.showToast({ title: '请输入有效提现金额', icon: 'none' });
        return;
      }
      this.showConfirmSheet = true;
    },
    confirmSubmitWithdraw() {
      if (this.submitting) return;
      var self = this;
      this.submitting = true;
      rebateApi.applyWithdraw({
        amount: this.amountNum,
        clientRequestId: 'wd-' + Date.now()
      }).then(function() {
        self.showConfirmSheet = false;
        self.amount = '';
        self.submitting = false;
        uni.showToast({ title: '提现申请已提交，当前状态：审核中', icon: 'none' });
        self.loadData();
      }).catch(function() {
        self.submitting = false;
      });
    }
  }
};
</script>

<style lang="scss" scoped>
@import '../styles/tokens.scss';

.wd-body {
  padding: 20rpx 24rpx calc(48rpx + env(safe-area-inset-bottom));
}

.wd-merged {
  background-color: #FFFFFF;
  border-radius: 32rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
}

.wd-dark-head {
  padding: 32rpx 32rpx 30rpx;
  background: linear-gradient(135deg, #272226 0%, #1C181B 58%, #2E2528 100%);
}

.wd-head-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.wd-pill-tag {
  display: inline-flex;
  align-items: center;
  font-size: 23rpx;
  color: rgba(255, 255, 255, 0.72);
}

.wd-pill-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background-color: #E9C68D;
  margin-right: 12rpx;
}

.wd-trust-chip {
  font-size: 21rpx;
  font-weight: 600;
  color: #E9C68D;
  background-color: rgba(233, 198, 141, 0.12);
  border: 1rpx solid rgba(233, 198, 141, 0.28);
  padding: 4rpx 16rpx;
  border-radius: 999rpx;
}

.wd-head-bot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.wd-big {
  font-size: 64rpx;
  font-weight: 900;
  color: #FFFFFF;
  line-height: 1;
}

.wd-right-stat {
  text-align: right;
}

.wd-right-k {
  display: block;
  font-size: 21rpx;
  color: rgba(255, 255, 255, 0.52);
  margin-bottom: 6rpx;
}

.wd-right-v {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: #F5E6CB;
}

.clawback-bar {
  background-color: #FFF7EB;
  border-bottom: 1rpx solid #F3E0BE;
  padding: 16rpx 28rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 23rpx;
  color: #9A5C12;
}

.cb-more {
  font-weight: 700;
  flex-shrink: 0;
  margin-left: 12rpx;
}

.risk-block-bar {
  background-color: #FFF2F4;
  border-bottom: 1rpx solid #F3C4CF;
  padding: 16rpx 28rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 23rpx;
  color: #B71C3A;
  font-weight: 600;
}

.risk-cs-btn {
  background: transparent;
  border: none;
  padding: 0;
  margin: 0;
  color: #B71C3A;
  font-size: 23rpx;
  font-weight: 700;
  text-decoration: underline;
  line-height: 1.2;
}

.risk-cs-btn::after {
  border: none;
}

.wd-form {
  padding: 26rpx 28rpx 28rpx;
}

.wd-alipay-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 22rpx;
  margin-bottom: 22rpx;
  border-bottom: 1rpx solid #F4EEF0;
}

.alipay-left {
  display: flex;
  align-items: center;
  font-size: 26rpx;
  font-weight: 600;
}

.alipay-ico {
  width: 42rpx;
  height: 42rpx;
  border-radius: 12rpx;
  background-color: #1677FF;
  color: #FFFFFF;
  font-size: 22rpx;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-right: 14rpx;
}

.ali-acct {
  font-weight: 500;
  color: #4E464A;
  margin-left: 8rpx;
}

.ali-unbound {
  color: #7C7377;
  font-weight: 500;
}

.wd-set-link {
  font-size: 24rpx;
  color: #8A8185;
}

.wd-set-link.em {
  color: $brand-primary;
  font-weight: 700;
}

.wd-field-lbl {
  display: block;
  font-size: 23rpx;
  color: #8A8185;
  margin-bottom: 12rpx;
}

.wd-amt-row {
  display: flex;
  align-items: center;
  padding-bottom: 18rpx;
  border-bottom: 1rpx solid #EFE8EB;
  margin-bottom: 18rpx;
}

.wd-yen {
  font-size: 44rpx;
  font-weight: 800;
  margin-right: 12rpx;
}

.wd-amt-input {
  flex: 1;
  font-size: 44rpx;
  font-weight: 800;
  height: 60rpx;
}

.wd-all {
  font-size: 25rpx;
  font-weight: 700;
  color: $brand-primary;
  margin-left: 14rpx;
  flex-shrink: 0;
}

.wd-tip {
  display: block;
  font-size: 23rpx;
  color: #8A8185;
  margin-bottom: 24rpx;
  line-height: 1.45;
}

.wd-tip.hit {
  color: #B86B14;
  font-weight: 600;
}

.reward-banner-card {
  border-radius: 28rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 28rpx rgba(235, 92, 62, 0.16);
}

.reward-banner-img {
  width: 100%;
  display: block;
}

.ledger-card {
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 24rpx 26rpx 8rpx;
}

.ledger-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.ledger-title {
  font-size: 28rpx;
  font-weight: 800;
}

.ledger-tabs {
  display: flex;
  gap: 6rpx;
}

.l-tab {
  padding: 6rpx 14rpx;
  border-radius: 14rpx;
  font-size: 22rpx;
  color: #7C7377;
}

.l-tab.active {
  background-color: $brand-tint;
  color: $brand-primary;
  font-weight: 700;
}

.ledger-empty {
  padding: 52rpx 24rpx 44rpx;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ledger-empty-img {
  width: 184rpx;
  height: 184rpx;
  margin-bottom: 12rpx;
}

.ledger-empty-txt {
  font-size: 26rpx;
  font-weight: 700;
  color: #3D3437;
}

.ledger-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #F5EFF1;
}

.ledger-row:last-child {
  border-bottom: none;
}

.lr-t {
  font-size: 26rpx;
  font-weight: 600;
  color: $text-1;
}

.lr-sub {
  font-size: 22rpx;
  color: #B26815;
  margin-left: 8rpx;
}

.lr-d {
  display: block;
  font-size: 22rpx;
  color: $text-4;
  margin-top: 4rpx;
}

.lr-amt {
  font-size: 29rpx;
  font-weight: 800;
  margin-left: 16rpx;
  flex-shrink: 0;
}

.lr-amt.plus { color: $brand-primary; }
.lr-amt.minus { color: $text-1; }

.modal-miaoj-wrap {
  display: flex;
  justify-content: center;
  margin-bottom: 12rpx;
}

.modal-miaoj { width: 156rpx; height: 156rpx; }
.modal-title { display: block; text-align: center; font-size: 33rpx; font-weight: 800; margin-bottom: 6rpx; }
.modal-sub { display: block; text-align: center; font-size: 24rpx; color: #8A8185; margin-bottom: 24rpx; }

.tier-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 24rpx;
}

.tier-card {
  width: calc(50% - 8rpx);
  border-radius: 24rpx;
  padding: 20rpx;
  background-color: #FFF8F5;
  border: 1rpx solid #F6D8D0;
  text-align: center;
  box-sizing: border-box;
}

.tier-k {
  display: block;
  font-size: 22rpx;
  color: #8D6A54;
  font-weight: 600;
  margin-bottom: 8rpx;
}

.tier-v {
  font-size: 38rpx;
  font-weight: 800;
  color: #D42C4A;
}

.tier-yen { font-size: 22rpx; }

.notice-box {
  background-color: #FAF7F8;
  border: 1rpx solid #EFE7EA;
  border-radius: 24rpx;
  padding: 20rpx 24rpx;
  font-size: 23rpx;
  color: #7C7377;
  line-height: 1.6;
  margin-bottom: 26rpx;
}

.confirm-reward-bar {
  background-color: #FFF8EB;
  border: 1rpx solid #F3E0BE;
  border-radius: 20rpx;
  padding: 16rpx 22rpx;
  margin-bottom: 28rpx;
  font-size: 23rpx;
  color: #9A5C12;
  font-weight: 600;
}

.fail-box {
  background-color: #FFF8EB;
  border: 1rpx solid #F3E0BE;
  border-radius: 22rpx;
  padding: 20rpx 24rpx;
  margin-bottom: 24rpx;
}

.fail-t { display: block; font-size: 24rpx; font-weight: 700; color: #9A5C12; margin-bottom: 6rpx; }
.fail-d { display: block; font-size: 23rpx; color: #8A6128; line-height: 1.5; }
</style>
