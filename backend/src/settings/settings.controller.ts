import { Body, Controller, Delete, Get, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { ChangeSettingsPasswordDto } from './dto/change-settings-password.dto';
import {
  ConfirmContactVerifyDto,
  ConfirmEmailChangeDto,
  ConfirmPhoneChangeDto,
  RequestEmailChangeDto,
  RequestPhoneChangeDto,
} from './dto/request-contact-change.dto';
import { SetAccountPausedDto } from './dto/set-account-paused.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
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

  @Post('contact/email/request')
  requestEmailChange(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: RequestEmailChangeDto,
  ) {
    return this.settingsService.requestEmailChange(req.user, dto);
  }

  @Post('contact/email/confirm')
  confirmEmailChange(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: ConfirmEmailChangeDto,
  ) {
    return this.settingsService.confirmEmailChange(req.user, dto);
  }

  @Post('contact/phone/request')
  requestPhoneChange(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: RequestPhoneChangeDto,
  ) {
    return this.settingsService.requestPhoneChange(req.user, dto);
  }

  @Post('contact/phone/confirm')
  confirmPhoneChange(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: ConfirmPhoneChangeDto,
  ) {
    return this.settingsService.confirmPhoneChange(req.user, dto);
  }

  @Post('contact/email/verify/request')
  requestEmailVerify(@Request() req: { user: AuthenticatedUser }) {
    return this.settingsService.requestEmailVerify(req.user);
  }

  @Post('contact/email/verify/confirm')
  confirmEmailVerify(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: ConfirmContactVerifyDto,
  ) {
    return this.settingsService.confirmEmailVerify(req.user, dto);
  }

  @Post('contact/phone/verify/request')
  requestPhoneVerify(@Request() req: { user: AuthenticatedUser }) {
    return this.settingsService.requestPhoneVerify(req.user);
  }

  @Post('contact/phone/verify/confirm')
  confirmPhoneVerify(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: ConfirmContactVerifyDto,
  ) {
    return this.settingsService.confirmPhoneVerify(req.user, dto);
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
    return this.settingsService.setAccountPaused(req.user, dto);
  }

  @Delete('account')
  deleteAccount(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: DeleteAccountDto,
  ) {
    return this.settingsService.deleteAccount(req.user, dto);
  }
}
