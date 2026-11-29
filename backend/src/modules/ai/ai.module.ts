import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { SparkService } from './services/spark.service';
import { SpeechRecognitionService } from './services/speech-recognition.service';
import { Conversation, ConversationSchema } from './schemas/conversation.schema';
import { UserMemory, UserMemorySchema } from './schemas/user-memory.schema';
import { MemoryService } from './services/memory.service';
import { ModelRouterService } from './services/model-router.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
      { name: UserMemory.name, schema: UserMemorySchema },
    ]),
    PrismaModule,
  ],
  controllers: [AiController],
  providers: [AiService, SparkService, SpeechRecognitionService, MemoryService, ModelRouterService],
  exports: [AiService, SparkService, SpeechRecognitionService, MemoryService, ModelRouterService],
})
export class AiModule {}

