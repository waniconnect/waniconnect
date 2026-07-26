import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { BiodataImportController } from './biodata-import.controller';
import { BiodataImportService } from './biodata-import.service';
import { BiodataImportWorker } from './biodata-import.worker';
import { GeminiBiodataService } from './gemini-biodata.service';
import { BiodataMalwareScannerService } from './biodata-malware-scanner.service';

@Module({
  imports: [PrismaModule],
  controllers: [BiodataImportController],
  providers: [
    BiodataImportService,
    BiodataImportWorker,
    GeminiBiodataService,
    BiodataMalwareScannerService,
  ],
})
export class BiodataImportModule {}
