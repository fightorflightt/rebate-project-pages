/**
 * 【前端联调唯一需要修改的适配文件】
 * 联调时，将下方 request() 内部替换为你现有宿主项目的请求封装与登录 Token 获取方式即可。
 * 约定后端统一返回：{ code: 0, message: "ok", data: ... }
 */

const BASE_URL = 'https://your-api-domain.com';

export function getAuthToken() {
  // TODO: 替换为宿主项目实际的 Token 读取方式，例如 uni.getStorageSync('token')
  return uni.getStorageSync('token') || '';
}

export function request(options) {
  var method = (options.method || 'GET').toUpperCase();
  var url = options.url.indexOf('http') === 0 ? options.url : BASE_URL + options.url;
  var header = Object.assign(
    {
      'Content-Type': 'application/json',
      Authorization: getAuthToken() ? 'Bearer ' + getAuthToken() : ''
    },
    options.header || {}
  );

  return new Promise(function(resolve, reject) {
    uni.request({
      url: url,
      method: method,
      data: options.data || {},
      header: header,
      timeout: options.timeout || 15000,
      success: function(res) {
        var body = res.data || {};
        if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 0) {
          resolve(body.data);
          return;
        }
        var msg = body.message || '服务开小差了，请稍后再试';
        if (!options.silent) {
          uni.showToast({ title: msg, icon: 'none' });
        }
        reject(new Error(msg));
      },
      fail: function(err) {
        if (!options.silent) {
          uni.showToast({ title: '网络连接异常，请稍后重试', icon: 'none' });
        }
        reject(err);
      }
    });
  });
}

export default request;
