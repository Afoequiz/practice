import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WorkOrderStatus, Prisma } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { CommissionsService } from '../commissions/commissions.service';

interface CreateWorkOrderDto {
  customerId: string;
  vehicleId: string;
  branchId?: string;
  mileageIn?: number;
  estimatedDeliveryAt?: Date;
  description?: string;
  laborLines?: Array<{
    serviceId: string;
    assignedToId?: string;
    quantity: number;
    unitPrice: number;
    description?: string;
  }>;
  partLines?: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    description?: string;
  }>;
}

@Injectable()
export class WorkOrdersService {
  constructor(
    private prisma: PrismaService,
    private commissionsService: CommissionsService,
  ) {}

  /**
   * Crea una nueva orden de trabajo
   */
  async create(
    tenantId: string,
    createdById: string,
    dto: CreateWorkOrderDto,
  ) {
    // Generar número de orden (auto-incrementado por tenant)
    const orderNumber = await this.generateOrderNumber(tenantId);

    // Crear orden en una transacción
    return await this.prisma.$transaction(async (tx) => {
      const workOrder = await tx.workOrder.create({
        data: {
          tenantId,
          orderNumber,
          customerId: dto.customerId,
          vehicleId: dto.vehicleId,
          branchId: dto.branchId,
          mileageIn: dto.mileageIn,
          estimatedDeliveryAt: dto.estimatedDeliveryAt,
          description: dto.description,
          createdById,
          status: WorkOrderStatus.RECEIVED,
        },
      });

      // Agregar líneas de mano de obra
      if (dto.laborLines && dto.laborLines.length > 0) {
        for (const line of dto.laborLines) {
          await tx.workOrderLaborLine.create({
            data: {
              workOrderId: workOrder.id,
              serviceId: line.serviceId,
              assignedToId: line.assignedToId,
              quantity: new Decimal(line.quantity),
              unitPrice: new Decimal(line.unitPrice),
              subtotal: new Decimal(line.quantity).mul(line.unitPrice),
              description: line.description,
            },
          });
        }
      }

      // Agregar líneas de refacciones
      if (dto.partLines && dto.partLines.length > 0) {
        for (const line of dto.partLines) {
          const product = await tx.product.findUnique({
            where: { id: line.productId },
          });

          if (!product) {
            throw new BadRequestException(
              `Product ${line.productId} not found`,
            );
          }

          await tx.workOrderPartLine.create({
            data: {
              workOrderId: workOrder.id,
              productId: line.productId,
              quantity: new Decimal(line.quantity),
              unitPrice: new Decimal(line.unitPrice),
              cost: product.cost,
              subtotal: new Decimal(line.quantity).mul(line.unitPrice),
              description: line.description,
            },
          });

          // Descontar del inventario
          await tx.product.update({
            where: { id: line.productId },
            data: {
              stock: {
                decrement: Math.floor(line.quantity),
              },
            },
          });
        }
      }

      // Recalcular totales
      await this.recalculateTotals(workOrder.id, tx);

      return await tx.workOrder.findUnique({
        where: { id: workOrder.id },
        include: {
          customer: true,
          vehicle: true,
          laborLines: {
            include: {
              service: true,
              assignedTo: true,
            },
          },
          partLines: {
            include: {
              product: true,
            },
          },
        },
      });
    });
  }

  /**
   * Genera el siguiente número de orden para el tenant
   */
  private async generateOrderNumber(tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `OT-${year}`;

    // Obtener la última orden del año actual
    const lastOrder = await this.prisma.workOrder.findFirst({
      where: {
        tenantId,
        orderNumber: {
          startsWith: prefix,
        },
      },
      orderBy: {
        orderNumber: 'desc',
      },
    });

    let sequence = 1;
    if (lastOrder) {
      const lastSequence = parseInt(lastOrder.orderNumber.split('-')[2]);
      sequence = lastSequence + 1;
    }

    return `${prefix}-${sequence.toString().padStart(4, '0')}`;
  }

  /**
   * Recalcula los totales de una orden de trabajo
   * IMPORTANTE: Labor y Parts se suman por separado para el sistema de comisiones
   */
  private async recalculateTotals(
    workOrderId: string,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx || this.prisma;

    const workOrder = await prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: {
        laborLines: true,
        partLines: true,
        tenant: true,
      },
    });

    if (!workOrder) {
      throw new NotFoundException('Work order not found');
    }

    // Sumar mano de obra
    const laborSubtotal = workOrder.laborLines.reduce(
      (sum, line) => sum.add(line.subtotal),
      new Decimal(0),
    );

    // Sumar refacciones
    const partsSubtotal = workOrder.partLines.reduce(
      (sum, line) => sum.add(line.subtotal),
      new Decimal(0),
    );

    // Subtotal general
    const subtotal = laborSubtotal.add(partsSubtotal);

    // Calcular impuesto (sobre el subtotal)
    const tax = subtotal.mul(workOrder.tenant.taxRate).div(100);

    // Total
    const total = subtotal.add(tax).sub(workOrder.discount);

    // Balance
    const balance = total.sub(workOrder.amountPaid);

    // Actualizar
    await prisma.workOrder.update({
      where: { id: workOrderId },
      data: {
        laborSubtotal,
        partsSubtotal,
        subtotal,
        tax,
        total,
        balance,
      },
    });
  }

  /**
   * Agregar línea de mano de obra a una OT existente
   */
  async addLaborLine(
    workOrderId: string,
    data: {
      serviceId: string;
      assignedToId?: string;
      quantity: number;
      unitPrice: number;
      description?: string;
    },
  ) {
    return await this.prisma.$transaction(async (tx) => {
      const line = await tx.workOrderLaborLine.create({
        data: {
          workOrderId,
          serviceId: data.serviceId,
          assignedToId: data.assignedToId,
          quantity: new Decimal(data.quantity),
          unitPrice: new Decimal(data.unitPrice),
          subtotal: new Decimal(data.quantity).mul(data.unitPrice),
          description: data.description,
        },
        include: {
          service: true,
          assignedTo: true,
        },
      });

      await this.recalculateTotals(workOrderId, tx);

      return line;
    });
  }

  /**
   * Agregar línea de refacción a una OT existente
   */
  async addPartLine(
    workOrderId: string,
    data: {
      productId: string;
      quantity: number;
      unitPrice: number;
      description?: string;
    },
  ) {
    return await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: data.productId },
      });

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      // Verificar stock
      if (product.stock < data.quantity) {
        throw new BadRequestException(
          `Insufficient stock. Available: ${product.stock}`,
        );
      }

      const line = await tx.workOrderPartLine.create({
        data: {
          workOrderId,
          productId: data.productId,
          quantity: new Decimal(data.quantity),
          unitPrice: new Decimal(data.unitPrice),
          cost: product.cost,
          subtotal: new Decimal(data.quantity).mul(data.unitPrice),
          description: data.description,
        },
        include: {
          product: true,
        },
      });

      // Descontar inventario
      await tx.product.update({
        where: { id: data.productId },
        data: {
          stock: {
            decrement: Math.floor(data.quantity),
          },
        },
      });

      await this.recalculateTotals(workOrderId, tx);

      return line;
    });
  }

  /**
   * Actualiza el estado de una orden de trabajo
   */
  async updateStatus(
    workOrderId: string,
    status: WorkOrderStatus,
    data?: {
      diagnosisNotes?: string;
      internalNotes?: string;
      customerNotes?: string;
      estimatedDeliveryAt?: Date;
    },
  ) {
    return await this.prisma.workOrder.update({
      where: { id: workOrderId },
      data: {
        status,
        ...data,
      },
    });
  }

  /**
   * Completa una orden de trabajo
   * - Cambia el estado a COMPLETED
   * - Registra fecha de completado
   * - GENERA AUTOMÁTICAMENTE LAS COMISIONES
   */
  async complete(
    workOrderId: string,
    data?: {
      mileageOut?: number;
      customerNotes?: string;
    },
  ) {
    return await this.prisma.$transaction(async (tx) => {
      // Actualizar orden
      const workOrder = await tx.workOrder.update({
        where: { id: workOrderId },
        data: {
          status: WorkOrderStatus.COMPLETED,
          completedAt: new Date(),
          mileageOut: data?.mileageOut,
          customerNotes: data?.customerNotes,
        },
        include: {
          laborLines: {
            include: {
              assignedTo: true,
              service: true,
            },
          },
        },
      });

      // CALCULAR Y GENERAR COMISIONES
      // Esto es crítico: las comisiones se generan automáticamente al completar
      try {
        const commissions =
          await this.commissionsService.calculateCommissionsForWorkOrder(
            workOrderId,
          );

        return {
          workOrder,
          commissionsGenerated: commissions.length,
        };
      } catch (error) {
        // Si falla el cálculo de comisiones, registrar error pero no fallar la transacción
        console.error('Error calculating commissions:', error);
        return {
          workOrder,
          commissionsGenerated: 0,
          commissionsError: error.message,
        };
      }
    });
  }

  /**
   * Marca una orden como entregada al cliente
   */
  async deliver(workOrderId: string) {
    return await this.prisma.workOrder.update({
      where: { id: workOrderId },
      data: {
        status: WorkOrderStatus.DELIVERED,
        deliveredAt: new Date(),
      },
    });
  }

  /**
   * Cancela una orden de trabajo
   * También cancela las comisiones pendientes
   */
  async cancel(workOrderId: string, reason: string) {
    return await this.prisma.$transaction(async (tx) => {
      const workOrder = await tx.workOrder.update({
        where: { id: workOrderId },
        data: {
          status: WorkOrderStatus.CANCELLED,
          internalNotes: reason,
        },
      });

      // Cancelar comisiones pendientes
      await this.commissionsService.cancelCommissions(
        workOrderId,
        `Order cancelled: ${reason}`,
      );

      return workOrder;
    });
  }

  /**
   * Obtiene una orden de trabajo por ID con todos sus detalles
   */
  async findOne(workOrderId: string) {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: {
        customer: true,
        vehicle: true,
        branch: true,
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        laborLines: {
          include: {
            service: true,
            assignedTo: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        partLines: {
          include: {
            product: true,
          },
        },
        payments: true,
      },
    });

    if (!workOrder) {
      throw new NotFoundException('Work order not found');
    }

    return workOrder;
  }

  /**
   * Lista órdenes de trabajo con filtros
   */
  async findAll(
    tenantId: string,
    filters?: {
      status?: WorkOrderStatus;
      customerId?: string;
      vehicleId?: string;
      branchId?: string;
      from?: Date;
      to?: Date;
      page?: number;
      limit?: number;
    },
  ) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.WorkOrderWhereInput = {
      tenantId,
    };

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }

    if (filters?.vehicleId) {
      where.vehicleId = filters.vehicleId;
    }

    if (filters?.branchId) {
      where.branchId = filters.branchId;
    }

    if (filters?.from || filters?.to) {
      where.createdAt = {};
      if (filters.from) {
        where.createdAt.gte = filters.from;
      }
      if (filters.to) {
        where.createdAt.lte = filters.to;
      }
    }

    const [data, total] = await Promise.all([
      this.prisma.workOrder.findMany({
        where,
        include: {
          customer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
          vehicle: {
            select: {
              id: true,
              make: true,
              model: true,
              year: true,
              licensePlate: true,
            },
          },
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.workOrder.count({ where }),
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
   * Registra un pago para una orden de trabajo
   */
  async addPayment(
    workOrderId: string,
    data: {
      amount: number;
      method: string;
      reference?: string;
      notes?: string;
    },
  ) {
    return await this.prisma.$transaction(async (tx) => {
      const workOrder = await tx.workOrder.findUnique({
        where: { id: workOrderId },
      });

      if (!workOrder) {
        throw new NotFoundException('Work order not found');
      }

      // Crear registro de pago
      const payment = await tx.payment.create({
        data: {
          tenantId: workOrder.tenantId,
          workOrderId,
          amount: new Decimal(data.amount),
          method: data.method as any,
          reference: data.reference,
          notes: data.notes,
          paidAt: new Date(),
        },
      });

      // Actualizar monto pagado y balance
      const newAmountPaid = workOrder.amountPaid.add(data.amount);
      const newBalance = workOrder.total.sub(newAmountPaid);

      await tx.workOrder.update({
        where: { id: workOrderId },
        data: {
          amountPaid: newAmountPaid,
          balance: newBalance,
        },
      });

      return payment;
    });
  }
}
