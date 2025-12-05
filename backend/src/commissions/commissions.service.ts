import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CommissionStatus, TenantRole, Prisma } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class CommissionsService {
  private readonly logger = new Logger(CommissionsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Calcula y genera comisiones para una orden de trabajo completada
   * REGLA PRINCIPAL: Las comisiones se calculan SOLO sobre mano de obra
   */
  async calculateCommissionsForWorkOrder(workOrderId: string) {
    // 1. Obtener orden de trabajo con validaciones
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: {
        laborLines: {
          include: {
            assignedTo: true,
            service: true,
          },
        },
        tenant: true,
      },
    });

    if (!workOrder) {
      throw new BadRequestException('Work order not found');
    }

    // 2. Validar que la orden esté completada
    if (!['COMPLETED', 'DELIVERED'].includes(workOrder.status)) {
      throw new BadRequestException(
        'Cannot calculate commissions for non-completed order',
      );
    }

    // 3. Verificar que no existan comisiones ya generadas (no canceladas)
    const existingCommissions = await this.prisma.commissionRecord.findFirst({
      where: {
        workOrderId: workOrder.id,
        status: { not: CommissionStatus.CANCELLED },
      },
    });

    if (existingCommissions) {
      throw new BadRequestException(
        'Commissions already generated for this order',
      );
    }

    // 4. Validar que haya mano de obra
    if (workOrder.laborSubtotal.lte(0)) {
      this.logger.log(
        `Work order ${workOrder.orderNumber} has no labor, skipping commissions`,
      );
      return [];
    }

    const commissions: Prisma.CommissionRecordCreateManyInput[] = [];

    // 5. Calcular comisión por cada línea de mano de obra
    for (const laborLine of workOrder.laborLines) {
      if (!laborLine.assignedTo) {
        this.logger.warn(
          `Labor line ${laborLine.id} has no assigned user, skipping commission`,
        );
        continue;
      }

      // Encontrar la mejor regla de comisión aplicable
      const rule = await this.findBestCommissionRule(
        workOrder.tenantId,
        laborLine.assignedTo.id,
        laborLine.assignedTo.tenantRole,
        laborLine.serviceId,
      );

      // Determinar el porcentaje a aplicar
      const percentage =
        rule?.percentage ||
        laborLine.assignedTo.defaultCommissionPercentage ||
        new Decimal(0);

      // Calcular monto de comisión
      const commissionAmount = laborLine.subtotal
        .mul(percentage)
        .div(100)
        .toDecimalPlaces(2);

      commissions.push({
        tenantId: workOrder.tenantId,
        userId: laborLine.assignedTo.id,
        workOrderId: workOrder.id,
        workOrderLaborLineId: laborLine.id,
        laborAmount: laborLine.subtotal,
        percentageApplied: percentage,
        commissionAmount: commissionAmount,
        status: CommissionStatus.PENDING,
        generatedAt: new Date(),
      });

      this.logger.log(
        `Commission calculated: ${laborLine.assignedTo.firstName} ${laborLine.assignedTo.lastName} - $${commissionAmount} (${percentage}% of $${laborLine.subtotal})`,
      );
    }

    // 6. Crear registros de comisión en una transacción
    if (commissions.length > 0) {
      await this.prisma.commissionRecord.createMany({
        data: commissions,
      });

      this.logger.log(
        `Generated ${commissions.length} commission records for WO ${workOrder.orderNumber}`,
      );
    }

    return commissions;
  }

  /**
   * Encuentra la mejor regla de comisión aplicable
   * Prioridad:
   * 1. Usuario específico + Servicio específico
   * 2. Usuario específico (cualquier servicio)
   * 3. Rol + Servicio específico
   * 4. Rol (cualquier servicio)
   */
  private async findBestCommissionRule(
    tenantId: string,
    userId: string,
    role: TenantRole | null,
    serviceId: string,
  ) {
    const now = new Date();

    const rules = await this.prisma.commissionRule.findMany({
      where: {
        tenantId,
        isActive: true,
        validFrom: { lte: now },
        OR: [{ validTo: null }, { validTo: { gte: now } }],
      },
      orderBy: {
        priority: 'desc',
      },
    });

    // Buscar la regla más específica
    // 1. Usuario + Servicio
    let bestRule = rules.find(
      (r) => r.userId === userId && r.serviceId === serviceId,
    );
    if (bestRule) return bestRule;

    // 2. Usuario (cualquier servicio)
    bestRule = rules.find((r) => r.userId === userId && r.serviceId === null);
    if (bestRule) return bestRule;

    // 3. Rol + Servicio
    if (role) {
      bestRule = rules.find(
        (r) => r.role === role && r.serviceId === serviceId && r.userId === null,
      );
      if (bestRule) return bestRule;
    }

    // 4. Rol (cualquier servicio)
    if (role) {
      bestRule = rules.find(
        (r) => r.role === role && r.serviceId === null && r.userId === null,
      );
      if (bestRule) return bestRule;
    }

    return null;
  }

  /**
   * Obtiene el resumen de comisiones de un usuario por periodo
   */
  async getUserCommissionsSummary(
    userId: string,
    tenantId: string,
    from: Date,
    to: Date,
  ) {
    // Total de comisiones
    const summary = await this.prisma.commissionRecord.aggregate({
      where: {
        userId,
        tenantId,
        generatedAt: {
          gte: from,
          lte: to,
        },
        status: { not: CommissionStatus.CANCELLED },
      },
      _sum: {
        commissionAmount: true,
        laborAmount: true,
      },
      _avg: {
        percentageApplied: true,
      },
      _count: true,
    });

    // Por estado
    const byStatus = await this.prisma.commissionRecord.groupBy({
      by: ['status'],
      where: {
        userId,
        tenantId,
        generatedAt: {
          gte: from,
          lte: to,
        },
      },
      _sum: {
        commissionAmount: true,
      },
      _count: true,
    });

    // Conteo de órdenes únicas
    const uniqueWorkOrders = await this.prisma.commissionRecord.findMany({
      where: {
        userId,
        tenantId,
        generatedAt: {
          gte: from,
          lte: to,
        },
        status: { not: CommissionStatus.CANCELLED },
      },
      select: {
        workOrderId: true,
      },
      distinct: ['workOrderId'],
    });

    const averageTicket =
      summary._count > 0
        ? (summary._sum.laborAmount || new Decimal(0)).div(uniqueWorkOrders.length)
        : new Decimal(0);

    return {
      period: { from, to },
      summary: {
        totalCommissions: summary._sum.commissionAmount || 0,
        totalLaborAmount: summary._sum.laborAmount || 0,
        averagePercentage: summary._avg.percentageApplied || 0,
        workOrdersCount: uniqueWorkOrders.length,
        averageTicket: averageTicket.toNumber(),
      },
      byStatus: byStatus.reduce((acc, item) => {
        acc[item.status] = {
          count: item._count,
          amount: item._sum.commissionAmount || 0,
        };
        return acc;
      }, {} as any),
    };
  }

  /**
   * Obtiene el detalle de comisiones de un usuario
   */
  async getUserCommissionsDetails(
    userId: string,
    tenantId: string,
    from: Date,
    to: Date,
    page: number = 1,
    limit: number = 20,
    status?: CommissionStatus,
  ) {
    const skip = (page - 1) * limit;

    const where: Prisma.CommissionRecordWhereInput = {
      userId,
      tenantId,
      generatedAt: {
        gte: from,
        lte: to,
      },
    };

    if (status) {
      where.status = status;
    }

    const [data, total] = await Promise.all([
      this.prisma.commissionRecord.findMany({
        where,
        include: {
          workOrder: {
            include: {
              customer: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
              vehicle: {
                select: {
                  make: true,
                  model: true,
                  year: true,
                  licensePlate: true,
                },
              },
            },
          },
          workOrderLaborLine: {
            include: {
              service: {
                select: {
                  code: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          generatedAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.commissionRecord.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Aprobar comisiones (solo admin)
   */
  async approveCommissions(
    commissionIds: string[],
    approvedById: string,
    notes?: string,
  ) {
    const result = await this.prisma.commissionRecord.updateMany({
      where: {
        id: { in: commissionIds },
        status: CommissionStatus.PENDING,
      },
      data: {
        status: CommissionStatus.APPROVED,
        approvedAt: new Date(),
        approvedById,
        notes,
      },
    });

    this.logger.log(
      `Approved ${result.count} commissions by user ${approvedById}`,
    );

    return result;
  }

  /**
   * Marcar comisiones como pagadas
   */
  async markCommissionsAsPaid(
    commissionIds: string[],
    paidAt: Date,
    notes?: string,
  ) {
    const result = await this.prisma.commissionRecord.updateMany({
      where: {
        id: { in: commissionIds },
        status: CommissionStatus.APPROVED,
      },
      data: {
        status: CommissionStatus.PAID,
        paidAt,
        notes,
      },
    });

    this.logger.log(`Marked ${result.count} commissions as paid`);

    return result;
  }

  /**
   * Cancelar comisiones (ej: si la OT se cancela)
   */
  async cancelCommissions(workOrderId: string, reason: string) {
    const result = await this.prisma.commissionRecord.updateMany({
      where: {
        workOrderId,
        status: CommissionStatus.PENDING,
      },
      data: {
        status: CommissionStatus.CANCELLED,
        notes: reason,
      },
    });

    this.logger.warn(
      `Cancelled ${result.count} commissions for WO ${workOrderId}: ${reason}`,
    );

    return result;
  }

  /**
   * Resumen de comisiones para admin del taller
   */
  async getTenantCommissionsSummary(
    tenantId: string,
    from: Date,
    to: Date,
    userId?: string,
    status?: CommissionStatus,
  ) {
    const where: Prisma.CommissionRecordWhereInput = {
      tenantId,
      generatedAt: {
        gte: from,
        lte: to,
      },
    };

    if (userId) {
      where.userId = userId;
    }

    if (status) {
      where.status = status;
    }

    // Totales generales
    const summary = await this.prisma.commissionRecord.aggregate({
      where,
      _sum: {
        commissionAmount: true,
        laborAmount: true,
      },
      _count: true,
    });

    // Por usuario
    const byUser = await this.prisma.commissionRecord.groupBy({
      by: ['userId'],
      where,
      _sum: {
        commissionAmount: true,
        laborAmount: true,
      },
      _avg: {
        percentageApplied: true,
      },
      _count: true,
      orderBy: {
        _sum: {
          commissionAmount: 'desc',
        },
      },
    });

    // Obtener info de usuarios
    const userIds = byUser.map((item) => item.userId);
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        tenantRole: true,
      },
    });

    const byUserWithInfo = byUser.map((item) => {
      const user = users.find((u) => u.id === item.userId);
      return {
        user,
        totalCommissions: item._sum.commissionAmount || 0,
        totalLaborAmount: item._sum.laborAmount || 0,
        averagePercentage: item._avg.percentageApplied || 0,
        workOrdersCount: item._count,
      };
    });

    // Por estado
    const byStatus = await this.prisma.commissionRecord.groupBy({
      by: ['status'],
      where,
      _sum: {
        commissionAmount: true,
      },
      _count: true,
    });

    // Conteo de usuarios únicos
    const uniqueUsers = await this.prisma.commissionRecord.findMany({
      where,
      select: {
        userId: true,
      },
      distinct: ['userId'],
    });

    // Conteo de work orders únicos
    const uniqueWorkOrders = await this.prisma.commissionRecord.findMany({
      where,
      select: {
        workOrderId: true,
      },
      distinct: ['workOrderId'],
    });

    return {
      period: { from, to },
      summary: {
        totalCommissions: summary._sum.commissionAmount || 0,
        totalLaborAmount: summary._sum.laborAmount || 0,
        workOrdersCount: uniqueWorkOrders.length,
        usersCount: uniqueUsers.length,
      },
      byUser: byUserWithInfo,
      byStatus: byStatus.reduce((acc, item) => {
        acc[item.status] = {
          count: item._count,
          amount: item._sum.commissionAmount || 0,
        };
        return acc;
      }, {} as any),
    };
  }
}
