<template>
  <view class="rb-page">
    <view class="rb-sub-top">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="rb-nav-bar" :style="{ height: navBarHeight + 'px' }">
        <view class="rb-nav-back" @tap="handleNavBack('/pages-rebate/withdraw/index')">
          <image class="rb-nav-back-ico" :src="icons.backDark" mode="aspectFit" />
        </view>
        <text class="rb-nav-title">收款账户设置</text>
      </view>
    </view>

    <view class="ali-body">
      <view class="ali-card">
        <view class="ali-big">支</view>
        <view>
          <text class="ali-title">支付宝收款账户</text>
          <text class="ali-sub">提现通过审核后将直接打款至以下账户</text>
        </view>
      </view>

      <view class="form-card">
        <view class="f-row">
          <view class="f-lbl">
            <text>支付宝账号</text>
            <text class="f-hint">手机号或邮箱</text>
          </view>
          <input
            v-model="alipayAcct"
            class="f-inp rb-num"
            placeholder="请输入支付宝手机号或邮箱"
            placeholder-style="color: #B8B0B3; font-weight: 400;"
          />
        </view>
        <view class="f-row">
          <view class="f-lbl">
            <text>收款人真实姓名</text>
            <text class="f-hint">须与支付宝实名一致</text>
          </view>
          <input
            v-model="alipayName"
            class="f-inp"
            placeholder="请输入真实姓名"
            placeholder-style="color: #B8B0B3; font-weight: 400;"
          />
        </view>
      </view>

      <view class="notice-box">
        <text class="notice-h">账户修改说明</text>
        <text>1. 请务必核对实名姓名与支付宝账号，信息不一致将导致打款失败。\n</text>
        <text>2. 修改收款账户仅对后续新提交的提现生效，不影响当前审核中的提现申请。</text>
      </view>

      <view class="rb-btn-pri" @tap="handleSave">保存收款账户</view>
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
      alipayAcct: '',
      alipayName: '',
      isEdit: false
    };
  },
  onLoad() {
    var self = this;
    rebateApi.getUserProfile().then(function(u) {
      if (u && u.alipayBound) {
        self.alipayAcct = u.alipayAcct || '';
        self.alipayName = u.alipayName || '';
        self.isEdit = true;
      }
    }).catch(function() {});
  },
  methods: {
    handleSave() {
      var acct = (this.alipayAcct || '').trim();
      var name = (this.alipayName || '').trim();
      if (!acct || !name) {
        uni.showToast({ title: '请完整填写支付宝账号与真实姓名', icon: 'none' });
        return;
      }
      var self = this;
      var doSave = function() {
        rebateApi.saveAlipay({ alipayAcct: acct, alipayName: name }).then(function() {
          uni.showToast({ title: '收款账户已保存', icon: 'success' });
          setTimeout(function() {
            self.handleNavBack('/pages-rebate/withdraw/index');
          }, 500);
        });
      };
      if (this.isEdit) {
        uni.showModal({
          title: '确认修改收款账户？',
          content: '修改仅对后续新提交的提现生效，不影响当前审核中的提现申请。',
          confirmColor: '#E23D59',
          success: function(res) {
            if (res.confirm) doSave();
          }
        });
      } else {
        doSave();
      }
    }
  }
};
</script>

<style lang="scss" scoped>
@import '../styles/tokens.scss';

.ali-body {
  padding: 20rpx 24rpx calc(48rpx + env(safe-area-inset-bottom));
}

.ali-card {
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
}

.ali-big {
  width: 76rpx;
  height: 76rpx;
  border-radius: 20rpx;
  background-color: #1677FF;
  color: #FFFFFF;
  font-size: 38rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 22rpx;
  flex-shrink: 0;
}

.ali-title {
  display: block;
  font-size: 29rpx;
  font-weight: 800;
  margin-bottom: 4rpx;
}

.ali-sub {
  display: block;
  font-size: 23rpx;
  color: #8A8185;
}

.form-card {
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 8rpx 28rpx;
  margin-bottom: 20rpx;
}

.f-row {
  padding: 24rpx 0;
  border-bottom: 1rpx solid #F4EEF0;
}

.f-row:last-child {
  border-bottom: none;
}

.f-lbl {
  display: flex;
  justify-content: space-between;
  font-size: 24rpx;
  font-weight: 600;
  color: $text-3;
  margin-bottom: 14rpx;
}

.f-hint {
  font-size: 22rpx;
  font-weight: 400;
  color: #9A9194;
}

.f-inp {
  width: 100%;
  font-size: 29rpx;
  font-weight: 600;
  color: $text-1;
  height: 52rpx;
}

.notice-box {
  background-color: #FAF7F8;
  border: 1rpx solid #EFE7EA;
  border-radius: 24rpx;
  padding: 20rpx 24rpx;
  font-size: 23rpx;
  color: #7C7377;
  line-height: 1.6;
  margin-bottom: 28rpx;
}

.notice-h {
  display: block;
  color: $text-2;
  font-weight: 700;
  margin-bottom: 8rpx;
}
</style>
