'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Car,
  User,
  Calendar,
  Wrench,
  Package,
  DollarSign,
  CheckCircle2,
  Clock,
  MapPin,
} from 'lucide-react';

const statusConfig = {
  RECEIVED: { label: 'Recibido', color: 'bg-gray-500' },
  IN_DIAGNOSIS: { label: 'En Diagnóstico', color: 'bg-blue-500' },
  AWAITING_AUTHORIZATION: { label: 'Esperando Autorización', color: 'bg-yellow-500' },
  AUTHORIZED: { label: 'Autorizado', color: 'bg-green-500' },
  IN_PROGRESS: { label: 'En Reparación', color: 'bg-indigo-500' },
  AWAITING_PARTS: { label: 'Esperando Refacciones', color: 'bg-orange-500' },
  COMPLETED: { label: 'Completado', color: 'bg-green-600' },
  DELIVERED: { label: 'Entregado', color: 'bg-green-700' },
  CANCELLED: { label: 'Cancelado', color: 'bg-red-500' },
};

export default function WorkOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);

  const { data: workOrder, isLoading } = useQuery({
    queryKey: ['work-order', params.id],
    queryFn: async () => {
      const response = await api.get(`/work-orders/${params.id}`);
      return response.data;
    },
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/work-orders/${params.id}/complete`, {});
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['work-order', params.id] });
      toast.success('Orden completada exitosamente', {
        description: `Se generaron ${data.commissionsGenerated} comisiones automáticamente`,
      });
      setShowCompleteDialog(false);
    },
    onError: (error: any) => {
      toast.error('Error al completar la orden', {
        description: error.response?.data?.message || error.message,
      });
    },
  });

  if (isLoading) {
    return <div>Cargando...</div>;
  }

  if (!workOrder) {
    return <div>Orden no encontrada</div>;
  }

  const canComplete = ['IN_PROGRESS', 'AWAITING_PARTS'].includes(
    workOrder.status,
  );

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-3">
            <h2 className="text-3xl font-bold tracking-tight">
              {workOrder.orderNumber}
            </h2>
            <Badge className={statusConfig[workOrder.status].color}>
              {statusConfig[workOrder.status].label}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Creada el {format(new Date(workOrder.createdAt), "d 'de' MMMM, yyyy", { locale: es })}
          </p>
        </div>

        <div className="flex space-x-2">
          {canComplete && (
            <Button onClick={() => setShowCompleteDialog(true)}>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Completar Orden
            </Button>
          )}
          <Button variant="outline">Imprimir</Button>
        </div>
      </div>

      {/* Main Info Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cliente</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {workOrder.customer.firstName} {workOrder.customer.lastName}
            </div>
            <p className="text-xs text-muted-foreground">
              {workOrder.customer.phone}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vehículo</CardTitle>
            <Car className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {workOrder.vehicle.make} {workOrder.vehicle.model}
            </div>
            <p className="text-xs text-muted-foreground">
              {workOrder.vehicle.year} • {workOrder.vehicle.licensePlate}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kilometraje</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {workOrder.mileageIn?.toLocaleString('es-MX')} km
            </div>
            <p className="text-xs text-muted-foreground">A la entrada</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Entrega Estimada
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {workOrder.estimatedDeliveryAt
                ? format(new Date(workOrder.estimatedDeliveryAt), 'dd MMM', {
                    locale: es,
                  })
                : 'No definida'}
            </div>
            <p className="text-xs text-muted-foreground">
              {workOrder.estimatedDeliveryAt
                ? format(new Date(workOrder.estimatedDeliveryAt), 'HH:mm', {
                    locale: es,
                  })
                : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="services" className="space-y-4">
        <TabsList>
          <TabsTrigger value="services">Servicios</TabsTrigger>
          <TabsTrigger value="parts">Refacciones</TabsTrigger>
          <TabsTrigger value="summary">Resumen</TabsTrigger>
          <TabsTrigger value="notes">Notas</TabsTrigger>
        </TabsList>

        <TabsContent value="services" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Mano de Obra</CardTitle>
              <CardDescription>
                Servicios realizados en esta orden de trabajo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Servicio</TableHead>
                    <TableHead>Mecánico</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead className="text-right">Precio Unit.</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {workOrder.laborLines.map((line: any) => (
                    <TableRow key={line.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {line.service.name}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {line.service.code}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {line.assignedTo ? (
                          <div className="flex items-center space-x-2">
                            <Wrench className="h-4 w-4 text-muted-foreground" />
                            <span>
                              {line.assignedTo.firstName}{' '}
                              {line.assignedTo.lastName}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">
                            Sin asignar
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {Number(line.quantity).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        ${Number(line.unitPrice).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${Number(line.subtotal).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="mt-4 flex justify-end">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal Mano de Obra:</span>
                    <span className="font-medium">
                      ${Number(workOrder.laborSubtotal).toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="parts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Refacciones y Productos</CardTitle>
              <CardDescription>
                Productos utilizados en esta orden
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead className="text-right">Precio Unit.</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {workOrder.partLines.map((line: any) => (
                    <TableRow key={line.id}>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Package className="h-4 w-4 text-muted-foreground" />
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {line.product.name}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              {line.product.code}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {Number(line.quantity).toFixed(2)}{' '}
                        {line.product.unit}
                      </TableCell>
                      <TableCell className="text-right">
                        ${Number(line.unitPrice).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${Number(line.subtotal).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="mt-4 flex justify-end">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal Refacciones:</span>
                    <span className="font-medium">
                      ${Number(workOrder.partsSubtotal).toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="summary" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Resumen Financiero</CardTitle>
              <CardDescription>
                Desglose completo de la orden
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-2">
                  <div className="flex items-center space-x-2">
                    <Wrench className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium">Mano de Obra</span>
                  </div>
                  <span className="font-medium">
                    ${Number(workOrder.laborSubtotal).toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="flex justify-between items-center py-2">
                  <div className="flex items-center space-x-2">
                    <Package className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium">Refacciones</span>
                  </div>
                  <span className="font-medium">
                    ${Number(workOrder.partsSubtotal).toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <Separator />

                <div className="flex justify-between items-center py-2">
                  <span className="text-sm">Subtotal</span>
                  <span>
                    ${Number(workOrder.subtotal).toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="flex justify-between items-center py-2">
                  <span className="text-sm">IVA (16%)</span>
                  <span>
                    ${Number(workOrder.tax).toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>

                {Number(workOrder.discount) > 0 && (
                  <div className="flex justify-between items-center py-2 text-red-600">
                    <span className="text-sm">Descuento</span>
                    <span>
                      -${Number(workOrder.discount).toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                )}

                <Separator />

                <div className="flex justify-between items-center py-2">
                  <span className="text-lg font-bold">TOTAL</span>
                  <span className="text-2xl font-bold">
                    ${Number(workOrder.total).toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>

                {Number(workOrder.amountPaid) > 0 && (
                  <>
                    <div className="flex justify-between items-center py-2 text-green-600">
                      <span className="text-sm">Pagado</span>
                      <span>
                        ${Number(workOrder.amountPaid).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-2">
                      <span className="text-sm font-medium">Saldo</span>
                      <span className="font-bold">
                        ${Number(workOrder.balance).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Descripción del Problema</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {workOrder.description || 'Sin descripción'}
              </p>
            </CardContent>
          </Card>

          {workOrder.diagnosisNotes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas de Diagnóstico</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {workOrder.diagnosisNotes}
                </p>
              </CardContent>
            </Card>
          )}

          {workOrder.internalNotes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas Internas</CardTitle>
                <CardDescription>Solo visible para el equipo</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {workOrder.internalNotes}
                </p>
              </CardContent>
            </Card>
          )}

          {workOrder.customerNotes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas para el Cliente</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {workOrder.customerNotes}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Complete Dialog */}
      <AlertDialog
        open={showCompleteDialog}
        onOpenChange={setShowCompleteDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Completar esta orden?</AlertDialogTitle>
            <AlertDialogDescription>
              Al completar la orden se generarán automáticamente las comisiones
              para los mecánicos y asesores basadas en la mano de obra
              realizada.
              <br />
              <br />
              Mano de obra total: <strong>${Number(workOrder.laborSubtotal).toLocaleString('es-MX')}</strong>
              <br />
              {workOrder.laborLines.length} servicio(s) con mecánicos asignados
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => completeMutation.mutate()}
              disabled={completeMutation.isPending}
            >
              {completeMutation.isPending ? 'Completando...' : 'Sí, Completar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
