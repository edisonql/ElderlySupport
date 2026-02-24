import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StoryController } from './story.controller';
import { StoryService } from './story.service';
import { Story, StorySchema } from './schemas/story.schema';
import { Comment, CommentSchema } from './schemas/comment.schema';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Story.name, schema: StorySchema },
      { name: Comment.name, schema: CommentSchema },
    ]),
    PrismaModule,
  ],
  controllers: [StoryController],
  providers: [StoryService],
  exports: [StoryService],
})
export class StoryModule {}

