/**
 * 抖音返利微信小程序 · 接口层（严格对齐 TECH_DESIGN.md 六、6.1 的 19 个接口）
 *
 * 【切换真后端】只需将下方 USE_MOCK 改为 false，并在 utils/request.js 接入你现有项目的请求封装。
 */
import request from '../utils/request';
import mockApi from './mock';

export const USE_MOCK = true;

export const rebateApi = {
  // 1. 登录与用户
  authLogin(data) {
    return request({ url: '/api/mp/auth/login', method: 'POST', data: data });
  },
  authRegister(data) {
    return request({ url: '/api/mp/auth/register', method: 'POST', data: data });
  },
  getUserProfile() {
    if (USE_MOCK) return mockApi.getUserProfile();
    return request({ url: '/api/mp/user/profile', method: 'GET' });
  },
  updatePrivacy(privacyProtect) {
    if (USE_MOCK) return mockApi.updatePrivacy(privacyProtect);
    return request({ url: '/api/mp/user/privacy', method: 'PATCH', data: { privacyProtect: !!privacyProtect } });
  },
  saveAlipay(data) {
    if (USE_MOCK) return mockApi.saveAlipay(data);
    return request({ url: '/api/mp/user/alipay', method: 'PUT', data: data });
  },

  // 2. 首页查券、认领与同步条
  parseQuery(text) {
    if (USE_MOCK) return mockApi.parseQuery(text);
    return request({ url: '/api/mp/query/parse', method: 'POST', data: { text: text } });
  },
  previewClipboard(text) {
    if (USE_MOCK) return mockApi.previewClipboard(text);
    return request({ url: '/api/mp/query/clipboard-preview', method: 'POST', data: { text: text }, silent: true });
  },
  getChatList(scope, keyword) {
    if (USE_MOCK) return mockApi.getChatList(scope, keyword);
    return request({ url: '/api/mp/chat/list', method: 'GET', data: { scope: scope || 'home', keyword: keyword || '' } });
  },
  clearChat() {
    if (USE_MOCK) return mockApi.clearChat();
    return request({ url: '/api/mp/chat/clear', method: 'POST' });
  },
  getSyncBadge() {
    if (USE_MOCK) return mockApi.getSyncBadge();
    return request({ url: '/api/mp/orders/sync-badge', method: 'GET', silent: true });
  },
  markSyncRead() {
    if (USE_MOCK) return mockApi.markSyncRead();
    return request({ url: '/api/mp/orders/sync-read', method: 'POST', silent: true });
  },

  // 3. 订单与邀请
  getOrders(params) {
    if (USE_MOCK) return mockApi.getOrders(params);
    return request({ url: '/api/mp/orders', method: 'GET', data: params || {} });
  },
  getOrderDetail(subOrderNo) {
    if (USE_MOCK) return mockApi.getOrderDetail(subOrderNo);
    return request({ url: '/api/mp/orders/' + encodeURIComponent(subOrderNo), method: 'GET' });
  },
  getInviteOverview() {
    if (USE_MOCK) return mockApi.getInviteOverview();
    return request({ url: '/api/mp/invite/overview', method: 'GET' });
  },
  getInviteFriends(page) {
    if (USE_MOCK) return mockApi.getInviteFriends(page);
    return request({ url: '/api/mp/invite/friends', method: 'GET', data: { page: page || 1 } });
  },
  getFriendOrders(friendId) {
    if (USE_MOCK) return mockApi.getFriendOrders(friendId);
    return request({ url: '/api/mp/invite/friends/' + encodeURIComponent(friendId) + '/orders', method: 'GET' });
  },

  // 4. 提现、流水与订阅消息
  getWithdrawConfig() {
    if (USE_MOCK) return mockApi.getWithdrawConfig();
    return request({ url: '/api/mp/withdraw/config', method: 'GET' });
  },
  applyWithdraw(data) {
    if (USE_MOCK) return mockApi.applyWithdraw(data);
    return request({ url: '/api/mp/withdraw/apply', method: 'POST', data: data });
  },
  getWalletLedger(tab) {
    if (USE_MOCK) return mockApi.getWalletLedger(tab);
    return request({ url: '/api/mp/wallet/ledger', method: 'GET', data: { filter: tab || 'all' } });
  },
  reportSubscribe(data) {
    if (USE_MOCK) return mockApi.reportSubscribe(data);
    return request({ url: '/api/mp/subscribe/report', method: 'POST', data: data, silent: true });
  }
};

export default rebateApi;
