import { useAppStore } from '@/store/useAppStore';
import type { Destination, RoadCondition, RoadReport } from '@/types';
import { ServiceError, withMockNetwork, type MockRequestOptions } from './mockClient';

export const destinationService = {
  async list(options?: MockRequestOptions): Promise<Destination[]> {
    return withMockNetwork(
      () => useAppStore.getState().destinations.filter((d) => d.status === 'tayang'),
      { errorRate: 0.03, ...options },
    );
  },

  async listAllAdmin(options?: MockRequestOptions): Promise<Destination[]> {
    return withMockNetwork(() => useAppStore.getState().destinations, options);
  },

  async getById(id: string, options?: MockRequestOptions): Promise<Destination> {
    return withMockNetwork(() => {
      const found = useAppStore.getState().destinations.find((d) => d.id === id);
      if (!found) {
        throw new ServiceError('Destinasi tidak ditemukan.', 'DESTINATION_NOT_FOUND');
      }
      return found;
    }, options);
  },

  async togglePartnerOpenStatus(
    destinationId: string,
    isOpen: boolean,
    actorName: string,
  ): Promise<Destination> {
    return withMockNetwork(() => {
      const { destinations, setDestinations, addNotification } = useAppStore.getState();
      const target = destinations.find((d) => d.id === destinationId);
      if (!target) {
        throw new ServiceError('Destinasi tidak ditemukan.', 'DESTINATION_NOT_FOUND');
      }
      const updated: Destination = {
        ...target,
        isPartnerOpenOverride: isOpen,
        verifiedToday: true,
        htm: {
          ...target.htm,
          updatedAt: new Date().toISOString(),
          updatedByName: actorName,
        },
      };
      setDestinations(destinations.map((d) => (d.id === destinationId ? updated : d)));

      addNotification({
        id: `notif-${Date.now()}`,
        userId: 'usr-wisatawan-1',
        title: `${target.name} ${isOpen ? 'Dibuka Hari Ini' : 'Tutup Sementara'}`,
        body: `Status operasional diperbarui oleh ${actorName}.`,
        category: 'status_destinasi',
        read: false,
        linkTo: `/wisatawan/destinasi/${target.id}`,
        createdAt: new Date().toISOString(),
      });

      return updated;
    });
  },

  async updateHtmAndHours(
    destinationId: string,
    payload: {
      weekday: number;
      weekend: number;
      parkingMotor: number;
      parkingCar: number;
      open: string;
      close: string;
      actorName: string;
    },
  ): Promise<Destination> {
    return withMockNetwork(() => {
      const { destinations, setDestinations } = useAppStore.getState();
      const target = destinations.find((d) => d.id === destinationId);
      if (!target) {
        throw new ServiceError('Destinasi tidak ditemukan.', 'DESTINATION_NOT_FOUND');
      }
      const updated: Destination = {
        ...target,
        operationalHours: { open: payload.open, close: payload.close },
        verifiedToday: true,
        htm: {
          weekday: payload.weekday,
          weekend: payload.weekend,
          parkingMotor: payload.parkingMotor,
          parkingCar: payload.parkingCar,
          updatedAt: new Date().toISOString(),
          updatedByName: payload.actorName,
        },
      };
      setDestinations(destinations.map((d) => (d.id === destinationId ? updated : d)));
      return updated;
    });
  },

  async submitRoadReport(payload: {
    destinationId: string;
    userId: string;
    userName: string;
    condition: RoadCondition;
    note: string;
    hasSignal: boolean;
  }): Promise<RoadReport> {
    return withMockNetwork(() => {
      const { roadReports, setRoadReports } = useAppStore.getState();
      const report: RoadReport = {
        id: `rr-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString(),
      };
      setRoadReports([report, ...roadReports]);
      return report;
    });
  },
};
