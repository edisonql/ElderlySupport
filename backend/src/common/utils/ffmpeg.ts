import * as fs from 'fs';

/**
 * 解析 ffmpeg 可执行文件路径。
 * 优先使用 @ffmpeg-installer/ffmpeg 自带二进制（生产容器里通常没有系统 ffmpeg），
 * 未安装时回退到 PATH 中的 ffmpeg。
 */
export function resolveFfmpegPath(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const installer = require('@ffmpeg-installer/ffmpeg');
    if (installer?.path && fs.existsSync(installer.path)) {
      return installer.path;
    }
  } catch {
    // 未安装 installer，回退系统 ffmpeg
  }
  return 'ffmpeg';
}
