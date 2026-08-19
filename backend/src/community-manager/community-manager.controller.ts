import {
	Body,
	Controller,
	Delete,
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
import { CommunityManagerService } from './community-manager.service';
import { ReferralSignupDto } from './dto/referral-signup.dto';
import { ReferralListQueryDto } from './dto/referral-list-query.dto';
import { CreateManagerNoteDto } from './dto/create-manager-note.dto';
import { UpdateCrmStatusDto } from './dto/update-crm-status.dto';
import { CreateManualReferralDto } from './dto/create-manual-referral.dto';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';
import {
	AddTeamMemberDto,
	AssignReferralDto,
	AuditLogsQueryDto,
	BulkCrmStatusDto,
	CreateIntroDto,
	EscalateReferralDto,
	MatchCompareQueryDto,
	MatchReadyQueryDto,
	RespondDecisionDto,
} from './dto/community-actions.dto';
import { Step1Dto } from '../profile/dto/step1.dto';
import { Step2Dto } from '../profile/dto/step2.dto';
import { Step3Dto } from '../profile/dto/step3.dto';
import { Step4Dto } from '../profile/dto/step4.dto';
import { Step5Dto } from '../profile/dto/step5.dto';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import { Throttle } from '@nestjs/throttler';
import type { Request as ExpressRequest } from 'express';
import { sessionMetaFromRequest } from '../auth/session-meta';
import { CommunityCrmFeature } from './community-crm-feature.decorator';
import { CommunityCrmFeatureGuard } from './community-crm-feature.guard';
import { UpdateCommunityProfileDto } from './dto/update-community-profile.dto';
import { getCommunityCrmFlags } from './community-crm-flags';

@Controller('community')
export class CommunityManagerController {
	constructor(private readonly service: CommunityManagerService) {}

	// ──────────── CM-protected endpoints ────────────

	@Get('dashboard')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	getDashboard(@Request() req: { user: AuthenticatedUser }) {
		return this.service.getDashboard(req.user.userId);
	}

	@Get('crm-features')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	getCrmFeatures() {
		const flags = getCommunityCrmFlags();
		return {
			v2Enabled: flags.v2Enabled,
			manualAdd: flags.manualAdd,
			analytics: flags.analytics,
			bulkCrm: flags.bulkCrm,
		};
	}

	@Get('analytics')
	@UseGuards(JwtAuthGuard, RolesGuard, CommunityCrmFeatureGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	@CommunityCrmFeature('analytics')
	getAnalytics(
		@Request() req: { user: AuthenticatedUser },
		@Query() query: AnalyticsQueryDto,
	) {
		return this.service.getAnalytics(req.user.userId, query.days ?? 30);
	}

	@Get('referrals')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	getReferrals(
		@Request() req: { user: AuthenticatedUser },
		@Query() query: ReferralListQueryDto,
	) {
		return this.service.getReferrals(req.user.userId, query);
	}

	@Post('referrals/manual')
	@UseGuards(JwtAuthGuard, RolesGuard, CommunityCrmFeatureGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	@CommunityCrmFeature('manualAdd')
	createManualReferral(
		@Request() req: { user: AuthenticatedUser },
		@Body() body: CreateManualReferralDto,
	) {
		return this.service.createManualReferral(req.user.userId, body);
	}

	@Get('referrals/:profileId')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	getReferralProfile(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
	) {
		return this.service.getReferralProfile(req.user.userId, profileId);
	}

	@Get('network/peers')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	listNetworkPeers(@Request() req: { user: AuthenticatedUser }) {
		return this.service.listNetworkPeers(req.user.userId);
	}

	@Post('referrals/:profileId/notes')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	addProfileNote(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
		@Body() body: CreateManagerNoteDto,
	) {
		return this.service.addProfileNote(req.user.userId, profileId, body);
	}

	@Patch('referrals/:profileId/crm-status')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	updateCrmStatus(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
		@Body() body: UpdateCrmStatusDto,
	) {
		return this.service.updateCrmStatus(req.user.userId, profileId, body);
	}

	@Get('team')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	listTeam(@Request() req: { user: AuthenticatedUser }) {
		return this.service.listTeam(req.user.userId);
	}

	@Post('team')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	addTeamMember(
		@Request() req: { user: AuthenticatedUser },
		@Body() body: AddTeamMemberDto,
	) {
		return this.service.addTeamMember(req.user.userId, body);
	}

	@Delete('team/:memberId')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	removeTeamMember(
		@Request() req: { user: AuthenticatedUser },
		@Param('memberId') memberId: string,
	) {
		return this.service.removeTeamMember(req.user.userId, memberId);
	}

	@Post('adopt/:profileId')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	requestAdopt(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
	) {
		return this.service.requestAdopt(req.user.userId, profileId);
	}

	@Get('adopt/pending')
	@UseGuards(JwtAuthGuard, RolesGuard)
	getPendingAdoptRequests(@Request() req: { user: AuthenticatedUser }) {
		return this.service.getPendingAdoptRequests(req.user.userId);
	}

	@Patch('adopt/:id/respond')
	@UseGuards(JwtAuthGuard, RolesGuard)
	respondToAdopt(
		@Request() req: { user: AuthenticatedUser },
		@Param('id') id: string,
		@Body() body: RespondDecisionDto,
	) {
		return this.service.respondToAdopt(req.user.userId, id, body.approve);
	}

	@Get('intros')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	listIntros(@Request() req: { user: AuthenticatedUser }) {
		return this.service.listIntros(req.user.userId);
	}

	@Post('intros')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	createIntro(
		@Request() req: { user: AuthenticatedUser },
		@Body() body: CreateIntroDto,
	) {
		return this.service.createIntro(req.user.userId, body);
	}

	@Get('intros/pending')
	@UseGuards(JwtAuthGuard, RolesGuard)
	getPendingIntros(@Request() req: { user: AuthenticatedUser }) {
		return this.service.getPendingIntrosForCandidate(req.user.userId);
	}

	@Patch('intros/:id/respond')
	@UseGuards(JwtAuthGuard, RolesGuard)
	respondToIntro(
		@Request() req: { user: AuthenticatedUser },
		@Param('id') id: string,
		@Body() body: RespondDecisionDto,
	) {
		return this.service.respondToIntro(req.user.userId, id, body.approve);
	}

	@Get('match/ready')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	listReadyToMatch(
		@Request() req: { user: AuthenticatedUser },
		@Query() query: MatchReadyQueryDto,
	) {
		return this.service.listReadyToMatch(req.user.userId, query.limit ?? 40);
	}

	@Get('match/suggested')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	listSuggestedMatches(
		@Request() req: { user: AuthenticatedUser },
		@Query() query: MatchReadyQueryDto,
	) {
		return this.service.listSuggestedMatches(req.user.userId, query.limit ?? 24);
	}

	@Get('match/compare')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	compareProfiles(
		@Request() req: { user: AuthenticatedUser },
		@Query() query: MatchCompareQueryDto,
	) {
		return this.service.compareProfiles(req.user.userId, query.profileAId, query.profileBId);
	}

	@Get('pipeline')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	getPipeline(@Request() req: { user: AuthenticatedUser }) {
		return this.service.getPipeline(req.user.userId);
	}

	@Post('pipeline/assign')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	assignReferral(
		@Request() req: { user: AuthenticatedUser },
		@Body() body: AssignReferralDto,
	) {
		return this.service.assignReferral(req.user.userId, body);
	}

	@Get('audit-logs')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	listAuditLogs(
		@Request() req: { user: AuthenticatedUser },
		@Query() query: AuditLogsQueryDto,
	) {
		return this.service.listAuditLogs(req.user.userId, query.limit ?? 50);
	}

	@Post('referrals/crm-status/bulk')
	@UseGuards(JwtAuthGuard, RolesGuard, CommunityCrmFeatureGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	@CommunityCrmFeature('bulkCrm')
	updateBulkCrmStatus(
		@Request() req: { user: AuthenticatedUser },
		@Body() body: BulkCrmStatusDto,
	) {
		return this.service.updateBulkCrmStatus(req.user.userId, body);
	}

	@Post('referrals/:profileId/escalate')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	escalateReferral(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
		@Body() body: EscalateReferralDto,
	) {
		return this.service.escalateReferral(req.user.userId, profileId, body);
	}

	@Get('share/profile/:profileId')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	getProfileShareLink(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
	) {
		return this.service.getProfileShareLink(req.user.userId, profileId);
	}

	@Get('community-profile')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	getCommunityProfileSettings(@Request() req: { user: AuthenticatedUser }) {
		return this.service.getCommunityProfileSettings(req.user.userId);
	}

	@Patch('community-profile')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	updateCommunityProfileSettings(
		@Request() req: { user: AuthenticatedUser },
		@Body() body: UpdateCommunityProfileDto,
	) {
		return this.service.updateCommunityProfileSettings(req.user.userId, body);
	}

	@Get('link')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	getReferralLink(@Request() req: { user: AuthenticatedUser }) {
		return this.service.getReferralLink(req.user.userId);
	}

	@Post('edit-permission/:profileId')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	requestEditPermission(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
	) {
		return this.service.requestEditPermission(req.user.userId, profileId);
	}

	@Patch('profile/:profileId/step1')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	updateStep1(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
		@Body() body: Step1Dto,
	) {
		return this.service.updateProfileStep(req.user.userId, profileId, 1, body);
	}

	@Patch('profile/:profileId/step2')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	updateStep2(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
		@Body() body: Step2Dto,
	) {
		return this.service.updateProfileStep(req.user.userId, profileId, 2, body);
	}

	@Patch('profile/:profileId/step3')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	updateStep3(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
		@Body() body: Step3Dto,
	) {
		return this.service.updateProfileStep(req.user.userId, profileId, 3, body);
	}

	@Patch('profile/:profileId/step4')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	updateStep4(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
		@Body() body: Step4Dto,
	) {
		return this.service.updateProfileStep(req.user.userId, profileId, 4, body);
	}

	@Patch('profile/:profileId/step5')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.COMMUNITY_MANAGER)
	updateStep5(
		@Request() req: { user: AuthenticatedUser },
		@Param('profileId') profileId: string,
		@Body() body: Step5Dto,
	) {
		return this.service.updateProfileStep(req.user.userId, profileId, 5, body);
	}

	// ──────────── User-protected endpoints (any authenticated user) ────────────

	@Get('edit-permissions/pending')
	@UseGuards(JwtAuthGuard, RolesGuard)
	getPendingEditPermissions(@Request() req: { user: AuthenticatedUser }) {
		return this.service.getPendingEditPermissions(req.user.userId);
	}

	@Patch('edit-permission/:id/respond')
	@UseGuards(JwtAuthGuard, RolesGuard)
	respondToEditPermission(
		@Request() req: { user: AuthenticatedUser },
		@Param('id') id: string,
		@Body() body: RespondDecisionDto,
	) {
		return this.service.respondToEditPermission(req.user.userId, id, body.approve);
	}

	// ──────────── Public endpoints (no auth) ────────────

	@AllowDesktop()
	@Get('join/:slug')
	validateReferralSlug(@Param('slug') slug: string) {
		return this.service.validateReferralSlug(slug);
	}

	@AllowDesktop()
	@Post('join/:slug/signup')
	@Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
	referralSignup(
		@Param('slug') slug: string,
		@Body() dto: ReferralSignupDto,
		@Request() req: ExpressRequest,
	) {
		return this.service.referralSignup(slug, dto, sessionMetaFromRequest(req));
	}
}
