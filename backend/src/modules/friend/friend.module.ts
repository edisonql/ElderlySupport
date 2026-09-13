import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { FriendController } from './friend.controller';
import { FriendService } from './friend.service';
import { MomentController } from './moment.controller';
import { MomentService } from './moment.service';

/**
 * 好友/私信/动态模块
 */
@Module({
  imports: [PrismaModule],
  controllers: [FriendController, MomentController],
  providers: [FriendService, MomentService],
  exports: [FriendService, MomentService],
})
export class FriendModule {}