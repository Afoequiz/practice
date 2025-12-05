import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CommissionsService } from './commissions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { TenantRole, CommissionStatus } from '@prisma/client';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Commissions')
@ApiBearerAuth()
@Controller('commissions')
@UseGuards(JwtAuthGuard, TenantGuard)
export class CommissionsController {
  constructor(private readonly commissionsService: CommissionsService) {}

  /**
   * Dashboard de comisiones del usuario logueado - Resumen
   * GET /me/commissions/summary?from=2024-01-01&to=2024-01-31
   */
  @Get('me/summary')
  @ApiOperation({ summary: 'Get my commissions summary' })
  @ApiQuery({ name: 'from', required: true, type: String })
  @ApiQuery({ name: 'to', required: true, type: String })
  async getMySummary(
    @Request() req,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    const fromDate = new Date(from);
    const toDate = new Date(to);

    return await this.commissionsService.getUserCommissionsSummary(
      userId,
      tenantId,
      fromDate,
      toDate,
    );
  }

  /**
   * Dashboard de comisiones del usuario logueado - Detalle
   * GET /me/commissions/details?from=2024-01-01&to=2024-01-31&status=APPROVED&page=1&limit=20
   */
  @Get('me/details')
  @ApiOperation({ summary: 'Get my commissions details' })
  @ApiQuery({ name: 'from', required: true, type: String })
  @ApiQuery({ name: 'to', required: true, type: String })
  @ApiQuery({ name: 'status', required: false, enum: CommissionStatus })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMyDetails(
    @Request() req,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('status') status?: CommissionStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    const fromDate = new Date(from);
    const toDate = new Date(to);

    return await this.commissionsService.getUserCommissionsDetails(
      userId,
      tenantId,
      fromDate,
      toDate,
      page || 1,
      limit || 20,
      status,
    );
  }

  /**
   * Resumen de comisiones para admin del taller
   * Solo accesible por OWNER, ADMIN, BRANCH_MANAGER
   * GET /admin/commissions/summary?from=2024-01-01&to=2024-01-31&userId=usr001&status=PENDING
   */
  @Get('admin/summary')
  @UseGuards(RolesGuard)
  @Roles(TenantRole.OWNER, TenantRole.ADMIN, TenantRole.BRANCH_MANAGER)
  @ApiOperation({ summary: 'Get tenant commissions summary (Admin only)' })
  @ApiQuery({ name: 'from', required: true, type: String })
  @ApiQuery({ name: 'to', required: true, type: String })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: CommissionStatus })
  async getTenantSummary(
    @Request() req,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('userId') userId?: string,
    @Query('status') status?: CommissionStatus,
  ) {
    const tenantId = req.user.tenantId;

    const fromDate = new Date(from);
    const toDate = new Date(to);

    return await this.commissionsService.getTenantCommissionsSummary(
      tenantId,
      fromDate,
      toDate,
      userId,
      status,
    );
  }

  /**
   * Aprobar comisiones (solo admin)
   * POST /admin/commissions/approve
   */
  @Post('admin/approve')
  @UseGuards(RolesGuard)
  @Roles(TenantRole.OWNER, TenantRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve commissions (Admin only)' })
  async approveCommissions(
    @Request() req,
    @Body()
    body: {
      commissionIds: string[];
      notes?: string;
    },
  ) {
    const approvedById = req.user.id;

    const result = await this.commissionsService.approveCommissions(
      body.commissionIds,
      approvedById,
      body.notes,
    );

    return {
      approved: result.count,
      message: `${result.count} commissions approved successfully`,
    };
  }

  /**
   * Marcar comisiones como pagadas (solo admin)
   * POST /admin/commissions/mark-paid
   */
  @Post('admin/mark-paid')
  @UseGuards(RolesGuard)
  @Roles(TenantRole.OWNER, TenantRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark commissions as paid (Admin only)' })
  async markAsPaid(
    @Request() req,
    @Body()
    body: {
      commissionIds: string[];
      paidAt?: string;
      notes?: string;
    },
  ) {
    const paidAt = body.paidAt ? new Date(body.paidAt) : new Date();

    const result = await this.commissionsService.markCommissionsAsPaid(
      body.commissionIds,
      paidAt,
      body.notes,
    );

    return {
      paid: result.count,
      message: `${result.count} commissions marked as paid successfully`,
    };
  }
}
