import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import { VendorsService } from './vendors.service';

@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendors: VendorsService) {}

  @AllowDesktop()
  @Get('categories')
  categories() {
    return this.vendors.categories();
  }

  @AllowDesktop()
  @Get('invite/:token')
  getInvite(@Param('token') token: string) {
    return this.vendors.getInvite(token);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR)
  @Get()
  list(@Query('category') category?: string, @Query('city') city?: string) {
    return this.vendors.listLive({ category, city });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR)
  @Get('shortlist/mine')
  shortlist(@Request() req: { user: AuthenticatedUser }) {
    return this.vendors.myShortlist(req.user);
  }

  @AllowDesktop()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.VENDOR)
  @Get('me/dashboard')
  dashboard(@Request() req: { user: AuthenticatedUser }) {
    return this.vendors.myDashboard(req.user);
  }

  @AllowDesktop()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.VENDOR)
  @Patch('me')
  updateMine(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.vendors.updateMine(req.user, body || {});
  }

  @AllowDesktop()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.VENDOR)
  @Post('me/submit')
  submitMine(@Request() req: { user: AuthenticatedUser }) {
    return this.vendors.submitMine(req.user);
  }

  @AllowDesktop()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.VENDOR)
  @Post('me/photos/presign')
  presign(
    @Request() req: { user: AuthenticatedUser },
    @Body() body: { contentType: string; fileSizeBytes: number },
  ) {
    return this.vendors.presignPhoto(req.user, body.contentType, body.fileSizeBytes);
  }

  @AllowDesktop()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.VENDOR)
  @Post('me/photos')
  addPhoto(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.vendors.addPhoto(req.user, body || {});
  }

  @AllowDesktop()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.VENDOR)
  @Post('me/packages')
  addPackage(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.vendors.addPackage(req.user, body || {});
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR, Role.ADMIN, Role.STAFF)
  @Post('invites')
  createInvite(@Request() req: { user: AuthenticatedUser }, @Body() body: any) {
    return this.vendors.createInvite(req.user, body || {});
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR, Role.VENDOR)
  @Get('enquiries/mine')
  myEnquiries(@Request() req: { user: AuthenticatedUser }) {
    return this.vendors.myEnquiries(req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR, Role.VENDOR)
  @Post('enquiries/:id/reply')
  reply(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { body?: string },
  ) {
    return this.vendors.replyEnquiry(req.user, id, body?.body || '');
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @AllowDesktop()
  @Get('admin/queue')
  adminQueue() {
    return this.vendors.adminQueue();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @AllowDesktop()
  @Post('admin/:id/decide')
  adminDecide(@Param('id') id: string, @Body() body: { status: 'LIVE' | 'REJECTED'; reviewNote?: string }) {
    return this.vendors.adminDecide(id, body.status, body.reviewNote);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR, Role.VENDOR, Role.ADMIN, Role.STAFF)
  @Get(':id')
  getOne(@Request() req: { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.vendors.getPublic(id, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR)
  @Post(':id/enquire')
  enquire(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.vendors.sendEnquiry(req.user, id, body || {});
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR)
  @Post(':id/reviews')
  review(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.vendors.addReview(req.user, id, body || {});
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE, Role.CREATOR)
  @Post(':id/shortlist')
  toggleShortlist(@Request() req: { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.vendors.toggleShortlist(req.user, id);
  }

  @AllowDesktop()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.VENDOR)
  @Post('reviews/:id/reply')
  replyReview(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { reply?: string },
  ) {
    return this.vendors.replyReview(req.user, id, body?.reply || '');
  }
}
