'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarCheck,
  Check,
  Clock,
  DollarSign,
  MapPin,
  Package,
  Plane,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { AuthLayout } from '@/components/auth-layout';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { unwrapApiData } from '@/lib/api-response';
import { jobOffersApi } from '@/lib/api-job-offers';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';

type Trip = {
  id: string;
  travelerId: string;
  originCity: string;
  originCountry?: string;
  destCity: string;
  destCountry?: string;
  departureDate: string;
  arrivalDate?: string;
  capacityKg: number;
  remainingKg: number;
  pricePerKg: number;
  status: string;
};

type DeliveryRequest = {
  id: string;
  senderId: string;
  pickupCity: string;
  pickupCountry?: string;
  dropoffCity: string;
  dropoffCountry?: string;
  neededBy: string;
  itemTitle?: string;
  itemCategory: string;
  itemDescription?: string;
  weightKg: number;
  budget: number;
  currency?: string;
  status: string;
};

type Job = {
  id: string;
  travelerId: string;
  senderId: string;
  status: string;
  totalPrice: number;
  travelerPayout: number;
  createdAt: string;
  trip: {
    originCity: string;
    destCity: string;
  };
  request: {
    itemCategory: string;
    itemDescription?: string;
    weightKg: number;
  };
  traveler: {
    fullName: string;
  };
  sender: {
    fullName: string;
  };
};

type JobOffer = {
  id: string;
  status: string;
  proposedPrice: number;
  currency: string;
  message?: string;
  createdAt: string;
  initiator: {
    fullName: string;
    rating?: number;
  };
  trip: {
    id?: string;
    originCity: string;
    destCity: string;
    departureDate: string;
  };
  request: {
    id?: string;
    itemTitle?: string;
    neededBy: string;
  };
};

type OwnedWorkTab = 'trips' | 'requests' | 'jobs';

const ACTIVE_TRIP_STATUSES = new Set(['ACTIVE', 'FULL', 'DEPARTED']);
const ACTIVE_REQUEST_STATUSES = new Set(['OPEN', 'MATCHED', 'PAID', 'IN_TRANSIT', 'DELIVERED']);
const ACTIVE_JOB_STATUSES = new Set([
  'PENDING',
  'ACCEPTED',
  'PAYMENT_HELD',
  'PICKED_UP',
  'IN_TRANSIT',
  'DELIVERED',
  'DISPUTED',
]);
const COMPLETE_STATUSES = new Set(['COMPLETED', 'CANCELLED', 'REJECTED']);

function getStatusClass(status: string) {
  if (status === 'COMPLETED') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (['ACTIVE', 'OPEN', 'ACCEPTED'].includes(status)) return 'bg-primary-50 text-primary-700 ring-primary-200';
  if (['PENDING', 'MATCHED', 'PAYMENT_HELD', 'FULL'].includes(status)) {
    return 'bg-secondary-50 text-secondary-700 ring-secondary-200';
  }
  if (['CANCELLED', 'REJECTED', 'DISPUTED'].includes(status)) return 'bg-rose-50 text-rose-700 ring-rose-200';
  return 'bg-slate-100 text-slate-700 ring-slate-200';
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1', getStatusClass(status))}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

function LoadingBlock() {
  return (
    <div className="flex h-28 items-center justify-center rounded-lg border border-primary-100 bg-primary-50/40">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
    </div>
  );
}

function EmptyBlock({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-primary-200 bg-primary-50/40 p-5 text-center">
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [ownedWorkTab, setOwnedWorkTab] = useState<OwnedWorkTab>('trips');
  const [ownedWorkPage, setOwnedWorkPage] = useState(1);

  const myTripsQuery = useQuery<Trip[]>({
    queryKey: ['dashboard', 'my-trips'],
    queryFn: async () => unwrapApiData<Trip[]>((await api.get('/trips/my')).data),
    enabled: !!user,
  });

  const myRequestsQuery = useQuery<DeliveryRequest[]>({
    queryKey: ['dashboard', 'my-requests'],
    queryFn: async () => unwrapApiData<DeliveryRequest[]>((await api.get('/requests/my')).data),
    enabled: !!user,
  });

  const jobsQuery = useQuery<Job[]>({
    queryKey: ['dashboard', 'jobs'],
    queryFn: async () => unwrapApiData<Job[]>((await api.get('/jobs/me')).data),
    enabled: !!user,
  });

  const receivedOffersQuery = useQuery<JobOffer[]>({
    queryKey: ['dashboard', 'job-offers', 'received'],
    queryFn: async () => jobOffersApi.getReceived() as Promise<JobOffer[]>,
    enabled: !!user,
  });

  const openRequestsQuery = useQuery<DeliveryRequest[]>({
    queryKey: ['dashboard', 'opportunities', 'requests'],
    queryFn: async () => {
      const response = await api.get('/requests', {
        params: { status: 'OPEN', page: 1, limit: 6, sortBy: 'neededBy', sortOrder: 'asc' },
      });
      return unwrapApiData<DeliveryRequest[]>(response.data);
    },
    enabled: !!user,
  });

  const activeTripsQuery = useQuery<Trip[]>({
    queryKey: ['dashboard', 'opportunities', 'trips'],
    queryFn: async () => {
      const response = await api.get('/trips', {
        params: { status: 'ACTIVE', page: 1, limit: 6, sortBy: 'departureDate', sortOrder: 'asc' },
      });
      return unwrapApiData<Trip[]>(response.data);
    },
    enabled: !!user,
  });

  const acceptOffer = useMutation({
    mutationFn: (offerId: string) => jobOffersApi.accept(offerId),
    onSuccess: (job: { id?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (job?.id) router.push(`/jobs/${job.id}`);
    },
  });

  const rejectOffer = useMutation({
    mutationFn: (offerId: string) => jobOffersApi.reject(offerId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
  });

  const myTrips = myTripsQuery.data ?? [];
  const myRequests = myRequestsQuery.data ?? [];
  const jobs = jobsQuery.data ?? [];
  const receivedOffers = (receivedOffersQuery.data ?? []).filter((offer) => offer.status === 'PENDING');
  const openRequests = (openRequestsQuery.data ?? []).filter((request) => request.senderId !== user?.id);
  const activeTrips = (activeTripsQuery.data ?? []).filter((trip) => trip.travelerId !== user?.id);

  const summary = useMemo(() => {
    const activeTrips = myTrips.filter((trip) => ACTIVE_TRIP_STATUSES.has(trip.status)).length;
    const completedTrips = myTrips.filter((trip) => COMPLETE_STATUSES.has(trip.status)).length;
    const activeRequests = myRequests.filter((request) => ACTIVE_REQUEST_STATUSES.has(request.status)).length;
    const completedRequests = myRequests.filter((request) => COMPLETE_STATUSES.has(request.status)).length;
    const activeJobs = jobs.filter((job) => ACTIVE_JOB_STATUSES.has(job.status)).length;
    const completedJobs = jobs.filter((job) => COMPLETE_STATUSES.has(job.status)).length;

    return { activeTrips, completedTrips, activeRequests, completedRequests, activeJobs, completedJobs };
  }, [jobs, myRequests, myTrips]);

  const ownedWorkConfig = {
    trips: {
      label: 'My trips',
      count: myTrips.length,
      items: myTrips,
      emptyTitle: 'No trips posted yet',
      emptyAction: <Button size="sm" onClick={() => router.push('/trips/new')}>Post trip</Button>,
      viewAll: () => router.push('/trips'),
    },
    requests: {
      label: 'My requests',
      count: myRequests.length,
      items: myRequests,
      emptyTitle: 'No delivery requests yet',
      emptyAction: <Button size="sm" onClick={() => router.push('/requests/new')}>Post request</Button>,
      viewAll: () => router.push('/requests'),
    },
    jobs: {
      label: 'My jobs',
      count: jobs.length,
      items: jobs,
      emptyTitle: 'No jobs in progress',
      emptyAction: <Button size="sm" onClick={() => router.push('/requests')}>Find work</Button>,
      viewAll: () => router.push('/jobs'),
    },
  } as const;

  const ownedWorkPageSize = 4;
  const activeOwnedWork = ownedWorkConfig[ownedWorkTab];
  const ownedWorkPageCount = Math.max(1, Math.ceil(activeOwnedWork.items.length / ownedWorkPageSize));
  const normalizedOwnedWorkPage = Math.min(ownedWorkPage, ownedWorkPageCount);
  const pagedOwnedWorkItems = activeOwnedWork.items.slice(
    (normalizedOwnedWorkPage - 1) * ownedWorkPageSize,
    normalizedOwnedWorkPage * ownedWorkPageSize
  );

  if (!user) {
    return (
      <AuthLayout>
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <main className="min-h-screen bg-gradient-to-b from-primary-50/40 via-white to-secondary-50/30">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="bg-gradient-primary mb-5 overflow-hidden rounded-lg border border-primary-300/40 shadow-glass-lg">
            <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/20">
                    Dashboard
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-white/12 px-2.5 py-1 text-xs font-medium text-primary-50 ring-1 ring-white/15">
                    <Clock className="h-3.5 w-3.5" />
                    {receivedOffers.length} pending decisions
                  </span>
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  {user.fullName?.split(' ')[0] || 'Your'} command center
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                  Active trips, delivery requests, jobs, and offers are grouped by what needs attention next.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                <Button
                  size="sm"
                  onClick={() => router.push('/trips/new')}
                  icon={<Plane className="h-4 w-4" />}
                  className="bg-white text-slate-950 hover:bg-slate-100"
                >
                  Post trip
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push('/requests/new')}
                  icon={<Plus className="h-4 w-4" />}
                  className="border-white/35 text-white hover:bg-white/10"
                >
                  Post request
                </Button>
              </div>
            </div>
          </div>

          <div className="mb-6 flex flex-col gap-3 border-b border-primary-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Work overview</h2>
              <p className="mt-1 text-sm text-slate-600">Counts separate active work from closed items so the next action is easy to scan.</p>
            </div>
          </div>

          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard tone="primary" icon={<Plane className="h-5 w-5" />} label="Trips" active={summary.activeTrips} complete={summary.completedTrips} onClick={() => router.push('/trips')} />
            <MetricCard tone="secondary" icon={<Package className="h-5 w-5" />} label="Requests" active={summary.activeRequests} complete={summary.completedRequests} onClick={() => router.push('/requests')} />
            <MetricCard tone="primary" icon={<BriefcaseBusiness className="h-5 w-5" />} label="Jobs" active={summary.activeJobs} complete={summary.completedJobs} onClick={() => router.push('/jobs')} />
            <MetricCard tone="secondary" icon={<Send className="h-5 w-5" />} label="Offers received" active={receivedOffers.length} complete={0} onClick={() => router.push('/offers')} activeLabel="Pending" completeLabel="Done" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <section className="space-y-6">
              <section className="rounded-lg border border-primary-100 bg-white p-4 shadow-sm">
                <div className="mb-4 flex flex-col gap-4 border-b border-primary-100 pb-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-950">My work</h2>
                    <p className="text-sm text-slate-500">Trips, requests, and jobs in one place with direct drill-down.</p>
                  </div>
                  <div className="inline-flex rounded-lg bg-primary-50 p-1">
                    {(['trips', 'requests', 'jobs'] as OwnedWorkTab[]).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => {
                          setOwnedWorkTab(tab);
                          setOwnedWorkPage(1);
                        }}
                        className={cn(
                          'rounded-md px-3 py-2 text-sm font-medium transition',
                          ownedWorkTab === tab
                            ? 'bg-white text-primary-700 shadow-sm ring-1 ring-primary-100'
                            : 'text-slate-600 hover:text-primary-700'
                        )}
                      >
                        {ownedWorkConfig[tab].label}
                        <span className="ml-2 text-xs text-slate-500">{ownedWorkConfig[tab].count}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-950">{activeOwnedWork.label}</p>
                    <p className="text-xs text-slate-500">
                      Showing {activeOwnedWork.items.length === 0 ? 0 : (normalizedOwnedWorkPage - 1) * ownedWorkPageSize + 1}
                      -
                      {Math.min(normalizedOwnedWorkPage * ownedWorkPageSize, activeOwnedWork.items.length)} of {activeOwnedWork.items.length}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={activeOwnedWork.viewAll}>
                    View all
                  </Button>
                </div>

                {myTripsQuery.isLoading || myRequestsQuery.isLoading || jobsQuery.isLoading ? (
                  <LoadingBlock />
                ) : activeOwnedWork.items.length > 0 ? (
                  <>
                    <div className="space-y-3">
                      {ownedWorkTab === 'trips' &&
                        (pagedOwnedWorkItems as Trip[]).map((trip) => (
                          <button
                            key={trip.id}
                            onClick={() => router.push(`/trips/${trip.id}`)}
                            className="w-full rounded-lg border border-primary-100 bg-primary-50/30 p-4 text-left transition hover:border-primary-200 hover:bg-primary-50/50"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-950">{trip.originCity} to {trip.destCity}</p>
                                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                  <CalendarCheck className="h-3.5 w-3.5" />
                                  Depart {formatDate(trip.departureDate)}
                                </p>
                              </div>
                              <StatusBadge status={trip.status} />
                            </div>
                            <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
                              <p>Capacity left: <span className="font-medium text-slate-900">{trip.remainingKg}kg</span></p>
                              <p>Rate: <span className="font-medium text-slate-900">{formatCurrency(trip.pricePerKg)}/kg</span></p>
                              <p>Capacity total: <span className="font-medium text-slate-900">{trip.capacityKg}kg</span></p>
                            </div>
                          </button>
                        ))}

                      {ownedWorkTab === 'requests' &&
                        (pagedOwnedWorkItems as DeliveryRequest[]).map((request) => (
                          <button
                            key={request.id}
                            onClick={() => router.push(`/requests/${request.id}`)}
                            className="w-full rounded-lg border border-primary-100 bg-primary-50/30 p-4 text-left transition hover:border-primary-200 hover:bg-primary-50/50"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-950">{request.itemTitle || request.itemCategory}</p>
                                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                  <MapPin className="h-3.5 w-3.5" />
                                  {request.pickupCity} to {request.dropoffCity}
                                </p>
                              </div>
                              <StatusBadge status={request.status} />
                            </div>
                            <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
                              <p>Needed by: <span className="font-medium text-slate-900">{formatDate(request.neededBy)}</span></p>
                              <p>Budget: <span className="font-medium text-slate-900">{formatCurrency(request.budget, request.currency || 'USD')}</span></p>
                              <p>Weight: <span className="font-medium text-slate-900">{request.weightKg}kg</span></p>
                            </div>
                          </button>
                        ))}

                      {ownedWorkTab === 'jobs' &&
                        (pagedOwnedWorkItems as Job[]).map((job) => {
                          const isTraveler = user.id === job.travelerId;
                          return (
                            <button
                              key={job.id}
                              onClick={() => router.push(`/jobs/${job.id}`)}
                            className="w-full rounded-lg border border-primary-100 bg-primary-50/30 p-4 text-left transition hover:border-primary-200 hover:bg-primary-50/50"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-sm font-semibold text-slate-950">{job.trip.originCity} to {job.trip.destCity}</p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {isTraveler ? 'You deliver' : 'You send'} · {job.request.itemCategory} · {job.request.weightKg}kg
                                  </p>
                                </div>
                                <StatusBadge status={job.status} />
                              </div>
                              <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
                                <p>Role: <span className="font-medium text-slate-900">{isTraveler ? 'Traveler' : 'Sender'}</span></p>
                                <p>Value: <span className="font-medium text-slate-900">{formatCurrency(isTraveler ? job.travelerPayout : job.totalPrice)}</span></p>
                                <p>Created: <span className="font-medium text-slate-900">{formatDate(job.createdAt)}</span></p>
                              </div>
                            </button>
                          );
                        })}
                    </div>

                    {ownedWorkPageCount > 1 ? (
                      <div className="mt-4 flex items-center justify-between border-t border-primary-100 pt-4">
                        <p className="text-xs text-slate-500">Page {normalizedOwnedWorkPage} of {ownedWorkPageCount}</p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setOwnedWorkPage((page) => Math.max(1, page - 1))}
                            disabled={normalizedOwnedWorkPage === 1}
                          >
                            Previous
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setOwnedWorkPage((page) => Math.min(ownedWorkPageCount, page + 1))}
                            disabled={normalizedOwnedWorkPage === ownedWorkPageCount}
                          >
                            Next
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <EmptyBlock title={activeOwnedWork.emptyTitle} action={activeOwnedWork.emptyAction} />
                )}
              </section>

              <section className="rounded-lg border border-primary-100 bg-white p-4 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-950">Marketplace opportunities</h2>
                    <p className="text-sm text-slate-500">Fresh requests and trips surfaced for quick action.</p>
                  </div>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  <OpportunityList
                    title="Open delivery requests"
                    actionLabel="View request"
                    loading={openRequestsQuery.isLoading}
                    emptyTitle="No open requests available"
                    items={openRequests.slice(0, 4)}
                    onViewAll={() => router.push('/requests')}
                    renderItem={(request) => (
                      <OpportunityItem
                        key={request.id}
                        title={request.itemTitle || request.itemCategory}
                        meta={`${request.pickupCity} to ${request.dropoffCity}`}
                        detail={`${request.weightKg}kg · ${formatCurrency(request.budget, request.currency || 'USD')} · needed ${formatDate(request.neededBy)}`}
                        onClick={() => router.push(`/requests/${request.id}`)}
                      />
                    )}
                  />
                  <OpportunityList
                    title="Active traveler trips"
                    actionLabel="View trip"
                    loading={activeTripsQuery.isLoading}
                    emptyTitle="No active trips available"
                    items={activeTrips.slice(0, 4)}
                    onViewAll={() => router.push('/trips')}
                    renderItem={(trip) => (
                      <OpportunityItem
                        key={trip.id}
                        title={`${trip.originCity} to ${trip.destCity}`}
                        meta={`Leaves ${formatDate(trip.departureDate)}`}
                        detail={`${trip.remainingKg}kg available · ${formatCurrency(trip.pricePerKg)}/kg`}
                        onClick={() => router.push(`/trips/${trip.id}`)}
                      />
                    )}
                  />
                </div>
              </section>
            </section>

            <aside className="space-y-6">
              <section className="rounded-lg border border-secondary-100 bg-white p-4 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-950">Action queue</h2>
                    <p className="text-sm text-slate-500">Offers waiting on your decision.</p>
                  </div>
                  <Clock className="h-5 w-5 text-secondary-500" />
                </div>

                {receivedOffersQuery.isLoading ? (
                  <LoadingBlock />
                ) : receivedOffers.length > 0 ? (
                  <div className="space-y-3">
                    {receivedOffers.slice(0, 5).map((offer) => (
                      <div key={offer.id} className="rounded-lg border border-secondary-100 bg-secondary-50/40 p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-slate-950">{offer.request.itemTitle || 'Delivery request'}</p>
                            <p className="mt-1 text-xs text-slate-500">{offer.trip.originCity} to {offer.trip.destCity}</p>
                          </div>
                          <p className="text-sm font-semibold text-slate-950">{formatCurrency(offer.proposedPrice, offer.currency || 'USD')}</p>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">From {offer.initiator.fullName} · leaves {formatDate(offer.trip.departureDate)}</p>
                        {offer.message ? <p className="mt-2 line-clamp-2 text-xs text-slate-600">{offer.message}</p> : null}
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <Button
                            size="sm"
                            onClick={() => acceptOffer.mutate(offer.id)}
                            loading={acceptOffer.isPending}
                            icon={<Check className="h-4 w-4" />}
                          >
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => rejectOffer.mutate(offer.id)}
                            loading={rejectOffer.isPending}
                            icon={<X className="h-4 w-4" />}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyBlock
                    title="No pending offers"
                    action={<Button size="sm" variant="outline" onClick={() => router.push('/offers')}>View offers</Button>}
                  />
                )}
              </section>

              <section className="rounded-lg border border-primary-100 bg-white p-4 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-primary-600" />
                  <h2 className="text-base font-semibold text-slate-950">Next best actions</h2>
                </div>
                <div className="space-y-2">
                  <ActionRow label="Post available luggage capacity" onClick={() => router.push('/trips/new')} />
                  <ActionRow label="Create a delivery request" onClick={() => router.push('/requests/new')} />
                  <ActionRow label="Review current jobs" onClick={() => router.push('/jobs')} />
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>
    </AuthLayout>
  );
}

function MetricCard({
  tone,
  icon,
  label,
  active,
  complete,
  activeLabel = 'Active',
  completeLabel = 'Complete',
  onClick,
}: {
  tone: 'primary' | 'secondary';
  icon: React.ReactNode;
  label: string;
  active: number;
  complete: number;
  activeLabel?: string;
  completeLabel?: string;
  onClick: () => void;
}) {
  const toneClass = {
    primary: 'bg-primary-50 text-primary-700 ring-primary-200',
    secondary: 'bg-secondary-50 text-secondary-700 ring-secondary-200',
  }[tone];

  return (
    <button onClick={onClick} className="group rounded-lg border border-primary-100 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg ring-1', toneClass)}>{icon}</div>
        <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700" />
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
      <div className="mt-2 flex items-end gap-4">
        <div>
          <p className="text-2xl font-semibold text-slate-950">{active}</p>
          <p className="text-xs text-slate-500">{activeLabel}</p>
        </div>
        <div>
          <p className="text-xl font-semibold text-slate-500">{complete}</p>
          <p className="text-xs text-slate-500">{completeLabel}</p>
        </div>
      </div>
    </button>
  );
}

function OpportunityList<T>({
  title,
  loading,
  items,
  emptyTitle,
  onViewAll,
  renderItem,
}: {
  title: string;
  actionLabel: string;
  loading: boolean;
  items: T[];
  emptyTitle: string;
  onViewAll: () => void;
  renderItem: (item: T) => React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-3">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <button onClick={onViewAll} className="text-xs font-medium text-primary-700 hover:text-primary-800">
          Browse
        </button>
      </div>
      {loading ? <LoadingBlock /> : items.length > 0 ? <div className="space-y-2">{items.map(renderItem)}</div> : <EmptyBlock title={emptyTitle} />}
    </div>
  );
}

function OpportunityItem({
  title,
  meta,
  detail,
  onClick,
}: {
  title: string;
  meta: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="flex w-full items-start justify-between gap-3 rounded-md bg-white p-3 text-left ring-1 ring-slate-200 transition hover:bg-slate-50 hover:ring-slate-300">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-950">{title}</p>
        <p className="mt-1 text-xs text-slate-500">{meta}</p>
        <p className="mt-1 text-xs text-slate-600">{detail}</p>
      </div>
      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
    </button>
  );
}

function ActionRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex w-full items-center justify-between rounded-md border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
      {label}
      <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700" />
    </button>
  );
}
