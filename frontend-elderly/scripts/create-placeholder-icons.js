/**
 * 创建tabBar占位图标（PNG格式）
 * 使用Base64编码创建简单的单色PNG图标
 */

const fs = require('fs');
const path = require('path');

// 81x81px 灰色PNG (普通状态 #999999)
const grayIconBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAFEAAABRCAYAAACqj0o2AAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAALEgAACxIB0t1+/AAAAB90RVh0U29mdHdhcmUATWFjcm9tZWRpYSBGaXJld29ya3MgTVi7kSokAAAAFnRFWHRDcmVhdGlvbiBUaW1lADAxLzE1LzI2jFQUfQAAACFJREFUeJzt0DENAAAMxLDN3D4GiOCXEjcmBQAAAAAA+BswAAEhgKlvJwAAAABJRU5ErkJggg==';

// 81x81px 蓝色PNG (选中状态 #2D7FF9)  
const blueIconBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAFEAAABRCAYAAACqj0o2AAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAALEgAACxIB0t1+/AAAAB90RVh0U29mdHdhcmUATWFjcm9tZWRpYSBGaXJld29ya3MgTVi7kSokAAAAFnRFWHRDcmVhdGlvbiBUaW1lADAxLzE1LzI2jFQUfQAAACFJREFUeJzt0LENAAAIXLS4dv7YIKBfRN6YFAAAAAAAoK8BFAABIVf8cZ0AAAAASUVORK5CYII=';

// 图标名称列表
const iconNames = ['home', 'story', 'social', 'health', 'user'];

// 创建目录
const outputDir = path.join(__dirname, '../src/static/tabbar');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 生成图标文件
iconNames.forEach(name => {
  // 普通状态（灰色）
  fs.writeFileSync(
    path.join(outputDir, `${name}.png`),
    Buffer.from(grayIconBase64, 'base64')
  );
  
  // 选中状态（蓝色）
  fs.writeFileSync(
    path.join(outputDir, `${name}-active.png`),
    Buffer.from(blueIconBase64, 'base64')
  );
  
  console.log(`✓ 创建 ${name}.png 和 ${name}-active.png`);
});

console.log('\n✅ 占位图标创建成功！');
console.log('\n📌 这些是用于开发测试的简单占位图标');
console.log('   建议稍后替换为专业设计的图标\n');
console.log('🎨 获取专业图标的方式：');
console.log('   1. iconfont (阿里巴巴图标库): https://www.iconfont.cn/');
console.log('   2. Iconpark (字节跳动): https://iconpark.oceanengine.com/');
console.log('   3. Feather Icons: https://feathericons.com/');
console.log('   4. 使用Figma/Sketch设计');
console.log('\n📐 微信小程序tabBar图标规范：');
console.log('   - 尺寸：81x81px（推荐）或 40x40px');
console.log('   - 格式：PNG（支持透明背景）');
console.log('   - 大小：每个图标建议不超过40KB');
console.log('   - 建议使用单色图标，通过tabBar配置控制颜色\n');

