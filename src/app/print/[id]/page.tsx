'use client';

import React, { useMemo } from 'react';
import { useParams } from 'next/navigation';
import dashboardJson from '@/data/dashboard_data.json';
import { DashboardData } from '@/types/dashboard';
import {
  buildUnifiedColaboradoresList,
  RelatorioIndividualSheet
} from '@/components/RelatoriosIndividuaisView';

export default function PrintColaboradorPage() {
  const params = useParams();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id || '';
  const decodedId = decodeURIComponent(rawId);

  const data = dashboardJson as unknown as DashboardData;
  const allColaboradores = useMemo(() => buildUnifiedColaboradoresList(data), [data]);

  const colab = useMemo(() => {
    // Match by exact id, or by numeric index
    const byId = allColaboradores.find((c) => c.id === decodedId);
    if (byId) return byId;
    const numIdx = Number(decodedId);
    if (!Number.isNaN(numIdx) && numIdx >= 0 && numIdx < allColaboradores.length) {
      return allColaboradores[numIdx];
    }
    return null;
  }, [allColaboradores, decodedId]);

  if (!colab) {
    return (
      <div className="p-8 text-center text-sm text-slate-600">
        Colaborador não encontrado ({decodedId}).
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen w-full max-w-none mx-auto p-0 m-0">
      <RelatorioIndividualSheet colab={colab} isBatchItem={false} />
    </div>
  );
}
