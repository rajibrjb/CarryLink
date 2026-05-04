import { Job, JobStatus } from '@prisma/client';
import { CreateJobDto } from '../dto/create-job.dto';

export interface IJobRepository {
  /**
   * Create a new job
   */
  create(data: {
    tripId: string;
    requestId: string;
    travelerId: string;
    senderId: string;
    agreedPrice: number;
    platformFee: number;
    travelerPayout: number;
    currency: string;
  }): Promise<Job & { trip: any; request: any; traveler: any; sender: any }>;

  /**
   * Find all jobs for a user
   */
  findByUser(userId: string): Promise<(Job & { trip: any; request: any; traveler: any; sender: any })[]>;

  /**
   * Find a job by ID
   */
  findById(id: string): Promise<Job & { trip: any; request: any; traveler: any; sender: any }>;

  /**
   * Update job status and related fields
   */
  updateStatus(id: string, data: any): Promise<Job & { trip: any; request: any; traveler: any; sender: any }>;

  /**
   * Find other pending jobs for a request
   */
  findOtherPendingJobs(requestId: string, excludeJobId: string): Promise<(Job & { trip: any; request: any; traveler: any; sender: any })[]>;

  /**
   * Check if an accepted job exists for a request
   */
  findAcceptedJob(requestId: string, excludeJobId: string): Promise<Job | null>;

  /**
   * Cancel multiple jobs
   */
  cancelJobs(jobIds: string[]): Promise<void>;

  /**
   * Check if job exists
   */
  exists(id: string): Promise<boolean>;
}
