export const SAAS_BILLING_API_BASE =
  'https://alansm-booking-api-production.alanpkmorais.workers.dev';

export interface SaasPendingPixPayment {
  paymentId: string;
  status: string;
  planId: string;
  amountMinor: number;
  amountFormatted: string;
  dueDate: string;
  dueDateBr: string;
  invoiceUrl: string;
  pixPayload: string;
  encodedImage: string;
  expirationDate: string;
}

export interface SaasBillingCycle {
  cycleMonth: string;
  cycleLabel: string;
  todayIso?: string;
  dueDate: string;
  dueDateBr: string;
  graceEndsDate: string;
  graceEndsDateBr: string;
  lockDate: string;
  lockDateBr: string;
  phase: 'upcoming' | 'due_soon' | 'due_today' | 'grace_period' | 'locked' | 'paid';
  showNotice: boolean;
  locked: boolean;
  paid: boolean;
  daysUntilDue: number;
  graceDaysRemaining: number;
  headline: string;
  message: string;
}

export interface SaasBillingStatusResponse {
  ok: boolean;
  alreadyPaid?: boolean;
  tenantId: string;
  tenantName: string;
  planId: string;
  planName: string;
  amountMinor: number;
  amountFormatted: string;
  billingDay: number;
  noticeStartDay: number;
  graceDays: number;
  cycle: SaasBillingCycle;
  asaas: {
    enabled: boolean;
    environment: string;
    subscriptionId: string;
    hasCpfCnpj: boolean;
    cpfCnpjMasked: string;
    payerName: string;
    pendingPayment: SaasPendingPixPayment | null;
  };
}

export const DEFAULT_LOCKED_BILLING_STATUS: SaasBillingStatusResponse = {
  ok: true,
  tenantId: 'salao-michelly',
  tenantName: 'Salão Michelly · Litoral em Movimento',
  planId: 'salao-michelly-mensal',
  planName: 'Booking System + Landing Page (Salão Michelly + Litoral em Movimento)',
  amountMinor: 20000,
  amountFormatted: 'R$ 200,00',
  billingDay: 28,
  noticeStartDay: 25,
  graceDays: 2,
  cycle: {
    cycleMonth: '2026-11',
    cycleLabel: '11/2026',
    dueDate: '2026-11-28',
    dueDateBr: '28/11/2026',
    graceEndsDate: '2026-11-30',
    graceEndsDateBr: '30/11/2026',
    lockDate: '2026-12-01',
    lockDateBr: '01/12/2026',
    phase: 'locked',
    showNotice: true,
    locked: true,
    paid: false,
    daysUntilDue: 0,
    graceDaysRemaining: 0,
    headline: 'Painel bloqueado · Mensalidade de 28/11/2026 em aberto',
    message:
      'O acesso aos painéis administrativos e aos sites (Litoral em Movimento e Salão Michelly) está bloqueado por pendência na mensalidade única de R$ 200,00 (vencimento 28/11/2026). Efetue o pagamento via Pix automático (Asaas) abaixo para liberar ambos os sites e painéis imediatamente em segundos. Nenhum dado foi perdido.',
  },
  asaas: {
    enabled: true,
    environment: 'production',
    subscriptionId: '',
    hasCpfCnpj: false,
    cpfCnpjMasked: '',
    payerName: 'Salão Michelly',
    pendingPayment: null,
  },
};

export async function fetchSharedPublicLockStatus(): Promise<{ locked: boolean; reachable: boolean }> {
  const endpoints = [
    `${SAAS_BILLING_API_BASE}/api/salao-michelly/public-status`,
    `${SAAS_BILLING_API_BASE}/api/salao-michelly/billing-status`,
  ];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.status === 404) continue;
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload || payload.ok !== true) {
        return { locked: true, reachable: false };
      }
      if (typeof payload.locked === 'boolean') {
        return { locked: payload.locked, reachable: true };
      }
      if (payload.cycle && typeof payload.cycle.locked === 'boolean') {
        return { locked: payload.cycle.locked, reachable: true };
      }
      return { locked: true, reachable: true };
    } catch {
      return { locked: true, reachable: false };
    }
  }

  return { locked: true, reachable: false };
}

export async function fetchSharedBillingStatus(): Promise<SaasBillingStatusResponse | null> {
  try {
    const res = await fetch(`${SAAS_BILLING_API_BASE}/api/salao-michelly/billing-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const payload = await res.json().catch(() => null);
    if (res.ok && payload && payload.ok === true && payload.cycle) {
      return payload as SaasBillingStatusResponse;
    }
    return null;
  } catch {
    return null;
  }
}

export async function createSharedAsaasPixCharge(input: {
  payerName?: string;
  cpfCnpj?: string;
  mobilePhone?: string;
}): Promise<{ ok: true; data: SaasBillingStatusResponse } | { ok: false; errorMessage: string }> {
  try {
    const res = await fetch(`${SAAS_BILLING_API_BASE}/api/salao-michelly/billing-charge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payerName: input.payerName?.trim() || undefined,
        cpfCnpj: input.cpfCnpj?.trim() || undefined,
        mobilePhone: input.mobilePhone?.trim() || undefined,
      }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload || payload.ok !== true || !payload.cycle) {
      return {
        ok: false,
        errorMessage:
          payload?.error?.message ||
          'Não foi possível gerar o Pix no Asaas. Verifique os dados informados e tente novamente.',
      };
    }
    return { ok: true, data: payload as SaasBillingStatusResponse };
  } catch {
    return {
      ok: false,
      errorMessage: 'Falha de conexão com o serviço Asaas. Tente novamente em instantes.',
    };
  }
}
