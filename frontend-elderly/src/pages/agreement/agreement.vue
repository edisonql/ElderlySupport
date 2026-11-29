<template>
  <view class="agreement-page">
    <view class="doc-header">
      <text class="doc-title">{{ isPrivacy ? '隐私政策' : '用户协议' }}</text>
      <text class="doc-meta">更新日期：{{ updateDate }}</text>
    </view>

    <view class="doc-body">
      <view v-for="(section, index) in sections" :key="index" class="doc-section">
        {{ section }}
      </view>
    </view>

    <view class="doc-footer">
      <text class="footer-tip">如有疑问，请联系客服：400-000-0000</text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      isPrivacy: false,
      updateDate: '2026-11-29',
      userSections: [],
      privacySections: [],
    };
  },

  computed: {
    sections() {
      return this.isPrivacy ? this.privacySections : this.userSections;
    },
  },

  onLoad(options) {
    this.isPrivacy = (options.type || 'user') === 'privacy';
    uni.setNavigationBarTitle({ title: this.isPrivacy ? '隐私政策' : '用户协议' });

    this.userSections = [
      '一、服务说明\n「长者伴」为您提供健康记录、生活故事记录、兴趣圈子、AI陪伴与生活服务预约等功能。您在使用本服务前应完整阅读并同意本协议。',
      '二、账号与使用\n您应使用本人手机号注册并妥善保管账号信息。请勿将账号转借他人使用。您应对账号下的行为负责。',
      '三、内容规范\n您发布的故事、圈内发言等内容应真实、合法，不得含有违法违规、侵犯他人权益的信息。平台有权对违规内容进行处理。',
      '四、AI陪伴服务说明\nAI陪伴由人工智能生成内容，仅供交流陪伴与生活参考，不构成医疗、法律或投资建议。涉及健康状况请以执业医师意见为准。',
      '五、付费服务\nAI陪伴长期服务为付费项目，下单后按所选周期生效。虚拟服务一经开通，除法律法规另有规定外不予退款。',
      '六、协议变更与终止\n我们可能根据业务调整更新本协议，更新后将在应用内公示。若您不同意变更内容，可停止使用本服务。',
    ];

    this.privacySections = [
      '一、我们收集的信息\n1. 账号信息：手机号、昵称、头像；\n2. 健康信息：您主动记录的血压、血糖、体重、用药等数据；\n3. 内容信息：您发布的故事、图片、语音及圈内互动；\n4. 使用信息：设备型号、操作日志，用于保障服务稳定。',
      '二、信息的使用\n我们仅将上述信息用于提供服务、改进体验、保障安全。健康数据用于生成健康趋势与提醒；AI陪伴对话用于生成回复与保持对话连贯。',
      '三、信息的存储与保护\n您的数据存储于中国境内服务器，我们采用加密传输与访问控制措施保护数据安全。账号注销后，除法律法规要求保留的信息外，我们将删除或匿名化处理。',
      '四、信息的共享\n除以下情形外，我们不会向第三方共享您的个人信息：\n1. 获得您的明确同意；\n2. 为提供语音合成、短信通知等必要服务，向合作方提供最小必要信息；\n3. 法律法规要求或监管机构依法要求。',
      '五、您的权利\n您可随时查看、修改个人资料，也可在「我的-设置」中删除发布的内容。如需注销账号或导出数据，可通过客服渠道申请。',
      '六、未成年人保护\n本服务主要面向成年用户。若您为未成年人，请在监护人陪同下使用。',
      '七、联系我们\n如对本政策有疑问，可通过应用内客服或 400-000-0000 与我们联系。',
    ];
  },
};
</script>

<style lang="scss" scoped>
.agreement-page {
  min-height: 100vh;
  background: #FFFFFF;
  padding: 32rpx 40rpx 80rpx;
  box-sizing: border-box;
}

.doc-header {
  padding: 24rpx 0 32rpx;
  border-bottom: 1rpx solid #EEEEEE;
  margin-bottom: 32rpx;

  .doc-title {
    display: block;
    font-size: 44rpx;
    font-weight: 600;
    color: #222222;
    margin-bottom: 12rpx;
  }

  .doc-meta {
    font-size: 26rpx;
    color: #999999;
  }
}

.doc-body {
  .doc-section {
    font-size: 30rpx;
    color: #444444;
    line-height: 1.8;
    margin-bottom: 32rpx;
    white-space: pre-wrap;
    word-break: break-word;
  }
}

.doc-footer {
  margin-top: 40rpx;
  padding-top: 32rpx;
  border-top: 1rpx solid #EEEEEE;

  .footer-tip {
    font-size: 26rpx;
    color: #999999;
  }
}
</style>
