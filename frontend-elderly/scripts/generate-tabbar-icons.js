/**
 * 生成tabBar占位图标
 * 使用Canvas生成简单的PNG图标用于开发测试
 */

const fs = require('fs');
const path = require('path');

// 图标配置
const icons = [
  { name: 'home', text: '首页', color: '#999999', activeColor: '#2D7FF9' },
  { name: 'story', text: '故事', color: '#999999', activeColor: '#2D7FF9' },
  { name: 'social', text: '圈子', color: '#999999', activeColor: '#2D7FF9' },
  { name: 'health', text: '健康', color: '#999999', activeColor: '#2D7FF9' },
  { name: 'user', text: '我的', color: '#999999', activeColor: '#2D7FF9' },
];

// 微信小程序tabBar图标尺寸要求：81x81px (推荐)
const iconSize = 81;

// SVG模板
function generateSVG(text, color, size) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="transparent"/>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" 
        font-size="${Math.floor(size * 0.4)}" fill="${color}" font-family="Arial, sans-serif" font-weight="bold">
    ${text}
  </text>
</svg>`;
}

// 创建目录
const outputDir = path.join(__dirname, '../src/static/tabbar');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 生成SVG图标（作为占位符）
icons.forEach(icon => {
  // 普通状态
  const svgNormal = generateSVG(icon.text.charAt(0), icon.color, iconSize);
  fs.writeFileSync(
    path.join(outputDir, `${icon.name}.svg`),
    svgNormal
  );
  
  // 选中状态
  const svgActive = generateSVG(icon.text.charAt(0), icon.activeColor, iconSize);
  fs.writeFileSync(
    path.join(outputDir, `${icon.name}-active.svg`),
    svgActive
  );
  
  console.log(`✓ 生成 ${icon.name} 图标`);
});

console.log('\n⚠️  注意：当前生成的是SVG格式占位图标');
console.log('微信小程序需要PNG格式，请按以下步骤转换：\n');
console.log('1. 在线转换：https://www.aconvert.com/cn/image/svg-to-png/');
console.log('2. 或使用设计工具（Figma、Sketch等）导出PNG');
console.log('3. 或使用命令行工具转换（需要安装ImageMagick）：');
console.log('   brew install imagemagick');
console.log('   cd src/static/tabbar');
console.log('   for file in *.svg; do convert "$file" "${file%.svg}.png"; done\n');

