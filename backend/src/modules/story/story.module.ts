import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StoryController } from './story.controller';
import { StoryAiController } from './story-ai.controller';
import { StoryService } from './story.service';
import { StoryAiService } from './story-ai.service';
import { TtsService } from './services/tts.service';
import { Story, StorySchema } from './schemas/story.schema';
import { Comment, CommentSchema } from './schemas/comment.schema';
import { Like, LikeSchema } from './schemas/like.schema';
import { Autobiography, AutobiographySchema } from './schemas/autobiography.schema';
import { PrismaModule } from '../../prisma/prisma.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Story.name, schema: StorySchema },
      { name: Comment.name, schema: CommentSchema },
      { name: Like.name, schema: LikeSchema },
      { name: Autobiography.name, schema: AutobiographySchema },
    ]),
    PrismaModule,
    AiModule,
  ],
  controllers: [StoryController, StoryAiController],
  providers: [StoryService, StoryAiService, TtsService],
  exports: [StoryService, StoryAiService, TtsService],
})
export class StoryModule {}
