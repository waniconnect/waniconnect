import { Body, Controller, Delete, Get, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { WeddingService } from './wedding.service';
import { AllowDesktop } from '../security/allow-desktop.decorator';

@Controller('wedding')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WeddingController {
  constructor(private readonly wedding: WeddingService) {}

  @Get('catalog')
  @Roles(Role.CANDIDATE, Role.CREATOR, Role.ADMIN, Role.STAFF)
  catalog() {
    return this.wedding.catalog();
  }

  @Get('plan')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  getPlan(@Request() req: { user: AuthenticatedUser }) {
    return this.wedding.getPlan(req.user);
  }

  @Post('plan')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  startPlan(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.wedding.startPlan(req.user, body || {});
  }

  @Patch('plan')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  updatePlan(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.wedding.updatePlan(req.user, body || {});
  }

  @Patch('programs/:key')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  updateProgram(
    @Request() req: { user: AuthenticatedUser },
    @Param('key') key: string,
    @Body() body: any,
  ) {
    return this.wedding.updateProgram(req.user, key, body || {});
  }

  @Patch('items/:id')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  toggleItem(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { done?: boolean; hidden?: boolean; titleEn?: string; titleMr?: string; quantity?: string | null },
  ) {
    return this.wedding.updateItem(req.user, id, body || {});
  }

  @Delete('items/:id')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  deleteItem(@Request() req: { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.wedding.deleteItem(req.user, id);
  }

  @Post('items')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  addItem(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.wedding.addItem(req.user, body || {});
  }

  @Post('guests')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  addGuest(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.wedding.addGuest(req.user, body || {});
  }

  @Patch('guests/:id')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  toggleGuest(@Request() req: { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.wedding.toggleGuest(req.user, id);
  }

  @Post('budget')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  addBudget(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.wedding.addBudgetItem(req.user, body || {});
  }
}

@Controller('wedding')
export class WeddingPublicController {
  constructor(private readonly wedding: WeddingService) {}

  @AllowDesktop()
  @Get('public-catalog')
  publicCatalog() {
    return this.wedding.catalog();
  }
}
