// backend/src/modules/jobs/job-state-machine.ts
import { BadRequestException } from '@nestjs/common';
import { JobStatus } from '@prisma/client';

type JobAction = 'accept' | 'pay' | 'pickup' | 'transit' | 'deliver' | 'complete' | 'dispute' | 'cancel';

export class JobStateMachine {
  private static readonly TRANSITIONS: Record<JobStatus, Partial<Record<JobAction, JobStatus>>> = {
    PENDING: {
      accept: JobStatus.ACCEPTED,
      cancel: JobStatus.CANCELLED,
    },
    ACCEPTED: {
      pay: JobStatus.PAYMENT_HELD,
      cancel: JobStatus.CANCELLED,
    },
    PAYMENT_HELD: {
      pickup: JobStatus.PICKED_UP,
    },
    PICKED_UP: {
      transit: JobStatus.IN_TRANSIT,
      dispute: JobStatus.DISPUTED,
    },
    IN_TRANSIT: {
      deliver: JobStatus.DELIVERED,
      dispute: JobStatus.DISPUTED,
    },
    DELIVERED: {
      complete: JobStatus.COMPLETED,
      dispute: JobStatus.DISPUTED,
    },
    COMPLETED: {},
    DISPUTED: {},
    CANCELLED: {},
  };

  static transition(currentStatus: JobStatus, action: string): JobStatus {
    const nextStatus = this.TRANSITIONS[currentStatus]?.[action as JobAction];

    if (!nextStatus) {
      throw new BadRequestException(
        `Cannot perform '${action}' when job is in '${currentStatus}' status`
      );
    }

    return nextStatus;
  }

  static canTransition(currentStatus: JobStatus, action: string): boolean {
    return !!this.TRANSITIONS[currentStatus]?.[action as JobAction];
  }

  static autoCompleteAt(deliveredTime: Date): Date {
    const autoComplete = new Date(deliveredTime);
    autoComplete.setHours(autoComplete.getHours() + 48);
    return autoComplete;
  }
}
