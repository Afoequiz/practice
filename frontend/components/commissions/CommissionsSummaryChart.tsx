'use client';

import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface CommissionByPeriod {
  date: string;
  commissions: number;
  laborAmount: number;
  count: number;
}

interface Props {
  data: CommissionByPeriod[];
}

export function CommissionsSummaryChart({ data }: Props) {
  // Transform data for chart
  const chartData = data.map((item) => ({
    date: format(new Date(item.date), 'dd MMM', { locale: es }),
    Comisiones: Number(item.commissions),
    'Mano de Obra': Number(item.laborAmount),
    Órdenes: item.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="date"
          className="text-xs"
          stroke="hsl(var(--muted-foreground))"
        />
        <YAxis
          className="text-xs"
          stroke="hsl(var(--muted-foreground))"
          tickFormatter={(value) =>
            `$${value.toLocaleString('es-MX', { maximumFractionDigits: 0 })}`
          }
        />
        <Tooltip
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              return (
                <div className="rounded-lg border bg-background p-3 shadow-sm">
                  <div className="grid gap-2">
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Fecha
                      </span>
                      <span className="font-bold text-muted-foreground">
                        {payload[0].payload.date}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Comisiones
                      </span>
                      <span className="font-bold">
                        ${Number(payload[0].value).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Mano de Obra
                      </span>
                      <span className="font-bold text-blue-600">
                        ${Number(payload[1].value).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Órdenes
                      </span>
                      <span className="font-bold text-green-600">
                        {payload[0].payload.Órdenes}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }
            return null;
          }}
        />
        <Legend />
        <Bar
          dataKey="Comisiones"
          fill="hsl(var(--primary))"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="Mano de Obra"
          fill="hsl(var(--primary) / 0.3)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
