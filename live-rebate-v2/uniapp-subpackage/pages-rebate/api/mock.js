/**
 * 抖音返利分包 · 本地 Mock 数据与交互状态（供联调前开箱即跑演示）
 * 正式联调时在 api/rebate.js 中将 USE_MOCK 改为 false 即可一键切换真实后端接口。
 */

const mockState = {
  user: {
    userId: 'U10087',
    nickname: '张小雨',
    inviteCode: 'DY8866',
    privacyProtect: false,
    permBlacklisted: false,
    alipayBound: true,
    alipayAcct: '13800138000',
    alipayName: '张小雨',
    balance: 134.60,
    withdrawn: 320.00,
    clawbackDebt: 0
  },
  syncBadge: {
    unreadCount: 3,
    estRebate: 15.20
  },
  withdrawConfig: {
    minAmount: 1,
    maxAmount: 5000,
    feeRate: 0,
    dailyRemaining: 3,
    rewardEnabled: true,
    rewardTiers: [
      { threshold: 100, reward: 2 },
      { threshold: 200, reward: 5 },
      { threshold: 400, reward: 12 },
      { threshold: 500, reward: 15 }
    ]
  },
  inviteOverview: {
    rewardSlotEnabled: false,
    inviteRewardAmt: 0,
    commissionTotal: 86.40,
    friendCount: 4,
    ticker: [
      '小*花 贡献 ¥12.60 好友返利',
      '阿*哥 贡献 ¥18.40 好友返利',
      '林*儿 贡献 ¥9.80 好友返利',
      '周*宇 贡献 ¥24.50 好友返利'
    ],
    shareTitle: '买抖音先查券！隐藏优惠 + 现金返利直接提支付宝',
    shareImageUrl: '/pages-rebate/static/wx-share-card-final.jpg'
  },
  friends: [
    { friendId: 'F01', name: '小*花', joined: '2026-12-15 19:22', orders: 3, contrib: 32.80 },
    { friendId: 'F02', name: '阿*哥', joined: '2026-12-12 11:05', orders: 2, contrib: 21.40 },
    { friendId: 'F03', name: '周*逛', joined: '2026-12-08 20:41', orders: 2, contrib: 18.90 },
    { friendId: 'F04', name: '林*夏', joined: '2026-12-03 14:16', orders: 1, contrib: 13.30 }
  ],
  chatCleared: false,
  messages: [
    {
      id: 'm1',
      kind: 'tpl4',
      selectedMode: 'high',
      time: '今天 16:12',
      userText: '4.82 复制打开抖音，看看【官方旗舰店】无香型洗衣凝珠 60 颗家庭装 https://v.douyin.com/iY9xK2p/',
      item: {
        img: '/pages-rebate/static/mock/laundry-pods.jpg',
        coupon: '券 ¥30',
        title: '无香型洗衣凝珠 60 颗家庭装 4 倍洁净留香 抖音专享',
        priceLbl: '券后价',
        price: '59.90',
        normalRebate: '¥4.20',
        highRebate: '¥12.60',
        normalCommand: '3.20 复制打开抖音普通通道 https://v.douyin.com/normal/',
        highCommand: '7.19 复制打开抖音高佣通道 https://v.douyin.com/high/'
      }
    }
  ],
  history: [
    {
      id: 'h1',
      time: '今天 16:12',
      queryText: '【抖音】无香型洗衣凝珠 60 颗家庭装 高低佣对比',
      item: {
        img: '/pages-rebate/static/mock/laundry-pods.jpg',
        coupon: '券 ¥30',
        title: '无香型洗衣凝珠 60 颗家庭装 4 倍洁净留香',
        priceLbl: '券后价',
        price: '59.90',
        rebate: '¥12.60',
        command: '7.19 复制打开抖音高佣通道 https://v.douyin.com/high/'
      }
    },
    {
      id: 'h2',
      time: '12 月 14 日 19:08',
      queryText: '抖音运动防汗挂耳式蓝牙耳机商品口令',
      item: {
        img: '/pages-rebate/static/mock/earbuds.jpg',
        coupon: '',
        title: '挂耳式蓝牙耳机 轻量佩戴 运动防汗款',
        priceLbl: '参考价',
        price: '89.00',
        rebate: '¥3.00',
        command: '9.12 复制打开抖音耳机通道 https://v.douyin.com/earbuds/'
      }
    }
  ],
  orders: [
    { id: 'DY202612170018-01', src: 'friend', friendId: 'F01', friendName: '小*花', time: '2026-12-17 15:40', receivedAt: '', estSettleAt: '', settledAt: '', invalidAt: '', st: 'pending', stLbl: '已付款', img: '/pages-rebate/static/mock/drip-coffee.jpg', title: '意式挂耳黑咖啡 20 袋 0 蔗糖醇香手冲提神', paid: '39.90', rebateLbl: '返利', rebate: '¥1.44', offset: 0, actual: 1.44, foot: '好友下单 · 待确认收货后同步进入结算', detailNote: '来自好友 小*花 的抖音订单，与好友订单同步等待并结算' },
    { id: 'DY202612170015-01', src: 'friend', friendId: 'F02', friendName: '阿*哥', privacyHidden: true, time: '2026-12-17 14:20', receivedAt: '2026-12-19 11:05', estSettleAt: '2026-12-26 11:05', settledAt: '2026-12-26 11:06', invalidAt: '', st: 'settled', stLbl: '已结算', img: '/pages-rebate/static/mock/earbuds.jpg', title: '挂耳式蓝牙耳机 轻量佩戴 运动防汗款', paid: '129.00', rebateLbl: '返利', rebate: '¥6.40', offset: 0, actual: 6.40, foot: '好友已开启隐私保护 · 已入可提现余额 ¥6.40', detailNote: '好友 阿*哥 已开启隐私保护（隐藏商品图与标题），返利正常结算入账' },
    { id: 'DY202612160022-01', src: 'friend', friendId: 'F01', friendName: '小*花', time: '2026-12-16 20:11', receivedAt: '2026-12-18 16:30', estSettleAt: '2026-12-25 16:30', settledAt: '2026-12-25 16:31', invalidAt: '', st: 'settled', stLbl: '已结算', img: '/pages-rebate/static/mock/laundry-pods.jpg', title: '无香型洗衣凝珠 60 颗家庭装 4 倍洁净留香', paid: '59.90', rebateLbl: '返利', rebate: '¥12.60', offset: 0, actual: 12.60, foot: '好友订单已结算 · 已入可提现余额 ¥12.60', detailNote: '来自好友 小*花 的提成返利，已同步结算入账' },
    { id: 'DY202612150098-01', src: 'friend', friendId: 'F01', friendName: '小*花', time: '2026-12-15 21:04', receivedAt: '2026-12-17 09:18', estSettleAt: '2026-12-24 09:18', settledAt: '2026-12-24 09:20', invalidAt: '', st: 'settled', stLbl: '已结算', img: '/pages-rebate/static/mock/earbuds.jpg', title: '挂耳式蓝牙耳机 运动防汗降噪款', paid: '129.00', rebateLbl: '返利', rebate: '¥18.76', offset: 0, actual: 18.76, foot: '好友订单已结算 · 已入可提现余额 ¥18.76', detailNote: '来自好友 小*花 的提成返利，已同步结算入账' },
    { id: 'DY202612170012-01', src: 'self', time: '2026-12-17 10:26', receivedAt: '', estSettleAt: '', settledAt: '', invalidAt: '', st: 'pending', stLbl: '已付款', img: '/pages-rebate/static/mock/laundry-pods.jpg', title: '无香型洗衣凝珠 60 颗 家庭装 抖音专享', paid: '59.90', rebateLbl: '预计返', rebate: '¥12.60', offset: 0, actual: 12.60, foot: '待确认收货 · 收货后进入结算', detailNote: '确认收货后将自动进入结算等待流程，预计到账时间会在收货后更新' },
    { id: 'DY202612140009-01', src: 'self', time: '2026-12-14 13:20', receivedAt: '2026-12-15 14:00', estSettleAt: '2026-12-22 14:00', settledAt: '', invalidAt: '', st: 'pending', stLbl: '已收货', img: '/pages-rebate/static/mock/drip-coffee.jpg', title: '三只松鼠每日坚果 750g 30 袋 抖音特惠装', paid: '89.00', rebateLbl: '返利', rebate: '¥8.20', offset: 0, actual: 8.20, foot: '等待结算 · 预计 12 月 22 日 14:00 到账余额', detailNote: '已确认收货，满结算等待期后自动入账余额' },
    { id: 'DY202612060004-01', src: 'self', time: '2026-12-06 18:05', receivedAt: '', estSettleAt: '', settledAt: '', invalidAt: '2026-12-07 09:18', st: 'invalid', stLbl: '已失效', img: '/pages-rebate/static/mock/earbuds.jpg', title: '运动蓝牙耳机 降噪升级款', paid: '89.00', rebateLbl: '', rebate: '¥0.00', offset: 0, actual: 0, foot: '返利已失效', detailNote: '订单已取消或退款，返利已失效' },
    { id: 'DY202611280003-01', src: 'self', time: '2026-11-28 12:10', receivedAt: '2026-11-30 09:42', estSettleAt: '2026-12-07 09:42', settledAt: '2026-12-07 09:43', invalidAt: '', st: 'settled', stLbl: '已结算', img: '/pages-rebate/static/mock/laundry-pods.jpg', title: '无香型洗衣凝珠 60 颗 家庭装 深层洁净', paid: '59.90', rebateLbl: '已返', rebate: '¥10.00', offset: 6.00, actual: 4.00, foot: '已结算 · 抵扣 ¥6.00，实际入余额 ¥4.00', detailNote: '已结算并自动抵扣部分待抵扣欠款' }
  ],
  ledger: [
    { id: 'FRD-INC-01', type: 'friend', isFriend: true, title: '好友返利到账', subTag: '', desc: '12 月 16 日 19:15 · 好友 阿*哥 抖音订单提成', amt: '+¥6.40', plus: true },
    { id: 'WD-DEMO-001', type: 'withdraw', title: '提现申请', subTag: '· 打款失败', desc: '12 月 15 日 14:35 · 打款未成功 · WD-DEMO-001', amt: '-¥120.00', plus: false, failReason: '支付宝账号与实名姓名不匹配', returned: '¥120.00' },
    { id: 'WD-RET-001', type: 'withdraw', title: '提现退回', subTag: '', desc: '12 月 15 日 14:35 · 关联 WD-DEMO-001', amt: '+¥120.00', plus: true },
    { id: 'INC-001', type: 'income', title: '返利到账', subTag: '', desc: '12 月 14 日 16:32 · 抖音商品返利', amt: '+¥8.20', plus: true },
    { id: 'FRD-CLW-01', type: 'clawback', isFriend: true, title: '好友返利扣回', subTag: '', desc: '12 月 12 日 10:15 · 好友订单售后维权扣回', amt: '-¥1.80', plus: false },
    { id: 'RWD-001', type: 'income', title: '提现奖励到账', subTag: '', desc: '12 月 10 日 14:21 · 单笔满 ¥200 提现奖励', amt: '+¥5.00', plus: true }
  ]
};

function delay(data, ms) {
  return new Promise(function(resolve) {
    setTimeout(function() {
      resolve(JSON.parse(JSON.stringify(data)));
    }, ms || 120);
  });
}

function buildParsedReply(text) {
  var id = 'm-' + Date.now();
  if (mockState.user.permBlacklisted) {
    return {
      id: id,
      kind: 'sys',
      time: '刚刚',
      userText: text,
      pillCls: 'muted',
      pillTxt: '服务暂不可用',
      showCs: true,
      title: '当前账号暂无法使用查券返利服务',
      desc: '您当前的账号暂不支持查券、订单认领与提现功能，历史订单与余额仍可正常查看。如有疑问请点击下方联系在线客服核实。'
    };
  }
  if (/^\d{16,22}$/.test(text)) {
    if (text.endsWith('9')) {
      return {
        id: id, kind: 'sys', time: '刚刚', userText: text,
        pillCls: 'wait', pillTxt: '抖音订单已被绑定', showCs: true,
        title: '该抖音订单已被绑定归属',
        desc: '该订单号已归属于其他账号或您本人已绑定，无法重复认领。如有疑问请联系客服协助核实。',
        kvs: [['查询订单号', text], ['校验结果', '已归属 · 不可重复绑定']]
      };
    }
    if (text.endsWith('0')) {
      return {
        id: id, kind: 'sys', time: '刚刚', userText: text,
        pillCls: 'muted', pillTxt: '抖音找不到订单', showCs: true,
        title: '暂未查到该笔抖音订单',
        desc: '请确认是否通过本小程序转链下单；如刚付款，请等待 5 分钟后再发送订单编号重试（今日剩余 8 次）。',
        kvs: [['查询订单号', text], ['查询结果', '暂未查到该订单']],
        btn: '新手教程', btnAction: 'tutorial'
      };
    }
    return {
      id: id, kind: 'sys', time: '刚刚', userText: text,
      pillCls: 'ok', pillTxt: '抖音订单绑定成功', showCs: false,
      title: '订单绑定成功，返利已锁定！',
      desc: '已成功认领该抖音订单并写入「我的订单」，确认收货满等待期后自动结算至可提现余额。',
      kvs: [['抖音订单号', text], ['商品名称', '可复美胶原棒次抛精华 5 支装'], ['预计返利', '¥11.34', 'em']],
      btn: '查看我的订单', btnAction: 'orders'
    };
  }
  if (/推荐|爆款/.test(text)) {
    return {
      id: id, kind: 'tpl5', time: '刚刚', userText: text,
      recList: [
        { img: '/pages-rebate/static/mock/laundry-pods.jpg', title: '无香型洗衣凝珠 60 颗家庭装 抖音专享', price: '59.90', reb: '返 ¥12.60', command: '7.19 复制打开抖音 https://v.douyin.com/r1/' },
        { img: '/pages-rebate/static/mock/drip-coffee.jpg', title: '三只松鼠每日坚果 750g 30 袋装', price: '89.00', reb: '返 ¥9.80', command: '8.11 复制打开抖音 https://v.douyin.com/r2/' },
        { img: '/pages-rebate/static/mock/earbuds.jpg', title: '运动防汗挂耳式蓝牙耳机 升级款', price: '129.00', reb: '返 ¥11.40', command: '9.24 复制打开抖音 https://v.douyin.com/r3/' }
      ]
    };
  }
  if (/高低|凝珠|活动/.test(text)) {
    return {
      id: id, kind: 'tpl4', selectedMode: 'high', time: '刚刚', userText: text,
      item: {
        img: '/pages-rebate/static/mock/laundry-pods.jpg', coupon: '券 ¥30',
        title: '无香型洗衣凝珠 60 颗家庭装 4 倍洁净留香 抖音专享',
        priceLbl: '券后价', price: '59.90',
        normalRebate: '¥4.20', highRebate: '¥12.60',
        normalCommand: '3.20 复制打开抖音普通通道 https://v.douyin.com/normal/',
        highCommand: '7.19 复制打开抖音高佣通道 https://v.douyin.com/high/'
      }
    };
  }
  if (/高佣|戴森|坚果|耳机/.test(text)) {
    return {
      id: id, kind: 'tpl3', time: '刚刚', userText: text,
      item: {
        img: '/pages-rebate/static/mock/earbuds.jpg', coupon: '券 ¥20',
        title: '挂耳式降噪蓝牙耳机 运动防汗超长续航 抖音高佣款',
        priceLbl: '券后价', price: '129.00', rebate: '¥14.80',
        command: '9.12 复制打开抖音高佣通道 https://v.douyin.com/high3/'
      }
    };
  }
  return {
    id: id, kind: 'tpl1', time: '刚刚', userText: text,
    item: {
      img: '/pages-rebate/static/mock/drip-coffee.jpg', coupon: '券 ¥5',
      title: '意式挂耳黑咖啡 20 袋 0 蔗糖醇香手冲提神',
      priceLbl: '券后价', price: '39.90', rebate: '¥2.40',
      command: '4.82 复制打开抖音商品通道 https://v.douyin.com/low1/'
    }
  };
}

export const mockApi = {
  getUserProfile: function() { return delay(mockState.user); },
  updatePrivacy: function(enabled) {
    mockState.user.privacyProtect = !!enabled;
    return delay({ privacyProtect: mockState.user.privacyProtect });
  },
  saveAlipay: function(payload) {
    mockState.user.alipayAcct = payload.alipayAcct;
    mockState.user.alipayName = payload.alipayName;
    mockState.user.alipayBound = true;
    return delay({ ok: true });
  },
  getChatList: function(scope, keyword) {
    if (mockState.chatCleared) return delay([]);
    if (scope === 'history') {
      var kw = (keyword || '').trim().toLowerCase();
      var list = mockState.history.filter(function(x) {
        return !kw || x.queryText.toLowerCase().indexOf(kw) > -1 || x.item.title.toLowerCase().indexOf(kw) > -1;
      });
      return delay(list);
    }
    return delay(mockState.messages);
  },
  clearChat: function() {
    mockState.chatCleared = true;
    mockState.messages = [];
    return delay({ ok: true });
  },
  parseQuery: function(text) {
    mockState.chatCleared = false;
    var reply = buildParsedReply(text);
    mockState.messages.push(reply);
    return delay(reply, 260);
  },
  previewClipboard: function(text) {
    if (mockState.user.permBlacklisted || !text || text.indexOf('douyin') === -1) {
      return delay(null);
    }
    return delay({
      rawText: text,
      img: '/pages-rebate/static/mock/drip-coffee.jpg',
      title: '【抖音】意式挂耳黑咖啡 20 袋 0 蔗糖手冲'
    });
  },
  getSyncBadge: function() { return delay(mockState.syncBadge); },
  markSyncRead: function() {
    mockState.syncBadge = { unreadCount: 0, estRebate: 0 };
    return delay({ ok: true });
  },
  getOrders: function(params) {
    var src = (params && params.source) || 'all';
    var st = (params && params.status) || 'all';
    var kw = ((params && params.keyword) || '').trim().toLowerCase();
    var list = mockState.orders.filter(function(o) {
      var searchable = o.privacyHidden ? '' : o.title.toLowerCase();
      return (src === 'all' || o.src === src)
        && (st === 'all' || o.st === st)
        && (!kw || o.id.toLowerCase().indexOf(kw) > -1 || searchable.indexOf(kw) > -1);
    });
    return delay(list);
  },
  getOrderDetail: function(subOrderNo) {
    var found = mockState.orders.find(function(o) { return o.id === subOrderNo; }) || mockState.orders[0];
    return delay(found);
  },
  getInviteOverview: function() { return delay(mockState.inviteOverview); },
  getInviteFriends: function() { return delay(mockState.friends); },
  getFriendOrders: function(friendId) {
    var f = mockState.friends.find(function(x) { return x.friendId === friendId || x.name === friendId; }) || mockState.friends[0];
    var list = mockState.orders.filter(function(o) { return o.src === 'friend' && o.friendName === f.name; });
    return delay({ friend: f, orders: list });
  },
  getWithdrawConfig: function() { return delay(mockState.withdrawConfig); },
  applyWithdraw: function(payload) {
    var v = Number(payload.amount || 0);
    mockState.user.balance = Math.max(0, +(mockState.user.balance - v).toFixed(2));
    var wdNo = 'WD-' + String(Date.now()).slice(-6);
    mockState.ledger.unshift({
      id: wdNo, type: 'withdraw', title: '提现申请', subTag: '· 审核中',
      desc: '刚刚提交 · 审核中', amt: '-¥' + v.toFixed(2), plus: false
    });
    return delay({ withdrawNo: wdNo, balance: mockState.user.balance });
  },
  getWalletLedger: function(tab) {
    var t = tab || 'all';
    var rows = mockState.ledger.filter(function(r) {
      if (t === 'all') return true;
      if (t === 'friend') return !!r.isFriend;
      if (t === 'income') return r.type === 'income' || (r.isFriend && r.plus);
      return r.type === t;
    });
    return delay(rows);
  },
  reportSubscribe: function() { return delay({ ok: true }); }
};

export default mockApi;
