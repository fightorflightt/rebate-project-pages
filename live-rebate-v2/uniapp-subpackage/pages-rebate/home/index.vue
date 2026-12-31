<template>
  <view class="rb-page home-page">
    <!-- 顶部品牌栏 + 二级页返回 + 4 快捷入口 -->
    <view class="top-clean">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="hb-nav" :style="{ height: navBarHeight + 'px', paddingRight: capsuleRightPad + 'px' }">
        <view class="hb-back" @tap="handleNavBack()">
          <image class="hb-back-ico" :src="icons.backDark" mode="aspectFit" />
        </view>
        <view class="hb-emblem-dy">
          <image class="hb-emblem-img" src="/pages-rebate/static/logo-douyin.png" mode="aspectFill" />
        </view>
        <view class="hb-text-col">
          <view class="hb-title-row">
            <text class="hb-wordmark">超级</text>
            <text class="hb-wordmark is-brand">查券</text>
            <view class="live-pill">
              <view class="live-dot"></view>
              <text>LIVE</text>
            </view>
          </view>
          <text class="hb-sub">复制商品口令/链接 · 查隐藏券省更多</text>
        </view>
      </view>

      <view class="top-actions-4">
        <view class="top-btn sec" @tap="goSubPage('/pages-rebate/orders/index')">
          <image class="top-btn-ico" :src="icons.orderRed" mode="aspectFit" />
          <text>我的订单</text>
        </view>
        <view class="top-btn sec" @tap="goSubPage('/pages-rebate/history/index')">
          <image class="top-btn-ico" :src="icons.historyRed" mode="aspectFit" />
          <text>查询记录</text>
        </view>
        <view class="top-btn inv" @tap="goSubPage('/pages-rebate/invite/index')">
          <image class="top-btn-ico" :src="icons.inviteRed" mode="aspectFit" />
          <text>邀请</text>
        </view>
        <view class="top-btn pri" @tap="goSubPage('/pages-rebate/withdraw/index')">
          <image class="top-btn-ico" :src="icons.walletWhite" mode="aspectFit" />
          <text>提现</text>
        </view>
      </view>
    </view>

    <!-- 顶部新订单同步轻提示条（基于已读时间游标，仅展示 1 条） -->
    <view v-if="syncBadge.unreadCount > 0" class="order-sync-strip" @tap="openSyncedOrders">
      <view class="os-dot"></view>
      <view class="os-text">
        <text class="os-st">已付款</text>
        <text> · 新同步 {{ syncBadge.unreadCount }} 笔订单，预计返 </text>
        <text class="os-amt rb-num">¥{{ formatMoney(syncBadge.estRebate) }}</text>
      </view>
      <text class="os-go">查看 ›</text>
      <view class="os-sep"></view>
      <view class="os-close" @tap.stop="dismissSyncStrip">×</view>
    </view>

    <!-- 中部聊天区 -->
    <view class="chat-stage">
      <scroll-view
        class="chat-scroll"
        scroll-y
        :scroll-top="scrollTop"
        scroll-with-animation
        @scrolltoupper="onChatScrollTop"
      >
        <!-- 空态 -->
        <view v-if="messages.length === 0" class="emo-wrap">
          <view class="emo-hero">
            <text class="emo-title">买抖音好物，先找喵酱查返利</text>
            <text class="emo-sub">查券、比高低佣、发订单号绑定一步搞定</text>
          </view>
          <view class="emo-peek-row">
            <image class="emo-peek-img" src="/pages-rebate/static/miaoj/02-home-welcome.png" mode="aspectFit" />
          </view>
          <view class="emo-card">
            <view class="emo-step">
              <view class="emo-step-ico">
                <image class="emo-step-ico-img" :src="icons.copyRed" mode="aspectFit" />
              </view>
              <view class="emo-step-txt">
                <text class="emo-step-t">复制抖音口令，点「粘贴内容」</text>
                <text class="emo-step-d">自动匹配高佣活动，默认选最高返利链路</text>
              </view>
            </view>
            <view class="emo-step">
              <view class="emo-step-ico">
                <image class="emo-step-ico-img" :src="icons.checkRed" mode="aspectFit" />
              </view>
              <view class="emo-step-txt">
                <text class="emo-step-t">下单 5 分钟未收通知？发订单号绑定</text>
                <text class="emo-step-d">直接粘贴抖音订单号即可认领</text>
              </view>
            </view>
            <view class="emo-step">
              <view class="emo-step-ico">
                <image class="emo-step-ico-img" :src="icons.userRed" mode="aspectFit" />
              </view>
              <view class="emo-step-txt">
                <text class="emo-step-t">邀请好友下单，双享提成返利</text>
                <text class="emo-step-d">好友通过你的邀请注册即永久绑定</text>
              </view>
            </view>
          </view>
          <view class="emo-btns">
            <view class="emo-btn sec" @tap="showTutorial = true">新手教程</view>
            <view class="emo-btn pri" @tap="tryDemoQuery">查一个试试</view>
          </view>
        </view>

        <!-- 对话流 -->
        <view v-else class="chat-list">
          <view v-if="showSevenBar" class="seven-bar" @tap="goSubPage('/pages-rebate/history/index')">
            仅展示近 7 天消息 · 更多请查看查询记录 ›
          </view>

          <view v-for="(m, idx) in messages" :key="m.id" class="msg-block">
            <view v-if="m.time" class="chat-time rb-num">{{ m.time }}</view>

            <!-- 用户发送气泡（最多 2 行，点击展开/收起） -->
            <view v-if="m.userText" class="msg-right">
              <view
                class="user-bubble"
                :class="{ 'is-clamp': !m.expanded }"
                @tap="toggleMsgExpand(idx)"
              >
                {{ m.userText }}
              </view>
            </view>

            <!-- 喵酱回复区（商品卡片在上，回复文案在下） -->
            <view class="msg-left">
              <view class="bot-avatar">
                <image class="bot-avatar-img" src="/pages-rebate/static/miaoj/01-avatar.png" mode="aspectFit" />
              </view>

              <!-- 加载中 -->
              <view v-if="m.kind === 'loading'" class="loading-bubble">
                <image class="loading-img" src="/pages-rebate/static/miaoj/06-loading-search.png" mode="aspectFit" />
                <text class="loading-txt">喵酱正在检索抖音隐藏券与高佣活动…</text>
              </view>

              <!-- 模板 1：抖音低佣查询成功 -->
              <view v-else-if="m.kind === 'tpl1'" class="bot-col">
                <view class="prod-card is-first">
                  <view class="prod-top">
                    <view class="prod-thumb">
                      <image class="prod-thumb-img" :src="m.item.img" mode="aspectFill" />
                      <view v-if="m.item.coupon" class="coupon-tag rb-num">{{ m.item.coupon }}</view>
                    </view>
                    <view class="prod-meta">
                      <view class="prod-title">
                        <view class="rb-plat-badge">
                          <image class="rb-plat-ico" src="/pages-rebate/static/logo-douyin.png" mode="aspectFill" />
                          <text>抖音</text>
                        </view>
                        <text>{{ m.item.title }}</text>
                      </view>
                      <view class="price-row">
                        <view class="price-left">
                          <text class="price-lbl">{{ m.item.priceLbl }}</text>
                          <text class="price-yen">¥</text>
                          <text class="price-num rb-num">{{ m.item.price }}</text>
                        </view>
                        <view class="rb-rebate-tag rb-num">
                          <text class="rb-rebate-k">预计返</text>
                          <text class="rb-rebate-v">{{ m.item.rebate }}</text>
                        </view>
                      </view>
                    </view>
                  </view>
                  <view class="card-btns">
                    <view class="card-btn sec" @tap="copyCommand(m.item.command)">复制口令</view>
                    <view class="card-btn pri" @tap="openOrderChannel(m.item.command)">立即下单</view>
                  </view>
                </view>
                <view class="reply-note">
                  <view class="reply-note-line">
                    <text class="rn-tag low">低佣提示</text>
                    <text>下单 5 分钟后会收到付款通知，没收到请发送订单编号。</text>
                  </view>
                  <view class="sys-act-row" style="margin-top: 16rpx">
                    <button class="sys-btn" open-type="contact">联系客服</button>
                  </view>
                </view>
              </view>

              <!-- 模板 3：抖音高佣查询成功 -->
              <view v-else-if="m.kind === 'tpl3'" class="bot-col">
                <view class="prod-card is-first">
                  <view class="prod-top">
                    <view class="prod-thumb">
                      <image class="prod-thumb-img" :src="m.item.img" mode="aspectFill" />
                      <view v-if="m.item.coupon" class="coupon-tag rb-num">{{ m.item.coupon }}</view>
                    </view>
                    <view class="prod-meta">
                      <view class="prod-title">
                        <view class="rb-plat-badge">
                          <image class="rb-plat-ico" src="/pages-rebate/static/logo-douyin.png" mode="aspectFill" />
                          <text>抖音</text>
                        </view>
                        <text>{{ m.item.title }}</text>
                      </view>
                      <view class="price-row">
                        <view class="price-left">
                          <text class="price-lbl">{{ m.item.priceLbl }}</text>
                          <text class="price-yen">¥</text>
                          <text class="price-num rb-num">{{ m.item.price }}</text>
                        </view>
                        <view class="rb-rebate-tag rb-num">
                          <text class="rb-rebate-k">预计返</text>
                          <text class="rb-rebate-v">{{ m.item.rebate }}</text>
                        </view>
                      </view>
                    </view>
                  </view>
                  <view class="card-btns">
                    <view class="card-btn sec" @tap="copyCommand(m.item.command)">复制口令</view>
                    <view class="card-btn pri" @tap="openOrderChannel(m.item.command)">立即下单</view>
                  </view>
                </view>
                <view class="reply-note">
                  <text class="rn-tag high">高佣好物</text>
                  <text>挖到宝啦！该抖音商品预计返 {{ m.item.rebate }}，下单 5 分钟后会收到付款通知~</text>
                </view>
              </view>

              <!-- 模板 4：抖音高低佣对比（默认选中高佣，可切换普通链接） -->
              <view v-else-if="m.kind === 'tpl4'" class="bot-col">
                <view class="prod-card is-first">
                  <view class="prod-top">
                    <view class="prod-thumb">
                      <image class="prod-thumb-img" :src="m.item.img" mode="aspectFill" />
                      <view v-if="m.item.coupon" class="coupon-tag rb-num">{{ m.item.coupon }}</view>
                    </view>
                    <view class="prod-meta">
                      <view class="prod-title">
                        <view class="rb-plat-badge">
                          <image class="rb-plat-ico" src="/pages-rebate/static/logo-douyin.png" mode="aspectFill" />
                          <text>抖音</text>
                        </view>
                        <text>{{ m.item.title }}</text>
                      </view>
                      <view class="price-row">
                        <view class="price-left">
                          <text class="price-lbl">{{ m.item.priceLbl }}</text>
                          <text class="price-yen">¥</text>
                          <text class="price-num rb-num">{{ m.item.price }}</text>
                        </view>
                      </view>
                    </view>
                  </view>

                  <view class="dual-compare rb-num">
                    <view
                      class="dual-box"
                      :class="{ selected: m.selectedMode !== 'normal' }"
                      @tap="selectDualMode(idx, 'high')"
                    >
                      <text class="dual-best-pill">推荐</text>
                      <view class="dual-k">
                        <view class="dual-radio"><view class="dual-radio-dot"></view></view>
                        <text>高佣活动</text>
                      </view>
                      <text class="dual-v">{{ m.item.highRebate }}</text>
                      <text class="dual-sub">专属高佣通道</text>
                    </view>
                    <view
                      class="dual-box"
                      :class="{ selected: m.selectedMode === 'normal' }"
                      @tap="selectDualMode(idx, 'normal')"
                    >
                      <view class="dual-k">
                        <view class="dual-radio"><view class="dual-radio-dot"></view></view>
                        <text>普通链接</text>
                      </view>
                      <text class="dual-v">{{ m.item.normalRebate }}</text>
                      <text class="dual-sub">常规抖音链接</text>
                    </view>
                  </view>

                  <view class="card-btns">
                    <view class="card-btn sec" @tap="copyDualCommand(m)">复制口令</view>
                    <view class="card-btn pri" @tap="orderDualCommand(m)">立即下单</view>
                  </view>
                </view>
                <view class="reply-note">
                  <text class="rn-tag dual">高低佣对比</text>
                  <text>已默认选中高佣活动，也可点击上方切换普通链接~</text>
                </view>
              </view>

              <!-- 模板 5：抖音推荐列表 -->
              <view v-else-if="m.kind === 'tpl5'" class="bot-col">
                <view class="rec-card is-first">
                  <view class="rec-head">
                    <text class="rec-title">抖音高佣推荐榜</text>
                    <text class="rec-sub">实时高返</text>
                  </view>
                  <view v-for="(x, rIdx) in m.recList" :key="rIdx" class="rec-row">
                    <image class="rec-thumb" :src="x.img" mode="aspectFill" />
                    <view class="rec-info">
                      <text class="rec-name">{{ x.title }}</text>
                      <view class="rec-meta rb-num">
                        <text class="rec-price">¥{{ x.price }}</text>
                        <text class="rec-reb">{{ x.reb }}</text>
                      </view>
                    </view>
                    <view class="rec-go" @tap="copyCommand(x.command)">去下单</view>
                  </view>
                </view>
                <view class="reply-note">
                  <text class="rn-tag rec">今日推荐</text>
                  <text>已为你精选 3 款抖音高佣爆款，点击上方按钮即可直接领券下单~</text>
                </view>
              </view>

              <!-- 通用系统 / 认领 / 状态 / 受限回复卡（模板 2/6/7/8/9/10/11 及黑名单温和提示） -->
              <view v-else-if="m.kind === 'sys'" class="bot-col">
                <view class="sys-card">
                  <view class="sys-head">
                    <text class="sys-pill" :class="m.pillCls">{{ m.pillTxt }}</text>
                  </view>
                  <text class="sys-title">{{ m.title }}</text>
                  <text class="sys-desc">{{ m.desc }}</text>
                  <view v-if="m.kvs && m.kvs.length" class="sys-kv rb-num">
                    <view v-for="(kv, kIdx) in m.kvs" :key="kIdx" class="sys-kv-row">
                      <text class="sys-kv-k">{{ kv[0] }}</text>
                      <text class="sys-kv-v" :class="kv[2] || ''">{{ kv[1] }}</text>
                    </view>
                  </view>
                  <view v-if="m.showCs || m.btn" class="sys-act-row">
                    <button v-if="m.showCs" class="sys-btn" open-type="contact">联系客服</button>
                    <view v-if="m.btn" class="sys-btn pri" @tap="handleSysBtn(m.btnAction)">{{ m.btn }}</view>
                  </view>
                </view>
              </view>
            </view>
          </view>
        </view>
      </scroll-view>

      <!-- 剪贴板识别浮卡 -->
      <view v-if="clipCard && !permBlacklisted" class="clip-detect-card">
        <image class="clip-thumb" :src="clipCard.img" mode="aspectFill" />
        <view class="clip-info">
          <view class="clip-kicker">
            <image class="clip-kicker-ico" src="/pages-rebate/static/logo-douyin.png" mode="aspectFill" />
            <text>识别到剪贴板抖音商品</text>
          </view>
          <text class="clip-title">{{ clipCard.title }}</text>
        </view>
        <view class="clip-act" @tap="queryClipboardCard">立即查询</view>
        <view class="clip-close" @tap="dismissClipCard">×</view>
      </view>

      <!-- 聊天区右下方：仅留「清空记录」 -->
      <view class="chat-foot-bar">
        <view
          class="util-chip"
          :class="{ disabled: messages.length === 0 }"
          @tap="openClearConfirm"
        >
          <image class="util-chip-ico" :src="icons.trashGray" mode="aspectFit" />
          <text>清空记录</text>
        </view>
      </view>
    </view>

    <!-- 底部大卡片粘贴区 -->
    <view class="paste-card-dock">
      <view class="paste-box-shell" :class="{ 'has-val': inputText.length > 0 }">
        <view class="paste-area-wrap">
          <textarea
            v-model="inputText"
            class="paste-textarea"
            placeholder="搜索商品链接（长按粘贴）"
            placeholder-style="color: #9A9194;"
            :show-confirm-bar="false"
            :maxlength="500"
            confirm-type="search"
            @confirm="submitHomeQuery"
          />
          <view v-if="inputText.length > 0" class="inp-clear" @tap="inputText = ''">×</view>
        </view>
        <view class="paste-helper-strip">
          <button class="paste-helper-btn" open-type="contact">
            <image class="helper-ico" :src="icons.headsetRed" mode="aspectFit" />
            <text>在线客服</text>
          </button>
          <text class="paste-helper-guide" @tap="showTutorial = true">新手教程 ›</text>
        </view>
      </view>
      <view class="paste-btn-row">
        <view class="p-pill-btn sec" @tap="pasteFromClipboard">粘贴内容</view>
        <view class="p-pill-btn pri" @tap="submitHomeQuery">一键搜索</view>
      </view>
    </view>

    <!-- 新手教程弹窗 -->
    <view v-if="showTutorial" class="rb-mask is-center" @tap="showTutorial = false">
      <view class="rb-modal" @tap.stop>
        <view class="modal-miaoj-wrap">
          <image class="modal-miaoj" src="/pages-rebate/static/miaoj/10-tutorial-guide.png" mode="aspectFit" />
        </view>
        <text class="modal-title">3 步拿抖音购物返利</text>
        <text class="modal-sub">支持抖音全平台商品查券、订单号绑定与好友分佣</text>
        <view class="tut-list">
          <view class="tut-item">
            <view class="tut-num">1</view>
            <view class="tut-txt">
              <text class="tut-t">复制抖音商品口令或链接</text>
              <text class="tut-d">在抖音商城、短视频或直播间点分享复制链接</text>
            </view>
          </view>
          <view class="tut-item">
            <view class="tut-num">2</view>
            <view class="tut-txt">
              <text class="tut-t">点「粘贴内容」一键查返利</text>
              <text class="tut-d">同款有高佣活动默认优先选中，也可手动切普通链接</text>
            </view>
          </view>
          <view class="tut-item">
            <view class="tut-num">3</view>
            <view class="tut-txt">
              <text class="tut-t">领券下单，5 分钟收付款通知</text>
              <text class="tut-d">没收到通知可直接发送订单编号绑定，收货结算后提现</text>
            </view>
          </view>
        </view>
        <view class="rb-btn-pri" @tap="showTutorial = false">我知道了，去查返利</view>
      </view>
    </view>

    <!-- 清空记录二次确认抽屉 -->
    <view v-if="showClearSheet" class="rb-mask" @tap="showClearSheet = false">
      <view class="rb-sheet" @tap.stop>
        <view class="rb-sh-head">
          <text class="rb-sh-title">清空查询记录？</text>
          <view class="rb-sh-close" @tap="showClearSheet = false">×</view>
        </view>
        <text class="clear-desc-1">将清空主页查询对话及最近 30 天查询记录，清空后无法恢复。</text>
        <text class="clear-desc-2">订单、好友关系、余额和提现记录不受影响。</text>
        <view class="rb-sh-btns">
          <view class="rb-sh-btn sec" @tap="showClearSheet = false">取消</view>
          <view class="rb-sh-btn pri" @tap="confirmClearAll">确认清空</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import navMixin from '../mixins/navMixin';
import ICONS from '../utils/icons';
import { rebateApi, USE_MOCK } from '../api/rebate';

export default {
  mixins: [navMixin],
  data() {
    return {
      icons: ICONS,
      inputText: '',
      messages: [],
      syncBadge: { unreadCount: 0, estRebate: 0 },
      clipCard: null,
      ignoredClipText: '',
      showSevenBar: false,
      showTutorial: false,
      showClearSheet: false,
      permBlacklisted: false,
      scrollTop: 0,
      sampleIdx: 0
    };
  },
  onLoad() {
    this.loadInitialData();
  },
  onShow() {
    this.refreshSyncBadge();
    this.checkClipboard();
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toFixed(2);
    },
    goSubPage(url) {
      uni.navigateTo({ url: url });
    },
    loadInitialData() {
      var self = this;
      rebateApi.getUserProfile().then(function(profile) {
        self.permBlacklisted = !!(profile && profile.permBlacklisted);
      }).catch(function() {});

      rebateApi.getChatList('home').then(function(list) {
        self.messages = (list || []).map(function(m) {
          return Object.assign({ expanded: false }, m);
        });
        self.scrollToBottom();
      });
    },
    refreshSyncBadge() {
      var self = this;
      rebateApi.getSyncBadge().then(function(res) {
        if (res) {
          self.syncBadge = res;
        }
      }).catch(function() {});
    },
    checkClipboard() {
      var self = this;
      if (this.permBlacklisted) {
        this.clipCard = null;
        return;
      }
      uni.getClipboardData({
        success: function(res) {
          var txt = (res && res.data || '').trim();
          if (!txt || txt === self.ignoredClipText) return;
          rebateApi.previewClipboard(txt).then(function(card) {
            self.clipCard = card || null;
          }).catch(function() {});
        }
      });
    },
    dismissClipCard() {
      if (this.clipCard && this.clipCard.rawText) {
        this.ignoredClipText = this.clipCard.rawText;
      }
      this.clipCard = null;
    },
    queryClipboardCard() {
      if (!this.clipCard) return;
      this.inputText = this.clipCard.rawText || this.clipCard.title;
      this.dismissClipCard();
      this.submitHomeQuery();
    },
    dismissSyncStrip() {
      this.syncBadge = { unreadCount: 0, estRebate: 0 };
      rebateApi.markSyncRead().catch(function() {});
    },
    openSyncedOrders() {
      this.dismissSyncStrip();
      uni.navigateTo({ url: '/pages-rebate/orders/index' });
    },
    onChatScrollTop() {
      if (this.messages.length > 0) {
        this.showSevenBar = true;
      }
    },
    scrollToBottom() {
      var self = this;
      this.$nextTick(function() {
        self.scrollTop = self.scrollTop === 99999 ? 99998 : 99999;
      });
    },
    toggleMsgExpand(idx) {
      if (this.messages[idx]) {
        this.$set(this.messages[idx], 'expanded', !this.messages[idx].expanded);
      }
    },
    selectDualMode(idx, mode) {
      if (this.messages[idx]) {
        this.$set(this.messages[idx], 'selectedMode', mode);
      }
    },
    pasteFromClipboard() {
      var self = this;
      uni.getClipboardData({
        success: function(res) {
          var txt = (res && res.data || '').trim();
          if (txt) {
            self.inputText = txt;
            uni.showToast({ title: '已粘贴，点「一键搜索」查询', icon: 'none' });
          } else if (USE_MOCK) {
            var samples = [
              '7.19 复制打开抖音，看看【官方旗舰店】无香型洗衣凝珠 60 颗家庭装 https://v.douyin.com/dual/',
              '4.82 复制打开抖音，看看【意式挂耳黑咖啡 20 袋装】 https://v.douyin.com/low/',
              '6948271039481209876',
              '推荐'
            ];
            self.inputText = samples[self.sampleIdx % samples.length];
            self.sampleIdx += 1;
            uni.showToast({ title: '剪贴板为空，已填入演示口令', icon: 'none' });
          } else {
            uni.showToast({ title: '剪贴板暂无内容', icon: 'none' });
          }
        },
        fail: function() {
          uni.showToast({ title: '请长按输入框直接粘贴', icon: 'none' });
        }
      });
    },
    tryDemoQuery() {
      this.inputText = '7.19 复制打开抖音，看看【官方旗舰店】无香型洗衣凝珠 60 颗家庭装 https://v.douyin.com/dual/';
      this.submitHomeQuery();
    },
    submitHomeQuery() {
      var val = (this.inputText || '').trim();
      if (!val) {
        uni.showToast({ title: '请先粘贴抖音商品链接、口令或订单编号', icon: 'none' });
        return;
      }
      var self = this;
      this.inputText = '';
      var loadingId = 'loading-' + Date.now();
      this.messages.push({ id: loadingId, kind: 'loading', time: '刚刚', userText: val, expanded: false });
      this.scrollToBottom();

      rebateApi.parseQuery(val).then(function(reply) {
        self.messages = self.messages.filter(function(item) { return item.id !== loadingId; });
        if (reply) {
          self.messages.push(Object.assign({ expanded: false }, reply));
        }
        self.scrollToBottom();
      }).catch(function() {
        self.messages = self.messages.filter(function(item) { return item.id !== loadingId; });
      });
    },
    copyCommand(cmd) {
      uni.setClipboardData({
        data: cmd || '复制打开抖音查看返利商品',
        success: function() {
          uni.showToast({ title: '已复制口令，打开抖音即可领券', icon: 'none' });
        }
      });
    },
    openOrderChannel(cmd) {
      this.copyCommand(cmd);
    },
    copyDualCommand(m) {
      var isHigh = m.selectedMode !== 'normal';
      this.copyCommand(isHigh ? m.item.highCommand : m.item.normalCommand);
    },
    orderDualCommand(m) {
      this.copyDualCommand(m);
    },
    handleSysBtn(action) {
      if (action === 'orders') {
        this.goSubPage('/pages-rebate/orders/index');
      } else if (action === 'withdraw') {
        this.goSubPage('/pages-rebate/withdraw/index');
      } else if (action === 'tutorial') {
        this.showTutorial = true;
      }
    },
    openClearConfirm() {
      if (this.messages.length === 0) return;
      this.showClearSheet = true;
    },
    confirmClearAll() {
      var self = this;
      rebateApi.clearChat().then(function() {
        self.showClearSheet = false;
        self.messages = [];
        self.showSevenBar = false;
        uni.showToast({ title: '已清空查询记录', icon: 'none' });
      });
    }
  }
};
</script>

<style lang="scss" scoped>
@import '../styles/tokens.scss';

.home-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.top-clean {
  flex-shrink: 0;
  background: linear-gradient(180deg, #FFF9FA 0%, #FFFFFF 76%);
  border-bottom: 1rpx solid #EFE8EA;
}

.hb-nav {
  display: flex;
  align-items: center;
  padding-left: 20rpx;
  box-sizing: border-box;
}

.hb-back {
  width: 44rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  flex-shrink: 0;
}

.hb-back-ico {
  width: 20rpx;
  height: 34rpx;
}

.hb-emblem-dy {
  width: 58rpx;
  height: 58rpx;
  border-radius: 16rpx;
  overflow: hidden;
  flex-shrink: 0;
  border: 3rpx solid #FFFFFF;
  box-shadow: 0 6rpx 16rpx rgba(22, 24, 35, 0.16);
  background-color: #161823;
  margin-right: 16rpx;
}

.hb-emblem-img {
  width: 100%;
  height: 100%;
}

.hb-text-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.hb-title-row {
  display: flex;
  align-items: center;
}

.hb-wordmark {
  font-size: 38rpx;
  font-weight: 900;
  color: #191517;
  line-height: 1.1;
}

.hb-wordmark.is-brand {
  color: $brand-primary;
}

.live-pill {
  display: inline-flex;
  align-items: center;
  height: 34rpx;
  padding: 0 12rpx;
  border-radius: 999rpx;
  background-color: $brand-tint;
  border: 1rpx solid #F2CAD3;
  color: #D42C4A;
  font-size: 19rpx;
  font-weight: 800;
  margin-left: 12rpx;
}

.live-dot {
  width: 9rpx;
  height: 9rpx;
  border-radius: 50%;
  background-color: $brand-primary;
  margin-right: 6rpx;
}

.hb-sub {
  font-size: 21rpx;
  color: #948B8E;
  margin-top: 4rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.top-actions-4 {
  display: flex;
  padding: 8rpx 24rpx 20rpx;
  gap: 12rpx;
}

.top-btn {
  flex: 1;
  height: 68rpx;
  border-radius: 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  font-weight: 600;
  white-space: nowrap;
}

.top-btn-ico {
  width: 25rpx;
  height: 25rpx;
  margin-right: 7rpx;
}

.top-btn.sec {
  background-color: #FFFFFF;
  color: #2D2528;
  border: 1rpx solid #E8E0E3;
}

.top-btn.inv {
  background-color: #FFF5F7;
  color: #D42C4A;
  border: 1rpx solid #F4CAD4;
}

.top-btn.pri {
  background-color: $brand-primary;
  color: #FFFFFF;
}

/* 顶部订单同步轻条 */
.order-sync-strip {
  margin: 14rpx 24rpx 0;
  height: 68rpx;
  padding: 0 14rpx 0 22rpx;
  border-radius: 20rpx;
  background-color: #FFFFFF;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.os-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background-color: #D9861C;
  margin-right: 14rpx;
  flex-shrink: 0;
}

.os-text {
  flex: 1;
  min-width: 0;
  font-size: 24rpx;
  color: $text-3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.os-st,
.os-amt {
  font-weight: 800;
  color: #B86B14;
}

.os-go {
  font-size: 23rpx;
  font-weight: 600;
  color: #B86B14;
  margin-left: 12rpx;
  flex-shrink: 0;
}

.os-sep {
  width: 1rpx;
  height: 22rpx;
  background-color: #EDE6E8;
  margin: 0 12rpx;
  flex-shrink: 0;
}

.os-close {
  width: 40rpx;
  height: 40rpx;
  color: #A69EA1;
  font-size: 30rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 聊天区 */
.chat-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.chat-scroll {
  flex: 1;
  min-height: 0;
  box-sizing: border-box;
}

.chat-list {
  padding: 20rpx 24rpx 12rpx;
}

.seven-bar {
  margin: 0 auto 18rpx;
  padding: 8rpx 20rpx;
  border-radius: 999rpx;
  background-color: #EFEBEC;
  color: #8A8185;
  font-size: 21rpx;
  text-align: center;
  width: fit-content;
}

.chat-time {
  text-align: center;
  font-size: 22rpx;
  color: $text-4;
  margin: 4rpx 0 18rpx;
}

.msg-right {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 18rpx;
}

.user-bubble {
  max-width: 548rpx;
  padding: 16rpx 22rpx;
  border-radius: 26rpx 8rpx 26rpx 26rpx;
  background-color: #F9ECEE;
  border: 1rpx solid #F0DCE0;
  color: #2C1D20;
  font-size: 25rpx;
  line-height: 1.5;
  font-weight: 500;
  word-break: break-all;
}

.user-bubble.is-clamp {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.msg-left {
  display: flex;
  align-items: flex-start;
  margin-bottom: 20rpx;
}

.bot-avatar {
  width: 60rpx;
  height: 60rpx;
  border-radius: 18rpx;
  background-color: #FFF6EC;
  border: 1rpx solid #F4D8C8;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-right: 16rpx;
  margin-top: 4rpx;
  overflow: hidden;
}

.bot-avatar-img {
  width: 56rpx;
  height: 56rpx;
}

.bot-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.loading-bubble {
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 16rpx 24rpx 16rpx 18rpx;
  display: inline-flex;
  align-items: center;
}

.loading-img {
  width: 56rpx;
  height: 56rpx;
  margin-right: 14rpx;
}

.loading-txt {
  font-size: 24rpx;
  font-weight: 600;
  color: $text-2;
}

.prod-card,
.rec-card,
.reply-note,
.sys-card {
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 20rpx 22rpx;
}

.prod-card.is-first,
.rec-card.is-first,
.sys-card {
  border-radius: 8rpx 28rpx 28rpx 28rpx;
}

.reply-note {
  border-radius: 24rpx;
  padding: 16rpx 22rpx;
  font-size: 24rpx;
  color: $text-2;
  line-height: 1.55;
}

.rn-tag {
  display: inline-block;
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
  font-size: 20rpx;
  font-weight: 700;
  margin-right: 10rpx;
}

.rn-tag.low { background-color: #F4F2F4; color: #6E656A; }
.rn-tag.high, .rn-tag.rec { background-color: $brand-tint-strong; color: #D42C4A; }
.rn-tag.dual { background-color: #FFF3E0; color: #B26815; }

.prod-top {
  display: flex;
  margin-bottom: 18rpx;
}

.prod-thumb {
  position: relative;
  width: 148rpx;
  height: 148rpx;
  border-radius: 18rpx;
  overflow: hidden;
  flex-shrink: 0;
  background-color: #F4F5F7;
  margin-right: 20rpx;
}

.prod-thumb-img {
  width: 100%;
  height: 100%;
}

.coupon-tag {
  position: absolute;
  left: 0;
  bottom: 0;
  background-color: $brand-primary;
  color: #FFFFFF;
  font-size: 20rpx;
  font-weight: 700;
  padding: 4rpx 12rpx;
  border-top-right-radius: 14rpx;
}

.prod-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.prod-title {
  font-size: 25rpx;
  font-weight: 600;
  line-height: 1.4;
  color: $text-1;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.price-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8rpx;
}

.price-left {
  display: flex;
  align-items: baseline;
}

.price-lbl {
  font-size: 21rpx;
  color: #8D8588;
  margin-right: 6rpx;
}

.price-yen {
  font-size: 22rpx;
  font-weight: 700;
  color: $text-1;
}

.price-num {
  font-size: 33rpx;
  font-weight: 800;
  color: $text-1;
}

.dual-compare {
  display: flex;
  gap: 14rpx;
  margin-bottom: 18rpx;
}

.dual-box {
  flex: 1;
  border-radius: 18rpx;
  padding: 16rpx 18rpx;
  border: 2rpx solid #EAE2E5;
  background-color: #FAF8F9;
  position: relative;
  display: flex;
  flex-direction: column;
}

.dual-box.selected {
  background-color: #FFF5F7;
  border: 3rpx solid $brand-primary;
}

.dual-best-pill {
  position: absolute;
  top: -2rpx;
  right: -2rpx;
  background-color: $brand-primary;
  color: #FFFFFF;
  font-size: 18rpx;
  font-weight: 700;
  padding: 2rpx 12rpx;
  border-radius: 0 16rpx 0 12rpx;
}

.dual-k {
  display: flex;
  align-items: center;
  font-size: 21rpx;
  color: #7C7377;
  font-weight: 600;
  margin-bottom: 4rpx;
}

.dual-box.selected .dual-k {
  color: #C72947;
}

.dual-radio {
  width: 24rpx;
  height: 24rpx;
  border-radius: 50%;
  border: 3rpx solid #C8C0C3;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 8rpx;
}

.dual-box.selected .dual-radio {
  border-color: $brand-primary;
  background-color: $brand-primary;
}

.dual-radio-dot {
  width: 9rpx;
  height: 9rpx;
  border-radius: 50%;
  background-color: transparent;
}

.dual-box.selected .dual-radio-dot {
  background-color: #FFFFFF;
}

.dual-v {
  font-size: 31rpx;
  font-weight: 800;
  color: $text-1;
}

.dual-box.selected .dual-v {
  color: $brand-primary;
}

.dual-sub {
  font-size: 20rpx;
  color: #9A9194;
  margin-top: 2rpx;
}

.card-btns {
  display: flex;
  gap: 16rpx;
}

.card-btn {
  flex: 1;
  height: 68rpx;
  border-radius: 17rpx;
  font-size: 25rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-btn.sec {
  background-color: #FFFFFF;
  color: #2F272A;
  border: 1rpx solid #E5DDE0;
}

.card-btn.pri {
  flex: 1.15;
  background-color: $brand-primary;
  color: #FFFFFF;
}

/* 推荐列表卡 */
.rec-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 14rpx;
  border-bottom: 1rpx solid $border-div;
  margin-bottom: 12rpx;
}

.rec-title {
  font-size: 25rpx;
  font-weight: 800;
}

.rec-sub {
  font-size: 21rpx;
  color: $brand-primary;
  font-weight: 600;
}

.rec-row {
  display: flex;
  align-items: center;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #F5EFF1;
}

.rec-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.rec-thumb {
  width: 88rpx;
  height: 88rpx;
  border-radius: 14rpx;
  margin-right: 16rpx;
  flex-shrink: 0;
}

.rec-info {
  flex: 1;
  min-width: 0;
  margin-right: 12rpx;
}

.rec-name {
  display: block;
  font-size: 24rpx;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 6rpx;
}

.rec-meta {
  display: flex;
  align-items: center;
}

.rec-price {
  font-size: 22rpx;
  font-weight: 800;
  margin-right: 12rpx;
}

.rec-reb {
  font-size: 21rpx;
  font-weight: 700;
  color: $brand-primary;
  background-color: $brand-tint;
  padding: 2rpx 10rpx;
  border-radius: 8rpx;
}

.rec-go {
  height: 52rpx;
  line-height: 52rpx;
  padding: 0 18rpx;
  border-radius: 14rpx;
  background-color: $brand-primary;
  color: #FFFFFF;
  font-size: 22rpx;
  font-weight: 700;
  flex-shrink: 0;
}

/* 系统通知 / 认领 / 受限卡 */
.sys-head {
  margin-bottom: 12rpx;
}

.sys-pill {
  display: inline-block;
  padding: 4rpx 14rpx;
  border-radius: 10rpx;
  font-size: 21rpx;
  font-weight: 700;
}

.sys-pill.ok { background-color: #EFF8F2; color: #1E7F4B; }
.sys-pill.wait { background-color: #FFF6EB; color: #B26815; }
.sys-pill.pay { background-color: $brand-tint; color: #D42C4A; }
.sys-pill.muted { background-color: #F3F2F4; color: #7C757A; }

.sys-title {
  display: block;
  font-size: 26rpx;
  font-weight: 700;
  color: $text-1;
  margin-bottom: 8rpx;
}

.sys-desc {
  display: block;
  font-size: 23rpx;
  color: #6E6569;
  line-height: 1.55;
  margin-bottom: 16rpx;
}

.sys-kv {
  background-color: #FAF8F9;
  border-radius: 18rpx;
  padding: 12rpx 18rpx;
  margin-bottom: 16rpx;
}

.sys-kv-row {
  display: flex;
  justify-content: space-between;
  padding: 4rpx 0;
  font-size: 23rpx;
}

.sys-kv-k {
  color: #8A8185;
  flex-shrink: 0;
  margin-right: 16rpx;
}

.sys-kv-v {
  color: $text-1;
  font-weight: 600;
  text-align: right;
}

.sys-kv-v.em,
.sys-kv-v.ok {
  color: $brand-primary;
  font-weight: 800;
}

.sys-act-row {
  display: flex;
  gap: 14rpx;
}

.sys-btn {
  flex: 1;
  height: 62rpx;
  line-height: 62rpx;
  border-radius: 16rpx;
  font-size: 24rpx;
  font-weight: 600;
  text-align: center;
  border: 1rpx solid #E5DDE0;
  background-color: #FFFFFF;
  color: $text-2;
  padding: 0;
  margin: 0;
}

.sys-btn::after {
  border: none;
}

.sys-btn.pri {
  background-color: $brand-tint;
  border-color: $brand-tint-border;
  color: #D42C4A;
  font-weight: 700;
}

/* 空态 */
.emo-wrap {
  padding: 36rpx 28rpx 20rpx;
}

.emo-hero {
  text-align: center;
  margin-bottom: 8rpx;
}

.emo-title {
  display: block;
  font-size: 34rpx;
  font-weight: 800;
  color: #1A1517;
  margin-bottom: 6rpx;
}

.emo-sub {
  display: block;
  font-size: 23rpx;
  color: #7C7377;
}

.emo-peek-row {
  display: flex;
  justify-content: center;
  margin: 6rpx 0 -14rpx;
}

.emo-peek-img {
  width: 140rpx;
  height: 140rpx;
}

.emo-card {
  background-color: #FFFFFF;
  border-radius: 30rpx;
  padding: 22rpx 24rpx 18rpx;
  margin-bottom: 18rpx;
}

.emo-step {
  display: flex;
  align-items: center;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #F6F0F2;
}

.emo-step:last-child {
  border-bottom: none;
}

.emo-step-ico {
  width: 48rpx;
  height: 48rpx;
  border-radius: 14rpx;
  background-color: #FDF2F4;
  border: 1rpx solid #F5D5DD;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 18rpx;
  flex-shrink: 0;
}

.emo-step-ico-img {
  width: 24rpx;
  height: 24rpx;
}

.emo-step-t {
  display: block;
  font-size: 25rpx;
  font-weight: 700;
  color: $text-1;
}

.emo-step-d {
  display: block;
  font-size: 21rpx;
  color: #8A8185;
  margin-top: 3rpx;
}

.emo-btns {
  display: flex;
  gap: 16rpx;
}

.emo-btn {
  flex: 1;
  height: 68rpx;
  border-radius: 18rpx;
  font-size: 25rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.emo-btn.sec {
  background-color: #FFFFFF;
  color: $text-2;
  border: 1rpx solid #E5DDE0;
}

.emo-btn.pri {
  background-color: $brand-primary;
  color: #FFFFFF;
}

/* 剪贴板浮卡 + 清空记录 + 底部粘贴大卡 */
.clip-detect-card {
  margin: 0 24rpx 12rpx;
  padding: 16rpx 18rpx;
  border-radius: 24rpx;
  background-color: #FFFFFF;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.clip-thumb {
  width: 76rpx;
  height: 76rpx;
  border-radius: 14rpx;
  margin-right: 16rpx;
  flex-shrink: 0;
}

.clip-info {
  flex: 1;
  min-width: 0;
  margin-right: 12rpx;
}

.clip-kicker {
  display: flex;
  align-items: center;
  font-size: 20rpx;
  font-weight: 700;
  color: #D42C4A;
  margin-bottom: 4rpx;
}

.clip-kicker-ico {
  width: 22rpx;
  height: 22rpx;
  border-radius: 5rpx;
  margin-right: 8rpx;
}

.clip-title {
  display: block;
  font-size: 23rpx;
  font-weight: 600;
  color: $text-1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.clip-act {
  height: 56rpx;
  line-height: 56rpx;
  padding: 0 20rpx;
  border-radius: 16rpx;
  background-color: $brand-primary;
  color: #FFFFFF;
  font-size: 23rpx;
  font-weight: 700;
  flex-shrink: 0;
}

.clip-close {
  width: 40rpx;
  height: 40rpx;
  color: #A69EA1;
  font-size: 30rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 8rpx;
}

.chat-foot-bar {
  padding: 6rpx 24rpx 12rpx;
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
}

.util-chip {
  display: inline-flex;
  align-items: center;
  height: 52rpx;
  padding: 0 18rpx;
  border-radius: 999rpx;
  background-color: #FFFFFF;
  border: 1rpx solid #E8E0E3;
  color: #8A8185;
  font-size: 23rpx;
}

.util-chip.disabled {
  opacity: 0.4;
}

.util-chip-ico {
  width: 24rpx;
  height: 24rpx;
  margin-right: 8rpx;
}

.paste-card-dock {
  margin: 0 20rpx calc(20rpx + env(safe-area-inset-bottom));
  padding: 20rpx;
  background-color: #FFFFFF;
  border-radius: 32rpx;
  flex-shrink: 0;
}

.paste-box-shell {
  border-radius: 22rpx;
  overflow: hidden;
  border: 1rpx solid #EDE5E8;
  margin-bottom: 18rpx;
}

.paste-box-shell.has-val {
  border-color: #F0B6C4;
}

.paste-area-wrap {
  position: relative;
  background-color: #F2F0F1;
  padding: 18rpx 56rpx 16rpx 22rpx;
}

.paste-box-shell.has-val .paste-area-wrap {
  background-color: #FFFFFF;
}

.paste-textarea {
  width: 100%;
  height: 88rpx;
  font-size: 25rpx;
  line-height: 1.45;
  color: $text-1;
}

.inp-clear {
  position: absolute;
  top: 16rpx;
  right: 16rpx;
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

.paste-helper-strip {
  height: 62rpx;
  padding: 0 22rpx;
  background-color: #FDF2F4;
  border-top: 1rpx solid #F6E2E7;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.paste-helper-btn {
  display: inline-flex;
  align-items: center;
  background: transparent;
  border: none;
  padding: 0;
  margin: 0;
  font-size: 23rpx;
  font-weight: 600;
  color: #C73A54;
  line-height: 1;
}

.paste-helper-btn::after {
  border: none;
}

.helper-ico {
  width: 26rpx;
  height: 26rpx;
  margin-right: 8rpx;
}

.paste-helper-guide {
  font-size: 23rpx;
  color: #8A515E;
}

.paste-btn-row {
  display: flex;
  gap: 18rpx;
}

.p-pill-btn {
  flex: 1;
  height: 74rpx;
  border-radius: 999rpx;
  font-size: 27rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.p-pill-btn.sec {
  background-color: #FFFFFF;
  color: $brand-primary;
  border: 2rpx solid #EC778D;
}

.p-pill-btn.pri {
  background: linear-gradient(180deg, $brand-top 0%, $brand-bot 100%);
  color: #FFFFFF;
}

/* 弹窗内部 */
.modal-miaoj-wrap {
  display: flex;
  justify-content: center;
  margin-bottom: 12rpx;
}

.modal-miaoj {
  width: 156rpx;
  height: 156rpx;
}

.modal-title {
  display: block;
  text-align: center;
  font-size: 33rpx;
  font-weight: 800;
  margin-bottom: 6rpx;
}

.modal-sub {
  display: block;
  text-align: center;
  font-size: 24rpx;
  color: #8A8185;
  margin-bottom: 24rpx;
}

.tut-list {
  background-color: #FAF8F9;
  border: 1rpx solid #F0E8EB;
  border-radius: 26rpx;
  padding: 20rpx 24rpx;
  margin-bottom: 28rpx;
}

.tut-item {
  display: flex;
  padding: 14rpx 0;
  border-bottom: 1rpx solid #F3ECEF;
}

.tut-item:last-child {
  border-bottom: none;
}

.tut-num {
  width: 40rpx;
  height: 40rpx;
  border-radius: 12rpx;
  background-color: $brand-primary;
  color: #FFFFFF;
  font-size: 22rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.tut-t {
  display: block;
  font-size: 26rpx;
  font-weight: 700;
}

.tut-d {
  display: block;
  font-size: 22rpx;
  color: #847B7F;
  margin-top: 4rpx;
}

.clear-desc-1 {
  display: block;
  font-size: 27rpx;
  color: $text-2;
  line-height: 1.6;
  margin-bottom: 14rpx;
}

.clear-desc-2 {
  display: block;
  font-size: 24rpx;
  color: #8A8185;
  margin-bottom: 32rpx;
}
</style>
