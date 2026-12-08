const groups = [
  {
    id: 'hot', name: '全网爆款速报群', kind: '团队群',
    materials: [
      {
        id: 'storage', product: '家居收纳盒', time: '2026-11-18 13:06:08',
        text: '居家收纳好物：抽屉分格收纳盒。透明款一眼就能找到小物件，记得先量好抽屉尺寸。',
      },
      {
        id: 'knit-link', type: 'code', product: '秋冬针织毛衣',
        text: '示例口令 / DMJ KNIT18 /', time: '2026-11-18 13:09:05',
      },
      {
        id: 'knit-order', type: 'image', product: '秋冬针织毛衣', size: 'receipt',
        image: 'assets/order-material.webp', text: '针织上衣下单示意图', time: '2026-11-18 13:10:10',
      },
      {
        id: 'knit-photo', type: 'image', product: '秋冬针织毛衣',
        image: 'assets/knitwear-outfits.webp', text: '四款秋冬针织搭配示意图', time: '2026-11-18 13:11:18',
      },
      {
        id: 'knit-hot', product: '秋冬针织毛衣', time: '2026-11-18 13:13:17',
        text: '秋冬毛衣到货了！男女款都有，条纹圆领、麻花开衫，搭配牛仔裤很好看。',
      },
    ],
  },
  {
    id: 'taobao', name: '淘宝重点活动爆单群', kind: '官方群',
    materials: [
      {
        id: 'knit-event', product: '秋冬针织毛衣', time: '2026-11-18 13:13:12',
        text: '秋冬毛衣到货了！男女款都有，条纹圆领、麻花开衫，搭配牛仔裤很好看。',
      },
      {
        id: 'cardigan', product: '麻花毛衣开衫', time: '2026-11-17 11:41:40',
        text: '麻花毛衣开衫\n燕麦色、米白色\n麻花针织纹理\n软糯好搭，叠穿也好看\n秋冬通勤可搭直筒裤\n尺码以商品页为准',
      },
      {
        id: 'laundry', product: '洗衣凝珠', time: '2026-11-18 12:40:22',
        text: '洗衣凝珠补货了，按衣量选用，适合日常换洗。规格和到手价看商品页。',
      },
    ],
  },
  {
    id: 'jd', name: '京东家电家居好价群', kind: '团队群',
    materials: [
      {
        id: 'air-fryer', product: '空气炸锅', time: '2026-11-18 11:42:08',
        text: '空气炸锅晒单模板：大容量内胆，炸篮可以取出清洗。适合在家做烤翅和薯条。',
      },
      {
        id: 'bedding', product: '床上四件套', time: '2026-11-18 11:38:02',
        text: '素色床上四件套，冬季换洗方便。下单前记得核对被芯、枕芯和床垫尺寸。',
      },
    ],
  },
  {
    id: 'pdd', name: '拼多多百亿补贴群', kind: '团队群',
    materials: [
      {
        id: 'fruit', product: '当季水果', time: '2026-11-18 10:42:18',
        text: '当季水果选品参考：优先按产地、单果大小和净重筛选，冷藏保存口感更好。',
      },
      {
        id: 'cable', product: '数据线', time: '2026-11-18 09:19:35',
        text: '手机数码配件图文：常用数据线补货，可以按接口、长度和充电功率来选。',
      },
    ],
  },
  {
    id: 'douyin', name: '抖音限时高佣群', kind: '团队群',
    materials: [
      {
        id: 'striped', product: '条纹圆领毛衣', time: '2026-11-17 11:41:40',
        text: '麻花毛衣开衫\n燕麦色、米白色\n麻花针织纹理\n软糯好搭，叠穿也好看\n秋冬通勤可搭直筒裤\n尺码以商品页为准',
      },
      {
        id: 'bottle', product: '随行保温杯', time: '2026-11-18 11:46:50',
        text: '保温杯短视频文案：通勤包随手装，杯盖拆洗方便，带一杯热水出门。',
      },
    ],
  },
  {
    id: 'live', name: '直播与预售素材群', kind: '官方群',
    materials: [
      {
        id: 'livestream', product: '冬季服饰专场', time: '2026-11-18 11:02:15',
        text: '直播预热海报文案：今晚 8 点冬季服饰专场，围巾和外套集中上新。',
      },
      {
        id: 'presale', product: '冬季服饰专场', time: '2026-11-18 11:14:01',
        text: '预售商品介绍模板：带上面料、尺码和预计发货时间，方便在直播前统一发给用户。',
      },
    ],
  },
  {
    id: 'baby', name: '母婴好物攻略群', kind: '团队群',
    materials: [
      {
        id: 'diaper', product: '婴童纸尿裤', time: '2026-11-18 09:40:32',
        text: '婴童纸尿裤选购攻略：参考体重和腰围挑尺码，初次尝试可以先从小包入手。',
      },
      {
        id: 'wipes', product: '婴儿湿巾', time: '2026-11-18 09:55:08',
        text: '婴儿湿巾图文参考：出门带小包，大包装放家里。看清规格和实际张数。',
      },
    ],
  },
  {
    id: 'food', name: '食品饮料好价群', kind: '团队群',
    materials: [
      {
        id: 'coffee', product: '挂耳咖啡', time: '2026-11-18 08:53:25',
        text: '咖啡和茶饮搭配：挂耳咖啡用办公室热水就能冲，下午可以换一杯无糖茶。',
      },
      {
        id: 'snack', product: '坚果零食', time: '2026-11-18 09:28:13',
        text: '休闲零食推荐：小包装坚果出门好带，挑选时留意净重和配料表。',
      },
    ],
  },
  {
    id: 'vip', name: '唯品会品牌特卖群', kind: '团队群',
    materials: [
      {
        id: 'shoes', product: '品牌运动鞋', time: '2026-11-18 08:49:07',
        text: '品牌运动鞋选品参考：日常通勤可看轻便款，尺码按页面的脚长表选择。',
      },
      {
        id: 'coat', product: '女装外套', time: '2026-11-18 09:16:20',
        text: '女装外套图文素材：宽松肩线适合叠穿，出门搭针织衫和围巾，保暖又好搭配。',
      },
    ],
  },
];
