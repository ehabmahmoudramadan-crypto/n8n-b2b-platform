import { prisma } from '../index';
import { N8N_WEBHOOK_EVENTS } from '../config/constants';

interface TriggerWorkflowParams {
  vendorId: string;
  event: string;
  payload: Record<string, unknown>;
}

export async function triggerVendorWorkflow({ vendorId, event, payload }: TriggerWorkflowParams) {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { webhookSecret: true, n8nWorkflowId: true, apiKey: true },
  });

  if (!vendor?.n8nWorkflowId) return null;

  try {
    const webhookUrl = `${process.env.N8N_WEBHOOK_URL}/webhook/${vendor.n8nWorkflowId}`;

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vendor-secret': vendor.webhookSecret || '',
        'x-event': event,
        'x-vendor-api-key': vendor.apiKey || '',
      },
      body: JSON.stringify({ event, payload, timestamp: new Date().toISOString() }),
    });

    const data = await response.json();

    await prisma.workflowLog.create({
      data: {
        vendorId,
        n8nExecutionId: data.executionId || null,
        workflowName: event,
        triggerType: 'webhook',
        status: response.ok ? 'success' : 'failed',
        inputData: payload as any,
        outputData: data as any,
        executionTimeMs: null,
      },
    });

    return data;
  } catch (error: any) {
    await prisma.workflowLog.create({
      data: {
        vendorId,
        workflowName: event,
        triggerType: 'webhook',
        status: 'failed',
        inputData: payload as any,
        errorMessage: error.message,
      },
    });

    return null;
  }
}

export const n8nEvents = {
  onOrderCreated: (vendorId: string, order: any) =>
    triggerVendorWorkflow({
      vendorId,
      event: N8N_WEBHOOK_EVENTS.ORDER_CREATED,
      payload: { order },
    }),

  onOrderConfirmed: (vendorId: string, order: any) =>
    triggerVendorWorkflow({
      vendorId,
      event: N8N_WEBHOOK_EVENTS.ORDER_CONFIRMED,
      payload: { order },
    }),

  onPaymentReceived: (vendorId: string, order: any) =>
    triggerVendorWorkflow({
      vendorId,
      event: N8N_WEBHOOK_EVENTS.PAYMENT_RECEIVED,
      payload: { order },
    }),

  onVendorOnboarded: (vendorId: string, vendor: any) =>
    triggerVendorWorkflow({
      vendorId,
      event: N8N_WEBHOOK_EVENTS.VENDOR_ONBOARDED,
      payload: { vendor },
    }),
};
