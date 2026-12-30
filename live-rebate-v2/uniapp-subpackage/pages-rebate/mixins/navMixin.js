/**
 * 微信小程序自定义顶栏安全区适配 Mixin（Vue 2 Options API）
 * 自动计算状态栏高度、导航栏内容区高度及右侧胶囊避让宽度
 */
export default {
  data() {
    return {
      statusBarHeight: 44,
      navBarHeight: 44,
      capsuleRightPad: 96
    };
  },
  created() {
    this.initNavMetrics();
  },
  methods: {
    initNavMetrics() {
      try {
        var sys = uni.getSystemInfoSync();
        var sbh = sys.statusBarHeight || 44;
        this.statusBarHeight = sbh;
        // #ifdef MP-WEIXIN
        if (typeof uni.getMenuButtonBoundingClientRect === 'function') {
          var menu = uni.getMenuButtonBoundingClientRect();
          if (menu && menu.height) {
            var gap = Math.max(4, menu.top - sbh);
            this.navBarHeight = menu.height + gap * 2;
            this.capsuleRightPad = (sys.windowWidth - menu.left) + 10;
          }
        }
        // #endif
      } catch (e) {
        this.statusBarHeight = 44;
        this.navBarHeight = 44;
        this.capsuleRightPad = 96;
      }
    },
    handleNavBack(fallbackUrl) {
      var pages = getCurrentPages();
      if (pages && pages.length > 1) {
        uni.navigateBack({ delta: 1 });
      } else if (fallbackUrl) {
        uni.redirectTo({ url: fallbackUrl });
      } else {
        uni.switchTab({
          url: '/pages/index/index',
          fail: function() {
            uni.showToast({ title: '已是首页', icon: 'none' });
          }
        });
      }
    }
  }
};
