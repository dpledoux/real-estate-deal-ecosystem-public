import { http, HttpResponse } from 'msw';
import { DealSchema } from '@/schemas/Deal';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { harborPointLogistics } from '@/mocks/fixtures/harbor-point-logistics';
import { aspenGroveRetail } from '@/mocks/fixtures/aspen-grove-retail';
import { meridianTowerOffice } from '@/mocks/fixtures/meridian-tower-office';
import { cedarCrossingStorage } from '@/mocks/fixtures/cedar-crossing-storage';
import { lakeshoreTurnaround } from '@/mocks/fixtures/lakeshore-turnaround';

// Validate every fixture at module init — catches schema drift immediately
const validatedDeal          = DealSchema.parse(bridgewaterFlats);
const validatedHarbor        = DealSchema.parse(harborPointLogistics);
const validatedAspen         = DealSchema.parse(aspenGroveRetail);
const validatedMeridian      = DealSchema.parse(meridianTowerOffice);
const validatedCedar         = DealSchema.parse(cedarCrossingStorage);
const validatedLakeshore     = DealSchema.parse(lakeshoreTurnaround);

/** All validated Deal fixtures — used by GET /api/deals and exported for tests. */
export const ALL_DEALS = [
  validatedDeal,
  validatedHarbor,
  validatedAspen,
  validatedMeridian,
  validatedCedar,
  validatedLakeshore,
];

export const dealHandlers = [
  // GET /api/deals — returns portfolio of all deals (projection happens client-side)
  http.get('/api/deals', () => {
    return HttpResponse.json(ALL_DEALS);
  }),

  // GET /api/deals/:dealId — returns the full canonical deal object
  // Projection (role-gating) happens on the client via projectDeal()
  http.get('/api/deals/:dealId', ({ params }) => {
    const { dealId } = params;
    if (dealId !== 'bridgewater-flats') {
      return HttpResponse.json({ error: 'Deal not found' }, { status: 404 });
    }
    return HttpResponse.json(validatedDeal);
  }),

  // GET /api/deals/:dealId/documents — stage-scoped document list
  http.get('/api/deals/:dealId/documents', ({ params, request }) => {
    const { dealId } = params;
    if (dealId !== 'bridgewater-flats') {
      return HttpResponse.json({ error: 'Deal not found' }, { status: 404 });
    }
    const url = new URL(request.url);
    const stage = url.searchParams.get('stage');
    const docs = stage
      ? validatedDeal.documents.filter((d) => d.stage === stage)
      : validatedDeal.documents;
    return HttpResponse.json(docs);
  }),

  // GET /api/deals/:dealId/tasks — optionally filtered by stage
  http.get('/api/deals/:dealId/tasks', ({ params, request }) => {
    const { dealId } = params;
    if (dealId !== 'bridgewater-flats') {
      return HttpResponse.json({ error: 'Deal not found' }, { status: 404 });
    }
    const url = new URL(request.url);
    const stage = url.searchParams.get('stage');
    const tasks = stage
      ? validatedDeal.tasks.filter((t) => t.stage === stage)
      : validatedDeal.tasks;
    return HttpResponse.json(tasks);
  }),

  // GET /api/deals/:dealId/sourcing — sourcing-stage data (IOIs + OM)
  http.get('/api/deals/:dealId/sourcing', ({ params }) => {
    const { dealId } = params;
    if (dealId !== 'bridgewater-flats') {
      return HttpResponse.json({ error: 'Deal not found' }, { status: 404 });
    }
    return HttpResponse.json({
      iois: validatedDeal.iois,
      offeringMemorandum: validatedDeal.offeringMemorandum ?? null,
      property: validatedDeal.property,
    });
  }),

  // GET /api/deals/:dealId/loi — LOI-stage data
  http.get('/api/deals/:dealId/loi', ({ params }) => {
    const { dealId } = params;
    if (dealId !== 'bridgewater-flats') {
      return HttpResponse.json({ error: 'Deal not found' }, { status: 404 });
    }
    if (!validatedDeal.loi) {
      return HttpResponse.json({ loi: null, iois: [] });
    }
    return HttpResponse.json({
      loi: validatedDeal.loi,
      iois: validatedDeal.iois,
    });
  }),

  // GET /api/deals/:dealId/asset-management — AM-stage operating data
  http.get('/api/deals/:dealId/asset-management', ({ params }) => {
    const { dealId } = params;
    if (dealId !== 'bridgewater-flats') {
      return HttpResponse.json({ error: 'Deal not found' }, { status: 404 });
    }
    if (!validatedDeal.assetManagement) {
      return HttpResponse.json({ error: 'Asset management data not available' }, { status: 404 });
    }
    return HttpResponse.json({
      noiRecords: validatedDeal.assetManagement.noiRecords,
      covenantReports: validatedDeal.assetManagement.covenantReports,
    });
  }),

  // GET /api/deals/:dealId/exit — exit strategy + distributions
  http.get('/api/deals/:dealId/exit', ({ params }) => {
    const { dealId } = params;
    if (dealId !== 'bridgewater-flats') {
      return HttpResponse.json({ error: 'Deal not found' }, { status: 404 });
    }
    if (!validatedDeal.assetManagement) {
      return HttpResponse.json({ error: 'Exit data not available' }, { status: 404 });
    }
    return HttpResponse.json({
      exitStrategy: validatedDeal.assetManagement.exitStrategy,
      distributions: validatedDeal.assetManagement.distributions,
    });
  }),
];
