import { Injectable, Logger, BadRequestException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Story, StoryDocument } from './schemas/story.schema';
import { Autobiography, AutobiographyDocument } from './schemas/autobiography.schema';
import { PolishStoryDto, GenerateAutobiographyDto, GenerateVideoDto, QueryAutobiographyDto } from './dto/polish-story.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { SparkService } from '../ai/services/spark.service';
import { TtsService } from './services/tts.service';
import * as crypto from 'crypto';

/**
 * AI故事润色服务
 * 使用AI技术优化用户的口述故事内容
 */
@Injectable()
export class StoryAiService {
  private readonly logger = new Logger(StoryAiService.name);
  private readonly stylePrompts: Record<number, string> = {
    1: '保持朴素真实的口语风格，让内容自然流畅，不添加华丽辞藻，就像朋友聊天一样亲切。',
    2: '用优美的文学语言润色，适度添加比喻和修辞手法，让故事更有感染力。',
    3: '用抒情动人的语言润色，突出情感表达，让故事充满温情和回忆。',
    4: '保持口述风格，让内容口语化、通俗易懂，适合朗读和听故事。',
    5: '精简语言，去除冗余表达，保留核心内容，让故事更加精炼。',
  };

  constructor(
    @InjectModel(Story.name) private storyModel: Model<StoryDocument>,
    @InjectModel(Autobiography.name) private autoModel: Model<AutobiographyDocument>,
    private prisma: PrismaService,
    private sparkService: SparkService,
    private configService: ConfigService,
    private ttsService: TtsService,
  ) {}

  /**
   * AI润色故事内容
   * @param userId 用户ID
   * @param dto 润色请求
   */
  async polishStory(userId: string, dto: PolishStoryDto) {
    const { content, title, style = 1 } = dto;

    // 检查用户权限
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) },
    });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 构建AI提示词
    const stylePrompt = this.stylePrompts[style] || this.stylePrompts[1];
    const prompt = `请根据以下${style === 1 ? '口述/语音转写' : '文字'}内容，进行故事润色。

要求：${stylePrompt}
${title ? `原标题：${title}。请根据润色后的内容优化标题（可选）` : ''}
原始内容：
${content}

请直接返回润色后的故事内容（含标题），不要添加解释说明。`;

    try {
      const messages = [
        { role: 'system' as const, content: '你是一位擅长老年人生故事润色的AI助手，擅长将口述内容整理成优美的人生故事。' },
        { role: 'user' as const, content: prompt },
      ];

      const polishedContent = await this.sparkService.chatHeavy(messages);
      const result = this.parsePolishedResult(polishedContent);

      this.logger.log(`用户 ${userId} 润色故事成功，字数 ${result.content.length}`);

      return {
        original: { title, content },
        polished: result,
        style,
      };
    } catch (error) {
      this.logger.error(`AI润色失败: ${error.message}`);
      throw new ServiceUnavailableException('AI润色服务暂时不可用，请稍后重试');
    }
  }

  /**
   * 解析润色结果，分离标题和内容
   */
  private parsePolishedResult(raw: string): { title: string; content: string } {
    // 尝试解析标题（通常第一行是标题）
    const lines = raw.split('\n').filter((l) => l.trim());
    if (lines.length === 0) {
      return { title: '', content: raw };
    }

    // 如果第一行看起来是标题（以【】或《》包裹，或较短），提取它
    const firstLine = lines[0].trim();
    let title = firstLine.replace(/^【.*】|《.*》|标题[:：]/g, '').trim();
    let content = lines.slice(1).join('\n');

    // 如果第一行很短且像是标题，或者包含明显标题标记
    if (firstLine.length < 50 || firstLine.match(/^【|《|标题/)) {
      return { title: title || firstLine, content: content || raw };
    }

    return { title: '', content: raw };
  }

  /**
   * 生成人生自传
   * 根据用户的多个故事，AI整理生成连贯的自传
   */
  async generateAutobiography(userId: string, dto: GenerateAutobiographyDto) {
    const { storyIds, title, voiceStyle = 1, privacy = 1 } = dto;

    // 获取用户信息（用于自传标题）
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) },
    });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 获取用户故事
    let stories: StoryDocument[];
    if (storyIds && storyIds.length > 0) {
      stories = await this.storyModel
        .find({ _id: { $in: storyIds.map((id) => new Types.ObjectId(id)) }, userId })
        .sort({ publishedAt: 1 })
        .exec();
    } else {
      // 自动选最近的20个故事
      stories = await this.storyModel
        .find({ userId, status: 1 })
        .sort({ publishedAt: 1 })
        .limit(20)
        .exec();
    }

    if (stories.length === 0) {
      throw new BadRequestException('还没有故事可以生成自传，请先发布一些人生故事');
    }

    // 构建故事集合文本
    const storyTexts = stories
      .map((s, i) => `【故事${i + 1}】${s.title}\n${s.content.substring(0, 2000)}`)
      .join('\n\n');

    const prompt = `请将以下用户发布的${stories.length}个人生故事，整理成一篇连贯、完整的人生自传。

故事列表：
${storyTexts}

要求：
1. 按照时间顺序或主题将故事组织成多个章节
2. 每个章节有清晰的标题
3. 保持用户原有的叙事风格和情感
4. 适当润色连接，使自传流畅易读
5. 字数在5000-15000字之间
6. 生成一个感人的自传标题

请直接返回自传内容（含各章节标题和正文），用「章节标题」和正文段落的形式呈现。`;

    try {
      const messages = [
        { role: 'system' as const, content: '你是一位专业的传记作家，擅长将零散的人生故事整理成流畅动人的自传。' },
        { role: 'user' as const, content: prompt },
      ];

      const autobiographyContent = await this.sparkService.chatHeavy(messages);
      const result = this.parseAutobiographyResult(autobiographyContent, title || `${user.nickname}的人生自传`);

      // 保存自传记录
      const auto = new this.autoModel({
        userId,
        title: result.title,
        content: result.content,
        sourceStoryIds: stories.map((s) => s._id.toString()),
        chapterTitles: result.chapters,
        wordCount: result.wordCount,
        status: 1,
        privacy,
      });

      const saved = await auto.save();
      this.logger.log(`用户 ${userId} 生成自传成功: ${saved._id}, ${result.chapters.length}章节`);

      return {
        autobiographyId: saved._id.toString(),
        title: result.title,
        chapters: result.chapters,
        wordCount: result.wordCount,
        preview: result.content.substring(0, 500) + '...',
        sourceStoryCount: stories.length,
      };
    } catch (error) {
      this.logger.error(`生成自传失败: ${error.message}`);
      throw new ServiceUnavailableException('自传生成服务暂时不可用，请稍后重试');
    }
  }

  /**
   * 解析自传结果，提取章节
   */
  private parseAutobiographyResult(raw: string, defaultTitle: string) {
    const lines = raw.split('\n').filter((l) => l.trim());
    const chapters: string[] = [];
    const contents: string[] = [];

    let currentChapter = '';
    let currentContent: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      // 检测章节标题（通常是较短的行，或以数字/章节/卷开头）
      if (trimmed.match(/^(第?[一二三四五六七八九十\d]+[章节幕部卷]?[:：]?|【[^】]+】)/) || trimmed.length < 30 && trimmed.length > 0) {
        if (currentChapter && currentContent.length > 0) {
          chapters.push(currentChapter);
          contents.push(currentContent.join('\n'));
        }
        currentChapter = trimmed.replace(/^[第章节部卷\d]+[:：]/, '').trim();
        currentContent = [];
      } else {
        currentContent.push(trimmed);
      }
    }

    // 最后一个章节
    if (currentChapter && currentContent.length > 0) {
      chapters.push(currentChapter);
      contents.push(currentContent.join('\n'));
    }

    // 如果没有检测到章节，则整个内容作为一章
    if (chapters.length === 0) {
      chapters.push(defaultTitle);
      contents.push(raw);
    }

    const fullContent = contents.join('\n\n');
    return {
      title: chapters[0] || defaultTitle,
      chapters,
      content: fullContent,
      wordCount: fullContent.replace(/\s/g, '').length,
    };
  }

  private isVideoEnabled(): boolean {
    return this.configService.get<string>('ENABLE_VIDEO_GENERATION') !== 'false';
  }

  /**
   * 生成朗读音频（讯飞 TTS）
   * 视频端成本过高，仅保留语音朗读：一次合成后长期复用，成本远低于数字人视频。
   */
  async generateAudio(userId: string, dto: GenerateVideoDto) {
    const { autobiographyId, voiceStyle = 1 } = dto;

    const auto = await this.autoModel.findById(autobiographyId).exec();
    if (!auto || auto.userId !== userId || auto.status === 2) {
      throw new NotFoundException('自传不存在');
    }

    if (!auto.content) {
      throw new BadRequestException('自传内容为空，无法生成朗读音频');
    }

    // 已生成过同一音色的音频则直接复用，避免重复计费
    if (auto.audioUrl && auto.voiceStyle === voiceStyle) {
      return {
        autobiographyId,
        audioUrl: auto.audioUrl,
        voiceStyle,
        reused: true,
        message: '已使用之前生成的朗读音频',
      };
    }

    let audioUrl: string;
    try {
      audioUrl = await this.ttsService.synthesize(auto.content, voiceStyle);
    } catch (error: any) {
      this.logger.error(`朗读音频生成失败: ${error?.message}`);
      throw new ServiceUnavailableException('语音合成暂时不可用，请稍后重试');
    }

    auto.audioUrl = audioUrl;
    auto.voiceStyle = voiceStyle;
    await auto.save();

    this.logger.log(`用户 ${userId} 自传朗读音频生成完成: ${autobiographyId}`);

    return {
      autobiographyId,
      audioUrl,
      voiceStyle,
      reused: false,
      message: '朗读音频已生成',
    };
  }

  /**
   * 生成朗读视频（仿真形象）
   * 说明：TTS/数字人/视频合成本地未接入，若 ENABLE_VIDEO_GENERATION=false 则整体关闭该功能，
   * 避免向前端返回不存在的假视频地址。
   */
  async generateVideo(userId: string, dto: GenerateVideoDto) {
    const { autobiographyId, avatarImageUrl, voiceStyle = 1 } = dto;

    if (!this.isVideoEnabled()) {
      throw new ServiceUnavailableException('朗读视频功能暂未开放，敬请期待');
    }

    const auto = await this.autoModel.findById(autobiographyId).exec();
    if (!auto || auto.userId !== userId || auto.status === 2) {
      throw new NotFoundException('自传不存在');
    }

    // 生成中则拒绝重复提交
    if (auto.videoStatus === 1) {
      throw new BadRequestException('视频正在生成中，请勿重复提交');
    }

    // 生成任务ID
    const taskId = `video_${crypto.randomBytes(8).toString('hex')}`;

    this.logger.log(`用户 ${userId} 请求生成自传视频: ${autobiographyId}, taskId: ${taskId}`);

    // 更新自传记录（videoUrl 在生成完成后写入）
    auto.videoUrl = undefined;
    auto.videoStatus = 1; // 生成中
    auto.videoTaskId = taskId;
    auto.videoFailReason = undefined;
    auto.avatarImageUrl = avatarImageUrl;
    auto.voiceStyle = voiceStyle;
    await auto.save();

    // 异步生成视频（不阻塞响应）
    this.processVideoGeneration(auto._id.toString(), taskId, avatarImageUrl, voiceStyle, auto.content)
      .catch((error) => {
        this.logger.error(`视频生成任务失败: ${taskId}, ${error.message}`);
        this.updateVideoStatus(autobiographyId, 3, `生成失败: ${error.message}`).catch(() => {});
      });

    return {
      taskId,
      autobiographyId,
      status: 'generating',
      message: '视频生成任务已提交，请稍后查询结果',
      estimatedTime: '5-10分钟',
    };
  }

  /**
   * 异步处理视频生成任务
   * 实际接入视频生成服务（如腾讯智影、阿里云、自研模型等）
   */
  private async processVideoGeneration(
    autobiographyId: string,
    taskId: string,
    avatarImageUrl?: string,
    voiceStyle: number = 1,
    content: string = '',
  ) {
    try {
      this.logger.log(`开始处理视频生成任务: ${taskId}`);

      // Step 1: 文本转语音 (TTS)
      const audioUrl = await this.textToSpeech(content, voiceStyle);
      this.logger.log(`任务 ${taskId}: TTS完成 -> ${audioUrl}`);

      // Step 2: 生成仿真形象（如果未提供）
      let finalAvatarUrl = avatarImageUrl;
      if (!finalAvatarUrl) {
        finalAvatarUrl = await this.generateAvatar();
        this.logger.log(`任务 ${taskId}: 仿真形象生成 -> ${finalAvatarUrl}`);
      }

      // Step 3: 合成视频（使用FFmpeg + 数字人技术）
      const finalVideoUrl = await this.composeVideo(finalAvatarUrl, audioUrl, taskId);
      this.logger.log(`任务 ${taskId}: 视频合成完成 -> ${finalVideoUrl}`);

      // 更新自传记录
      await this.autoModel.findByIdAndUpdate(autobiographyId, {
        videoUrl: finalVideoUrl,
        audioUrl,
        avatarUrl: finalAvatarUrl,
        videoStatus: 2, // 已完成
      });

      this.logger.log(`任务 ${taskId}: 全部完成`);
    } catch (error) {
      this.logger.error(`视频生成任务异常 ${taskId}:`, error);
      await this.updateVideoStatus(autobiographyId, 3, error.message);
    }
  }

  /**
   * 视频流程中的语音合成步骤，复用 TtsService
   */
  private async textToSpeech(text: string, voiceStyle: number): Promise<string> {
    return this.ttsService.synthesize(text, voiceStyle);
  }

  /**
   * 生成仿真形象（待接入AI形象生成服务）
   */
  private async generateAvatar(): Promise<string> {
    this.logger.log('AI生成仿真形象');
    throw new Error('AI形象生成服务未接入');
  }

  /**
   * 合成视频（待接入FFmpeg/视频合成API）
   */
  private async composeVideo(avatarUrl: string, audioUrl: string, taskId: string): Promise<string> {
    this.logger.log(`合成视频: avatar=${avatarUrl}, audio=${audioUrl}, taskId=${taskId}`);
    throw new Error('视频合成服务未接入');
  }

  /**
   * 更新视频状态
   */
  private async updateVideoStatus(autobiographyId: string, status: number, reason?: string) {
    await this.autoModel.findByIdAndUpdate(autobiographyId, {
      videoStatus: status,
      videoFailReason: reason,
    });
  }

  /**
   * 获取自传列表
   */
  async getAutobiographies(userId: string, query: QueryAutobiographyDto) {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * limit;

    const filter: any = { userId, status: { $ne: 2 } };
    if (status !== undefined) filter.status = status;

    const [items, total] = await Promise.all([
      this.autoModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.autoModel.countDocuments(filter).exec(),
    ]);

    return {
      list: items.map((item) => ({
        id: item._id.toString(),
        title: item.title,
        chapterCount: item.chapterTitles.length,
        wordCount: item.wordCount,
        status: item.status,
        hasVideo: !!item.videoUrl,
        videoStatus: item.videoStatus,
        createdAt: (item as any).createdAt,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取自传详情
   */
  async getAutobiographyDetail(userId: string, autobiographyId: string) {
    const auto = await this.autoModel.findById(autobiographyId).lean().exec();
    if (!auto || auto.userId !== userId) {
      throw new NotFoundException('自传不存在');
    }

    return {
      id: auto._id.toString(),
      title: auto.title,
      content: auto.content,
      chapterTitles: auto.chapterTitles,
      wordCount: auto.wordCount,
      videoUrl: auto.videoUrl,
      audioUrl: auto.audioUrl,
      avatarUrl: auto.avatarUrl,
      voiceStyle: auto.voiceStyle,
      videoStatus: auto.videoStatus,
      videoFailReason: auto.videoFailReason,
      privacy: auto.privacy,
      sourceStoryIds: auto.sourceStoryIds,
      createdAt: (auto as any).createdAt,
    };
  }

  /**
   * 删除自传
   */
  async deleteAutobiography(userId: string, autobiographyId: string) {
    const auto = await this.autoModel.findById(autobiographyId).exec();
    if (!auto || auto.userId !== userId) {
      throw new NotFoundException('自传不存在');
    }

    auto.status = 2;
    auto.deletedAt = new Date();
    await auto.save();

    return { message: '删除成功' };
  }
}
