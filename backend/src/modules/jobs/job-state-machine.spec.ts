import { JobStateMachine } from './job-state-machine';
import { BadRequestException } from '@nestjs/common';
import { JobStatus } from '@prisma/client';

describe('JobStateMachine', () => {
  describe('transition()', () => {
    const valid: Array<[JobStatus, string, JobStatus]> = [
      ['PENDING',      'accept',   'ACCEPTED'],
      ['ACCEPTED',     'pay',       'PAYMENT_HELD'],
      ['PAYMENT_HELD', 'pickup',    'PICKED_UP'],
      ['PICKED_UP',    'transit',   'IN_TRANSIT'],
      ['IN_TRANSIT',   'deliver',   'DELIVERED'],
      ['DELIVERED',    'complete',  'COMPLETED'],
      ['DELIVERED',    'dispute',   'DISPUTED'],
      ['IN_TRANSIT',   'dispute',   'DISPUTED'],
      ['PICKED_UP',    'dispute',   'DISPUTED'],
      ['PENDING',      'cancel',    'CANCELLED'],
      ['ACCEPTED',     'cancel',    'CANCELLED'],
    ];

    test.each(valid)(
      '%s + %s → %s',
      (from, action, expected) => {
        expect(JobStateMachine.transition(from, action)).toBe(expected);
      }
    );

    const invalid: Array<[JobStatus, string]> = [
      ['COMPLETED',   'accept'],
      ['CANCELLED',   'pay'],
      ['PENDING',     'deliver'],
      ['COMPLETED',   'dispute'],
      ['DELIVERED',   'pay'],
      ['PAYMENT_HELD','accept'],
      ['DISPUTED',    'complete'],
      ['CANCELLED',   'transit'],
      ['COMPLETED',   'cancel'],
      ['DISPUTED',    'cancel'],
      ['IN_TRANSIT',  'pay'],
      ['PICKED_UP',   'pay'],
      ['DELIVERED',   'accept'],
      ['COMPLETED',   'pickup'],
      ['PENDING',     'pickup'],
      ['PENDING',     'transit'],
      ['ACCEPTED',    'pickup'],
      ['ACCEPTED',    'transit'],
      ['ACCEPTED',    'deliver'],
      ['PAYMENT_HELD','transit'],
      ['PAYMENT_HELD','deliver'],
      ['PICKED_UP',   'accept'],
      ['IN_TRANSIT',  'accept'],
      ['IN_TRANSIT',  'pickup'],
      ['DELIVERED',   'pickup'],
      ['DELIVERED',   'transit'],
    ];

    test.each(invalid)(
      '%s + %s throws BadRequestException',
      (from, action) => {
        expect(() => JobStateMachine.transition(from, action))
          .toThrow(BadRequestException);
      }
    );

    it('throws BadRequestException with descriptive message', () => {
      expect(() => JobStateMachine.transition('COMPLETED', 'accept'))
        .toThrow("Cannot perform 'accept' when job is in 'COMPLETED' status");
    });
  });

  describe('canTransition()', () => {
    it('returns true for valid transition', () => {
      expect(JobStateMachine.canTransition('PENDING', 'accept')).toBe(true);
    });

    it('returns false for invalid transition', () => {
      expect(JobStateMachine.canTransition('COMPLETED', 'accept')).toBe(false);
    });

    it('returns true for all valid accept transitions', () => {
      expect(JobStateMachine.canTransition('PENDING', 'accept')).toBe(true);
    });

    it('returns true for all valid pay transitions', () => {
      expect(JobStateMachine.canTransition('ACCEPTED', 'pay')).toBe(true);
    });

    it('returns true for all valid pickup transitions', () => {
      expect(JobStateMachine.canTransition('PAYMENT_HELD', 'pickup')).toBe(true);
    });

    it('returns true for all valid transit transitions', () => {
      expect(JobStateMachine.canTransition('PICKED_UP', 'transit')).toBe(true);
    });

    it('returns true for all valid deliver transitions', () => {
      expect(JobStateMachine.canTransition('IN_TRANSIT', 'deliver')).toBe(true);
    });

    it('returns true for all valid complete transitions', () => {
      expect(JobStateMachine.canTransition('DELIVERED', 'complete')).toBe(true);
    });

    it('returns true for dispute from DELIVERED', () => {
      expect(JobStateMachine.canTransition('DELIVERED', 'dispute')).toBe(true);
    });

    it('returns true for dispute from IN_TRANSIT', () => {
      expect(JobStateMachine.canTransition('IN_TRANSIT', 'dispute')).toBe(true);
    });

    it('returns true for dispute from PICKED_UP', () => {
      expect(JobStateMachine.canTransition('PICKED_UP', 'dispute')).toBe(true);
    });

    it('returns true for cancel from PENDING', () => {
      expect(JobStateMachine.canTransition('PENDING', 'cancel')).toBe(true);
    });

    it('returns true for cancel from ACCEPTED', () => {
      expect(JobStateMachine.canTransition('ACCEPTED', 'cancel')).toBe(true);
    });

    it('returns false for cancel from PAYMENT_HELD', () => {
      expect(JobStateMachine.canTransition('PAYMENT_HELD', 'cancel')).toBe(false);
    });
  });

  describe('autoCompleteAt()', () => {
    it('returns 48 hours after delivered time', () => {
      const delivered = new Date('2026-06-01T12:00:00Z');
      const autoComplete = JobStateMachine.autoCompleteAt(delivered);
      expect(autoComplete.getTime()).toBe(
        new Date('2026-06-03T12:00:00Z').getTime()
      );
    });

    it('handles midnight delivery time', () => {
      const delivered = new Date('2026-06-01T00:00:00Z');
      const autoComplete = JobStateMachine.autoCompleteAt(delivered);
      expect(autoComplete.getTime()).toBe(
        new Date('2026-06-03T00:00:00Z').getTime()
      );
    });

    it('handles end of day delivery time', () => {
      const delivered = new Date('2026-06-01T23:59:59Z');
      const autoComplete = JobStateMachine.autoCompleteAt(delivered);
      expect(autoComplete.getTime()).toBe(
        new Date('2026-06-03T23:59:59Z').getTime()
      );
    });

    it('handles leap year dates', () => {
      const delivered = new Date('2024-02-28T12:00:00Z');
      const autoComplete = JobStateMachine.autoCompleteAt(delivered);
      expect(autoComplete.getTime()).toBe(
        new Date('2024-03-01T12:00:00Z').getTime()
      );
    });

    it('preserves milliseconds', () => {
      const delivered = new Date('2026-06-01T12:00:00.123Z');
      const autoComplete = JobStateMachine.autoCompleteAt(delivered);
      expect(autoComplete.getMilliseconds()).toBe(123);
    });
  });
});
