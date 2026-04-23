import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GroupsController } from './groups/groups.controller';
import { GroupsService } from './groups/groups.service';
import { ActivitiesController } from './activities/activities.controller';
import { ActivitiesService } from './activities/activities.service';
import { GroupPostsService } from './group-posts/group-posts.service';
import { GroupPost, GroupPostSchema } from './schemas/group-post.schema';
import { GroupPostComment, GroupPostCommentSchema } from './schemas/group-post-comment.schema';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    MongooseModule.forFeature([
      { name: GroupPost.name, schema: GroupPostSchema },
      { name: GroupPostComment.name, schema: GroupPostCommentSchema },
    ]),
  ],
  controllers: [GroupsController, ActivitiesController],
  providers: [GroupsService, ActivitiesService, GroupPostsService],
  exports: [GroupsService, ActivitiesService, GroupPostsService],
})
export class SocialModule {}

