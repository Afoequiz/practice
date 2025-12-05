'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { CalendarIcon, DollarSign, TrendingUp, FileText, Clock } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { CommissionsSummaryChart } from '@/components/commissions/CommissionsSummaryChart';
import { CommissionsDetailTable } from '@/components/commissions/CommissionsDetailTable';
import { useCommissions } from '@/lib/hooks/useCommissions';

export default function CommissionsPage() {
  const [dateRange, setDateRange] = useState({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });

  const { summary, details, isLoading } = useCommissions(
    dateRange.from,
    dateRange.to,
  );

  const handlePreviousMonth = () => {
    const newDate = subMonths(dateRange.from, 1);
    setDateRange({
      from: startOfMonth(newDate),
      to: endOfMonth(newDate),
    });
  };

  const handleCurrentMonth = () => {
    setDateRange({
      from: startOfMonth(new Date()),
      to: endOfMonth(new Date()),
    });
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Mis Comisiones</h2>
          <p className="text-muted-foreground">
            Seguimiento detallado de tus comisiones por mano de obra
          </p>
        </div>

        {/* Date Range Selector */}
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={handlePreviousMonth}>
            Mes Anterior
          </Button>
          <Button variant="outline" onClick={handleCurrentMonth}>
            Este Mes
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'w-[280px] justify-start text-left font-normal',
                  !dateRange && 'text-muted-foreground',
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                  dateRange.to ? (
                    <>
                      {format(dateRange.from, 'dd/MM/yyyy', { locale: es })} -{' '}
                      {format(dateRange.to, 'dd/MM/yyyy', { locale: es })}
                    </>
                  ) : (
                    format(dateRange.from, 'dd/MM/yyyy', { locale: es })
                  )
                ) : (
                  <span>Selecciona un rango</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={dateRange?.from}
                selected={dateRange}
                onSelect={(range: any) => {
                  if (range?.from && range?.to) {
                    setDateRange({ from: range.from, to: range.to });
                  }
                }}
                numberOfMonths={2}
                locale={es}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Comisiones
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${summary?.summary.totalCommissions.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Mano de obra: ${summary?.summary.totalLaborAmount.toLocaleString('es-MX')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Porcentaje Promedio
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary?.summary.averagePercentage.toFixed(2)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Promedio aplicado
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Órdenes Completadas
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary?.summary.workOrdersCount}
            </div>
            <p className="text-xs text-muted-foreground">
              Ticket promedio: ${summary?.summary.averageTicket.toLocaleString('es-MX')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pendiente de Pago
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(
                (summary?.byStatus?.PENDING?.amount || 0) +
                (summary?.byStatus?.APPROVED?.amount || 0)
              ).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              {(summary?.byStatus?.PENDING?.count || 0) +
                (summary?.byStatus?.APPROVED?.count || 0)}{' '}
              comisiones
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="details">Detalle</TabsTrigger>
          <TabsTrigger value="status">Por Estado</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Comisiones por Periodo</CardTitle>
              <CardDescription>
                Evolución de tus comisiones en el periodo seleccionado
              </CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <CommissionsSummaryChart data={summary?.byPeriod || []} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Detalle de Comisiones</CardTitle>
              <CardDescription>
                Listado completo de todas tus comisiones generadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CommissionsDetailTable
                data={details?.data || []}
                isLoading={isLoading}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="status" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Pendientes</CardTitle>
                <CardDescription>
                  Comisiones generadas, esperando aprobación
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${summary?.byStatus?.PENDING?.amount.toLocaleString('es-MX', {
                    minimumFractionDigits: 2,
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {summary?.byStatus?.PENDING?.count || 0} comisiones
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Aprobadas</CardTitle>
                <CardDescription>
                  Comisiones aprobadas, pendientes de pago
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  ${summary?.byStatus?.APPROVED?.amount.toLocaleString('es-MX', {
                    minimumFractionDigits: 2,
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {summary?.byStatus?.APPROVED?.count || 0} comisiones
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pagadas</CardTitle>
                <CardDescription>
                  Comisiones ya pagadas
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  ${summary?.byStatus?.PAID?.amount.toLocaleString('es-MX', {
                    minimumFractionDigits: 2,
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {summary?.byStatus?.PAID?.count || 0} comisiones
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
