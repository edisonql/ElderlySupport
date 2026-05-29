import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { SparkService } from './services/spark.service';
import { SpeechRecognitionService } from './services/speech-recognition.service';
import { Conversation, ConversationSchema } from './schemas/conversation.schema';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
    ]),
    PrismaModule,
  ],
  controllers: [AiController],
  providers: [AiService, SparkService, SpeechRecognitionService],
  exports: [AiService, SparkService, SpeechRecognitionService],
})
export class AiModule {}

