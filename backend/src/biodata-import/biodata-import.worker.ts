import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BiodataImportService } from './biodata-import.service';

@Injectable()
export class BiodataImportWorker {
  private processing = false;
  private maintaining = false;

  constructor(private readonly imports: BiodataImportService) {}

  @Cron('*/5 * * * * *')
  async processQueue() {
    if (this.processing) return;
    this.processing = true;
    try {
      for (let count = 0; count < 3; count += 1) {
        const found = await this.imports.processNext();
        if (!found) break;
      }
    } finally {
      this.processing = false;
    }
  }

  @Cron('0 */15 * * * *')
  async runMaintenance() {
    if (this.maintaining) return;
    this.maintaining = true;
    try {
      await this.imports.recoverLeasesAndPurge();
    } finally {
      this.maintaining = false;
    }
  }
}
