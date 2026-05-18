import { Body, Controller, Delete, Get, Patch, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { ChangeSettingsPasswordDto } from './dto/change-settings-password.dto';
import { SetAccountPausedDto } from './dto/set-account-paused.dto';
import { UpdateSettingsAccountDto } from './dto/update-settings-account.dto';
import { UpdateSettingsPreferencesDto } from './dto/update-settings-preferences.dto';
import { SettingsService } from './settings.service';

@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('me')
  getMe(@Request() req: { user: AuthenticatedUser }) {
    return this.settingsService.getSettingsOverview(req.user);
  }

  @Get('reported-users')
  getReportedUsers(@Request() req: { user: AuthenticatedUser }) {
    return this.settingsService.getReportedUsers(req.user);
  }

  @Get('hidden-users')
  getHiddenUsers(@Request() req: { user: AuthenticatedUser }) {
    return this.settingsService.getHiddenUsers(req.user);
  }

  @Patch('account')
  updateAccount(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: UpdateSettingsAccountDto,
  ) {
    return this.settingsService.updateAccount(req.user, dto);
  }

  @Patch('preferences')
  updatePreferences(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: UpdateSettingsPreferencesDto,
  ) {
    return this.settingsService.updatePreferences(req.user, dto);
  }

  @Patch('password')
  changePassword(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: ChangeSettingsPasswordDto,
  ) {
    return this.settingsService.changePassword(req.user, dto);
  }

  @Patch('pause')
  setPaused(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: SetAccountPausedDto,
  ) {
    return this.settingsService.setAccountPaused(req.user, dto.paused);
  }

  @Delete('account')
  deleteAccount(@Request() req: { user: AuthenticatedUser }) {
    return this.settingsService.deleteAccount(req.user);
  }
}
