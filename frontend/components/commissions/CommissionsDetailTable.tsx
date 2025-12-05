'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Skeleton } from '@/components/ui/skeleton';

interface CommissionDetail {
  id: string;
  workOrder: {
    orderNumber: string;
    customer: {
      firstName: string;
      lastName: string;
    };
    vehicle: {
      make: string;
      model: string;
    };
    completedAt: string;
  };
  laborAmount: number;
  percentageApplied: number;
  commissionAmount: number;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'CANCELLED';
  generatedAt: string;
  approvedAt?: string;
  paidAt?: string;
}

interface Props {
  data: CommissionDetail[];
  isLoading?: boolean;
}

const statusConfig = {
  PENDING: {
    label: 'Pendiente',
    variant: 'secondary' as const,
  },
  APPROVED: {
    label: 'Aprobada',
    variant: 'default' as const,
  },
  PAID: {
    label: 'Pagada',
    variant: 'success' as const,
  },
  CANCELLED: {
    label: 'Cancelada',
    variant: 'destructive' as const,
  },
};

export function CommissionsDetailTable({ data, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-medium text-muted-foreground">
            No hay comisiones registradas
          </p>
          <p className="text-sm text-muted-foreground">
            Las comisiones se generan automáticamente al completar órdenes de trabajo
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Orden</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Vehículo</TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead className="text-right">Mano de Obra</TableHead>
            <TableHead className="text-right">%</TableHead>
            <TableHead className="text-right">Comisión</TableHead>
            <TableHead>Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((commission) => (
            <TableRow key={commission.id}>
              <TableCell className="font-medium">
                {commission.workOrder.orderNumber}
              </TableCell>
              <TableCell>
                {commission.workOrder.customer.firstName}{' '}
                {commission.workOrder.customer.lastName}
              </TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">
                    {commission.workOrder.vehicle.make}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {commission.workOrder.vehicle.model}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                {format(
                  new Date(commission.workOrder.completedAt),
                  'dd MMM yyyy',
                  { locale: es },
                )}
              </TableCell>
              <TableCell className="text-right font-medium">
                ${Number(commission.laborAmount).toLocaleString('es-MX', {
                  minimumFractionDigits: 2,
                })}
              </TableCell>
              <TableCell className="text-right">
                {Number(commission.percentageApplied).toFixed(2)}%
              </TableCell>
              <TableCell className="text-right font-bold">
                ${Number(commission.commissionAmount).toLocaleString('es-MX', {
                  minimumFractionDigits: 2,
                })}
              </TableCell>
              <TableCell>
                <Badge variant={statusConfig[commission.status].variant}>
                  {statusConfig[commission.status].label}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
