import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index';
import { apiKeyAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { n8nEvents } from '../services/n8n.service';

export const webhookRoutes = Router();

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);
}

function assertWebhookSecret(req: Request): void {
  const provided = req.headers['x-webhook-secret'];
  const expected = process.env.N8N_CALLBACK_SECRET;
  if (!expected || provided !== expected) {
    throw new AppError(401, 'Invalid or missing webhook secret', 'UNAUTHORIZED_WEBHOOK');
  }
}

// Incoming webhook from n8n workflows
webhookRoutes.post('/n8n/callback', asyncHandler(async (req, res) => {
  assertWebhookSecret(req);
  const { vendorId, event, data } = req.body;

  await prisma.workflowLog.create({
    data: {
      vendorId,
      workflowName: event,
      triggerType: 'webhook',
      status: 'success',
      inputData: req.body,
      outputData: { acknowledged: true },
    },
  });

  res.json({ status: 'success', message: 'Webhook received' });
}));

// Expose webhook URLs for each vendor
webhookRoutes.post('/vendor/:vendorId/:event', apiKeyAuth, asyncHandler(async (req, res) => {
  const { vendorId, event } = req.params;

  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId, apiKey: (req as any).apiKey },
  });

  if (!vendor) {
    return res.status(401).json({ status: 'error', message: 'Invalid vendor or API key' });
  }

  await prisma.workflowLog.create({
    data: {
      vendorId,
      workflowName: `external_${event}`,
      triggerType: 'webhook',
      status: 'success',
      inputData: req.body,
      outputData: { acknowledged: true },
    },
  });

  res.json({ status: 'success', message: 'Event received' });
}));

// n8n to trigger vendor-specific automation
webhookRoutes.post('/trigger-order-workflow', asyncHandler(async (req, res) => {
  assertWebhookSecret(req);
  const { orderId, vendorId, eventType } = req.body;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, customer: true, vendor: true },
  });

  if (!order) {
    return res.status(404).json({ status: 'error', message: 'Order not found' });
  }

  if (vendorId && order.vendorId !== vendorId) {
    return res.status(403).json({ status: 'error', message: 'Vendor mismatch for this order' });
  }

  await n8nEvents.onOrderCreated(order.vendorId, order);

  res.json({ status: 'success', message: 'Workflow triggered' });
}));
